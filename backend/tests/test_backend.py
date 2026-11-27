import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.session import get_db
from app.db.models import Base, User, Chapter, ChapterPractice, ChatSession, Message, MistakeLog, RoleEnum
from app.core.access import reset_rate_limits
from app.core.prompts import CO_MAY_UNAVAILABLE_MESSAGE, MODE_WELCOME_MESSAGES
from app.services.gemini_service import NewMistake, SessionAnalysis, gemini_service


engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    reset_rate_limits()
    gemini_service._cooldown_until.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_genai_client(reply="Cô Mây trả lời", fail_models=(), analysis=None):
    """Client Gemini giả: các model trong fail_models ném lỗi (giống 404/503), model khác trả lời `reply`."""
    mock_client = MagicMock()

    def create_chat(model, config, history):
        chat = MagicMock()
        if model in fail_models:
            chat.send_message.side_effect = RuntimeError(f"503 {model} UNAVAILABLE")
        else:
            chat.send_message.return_value = MagicMock(text=reply)
        return chat

    mock_client.chats.create.side_effect = create_chat
    mock_client.models.generate_content.return_value = MagicMock(parsed=analysis or SessionAnalysis(
        strengths="Con chủ động hỏi bài và tự chuyển vế đúng.",
    ))
    return mock_client


def start(client, mode="ask_homework"):
    resp = client.post("/api/chat/start", json={"user_id": 1, "mode": mode})
    assert resp.status_code == 200
    return resp.json()


# ---------- Tốc độ: bỏ qua model đang lỗi / hết hạn mức ----------

class _FakeApiError(Exception):
    def __init__(self, code, status, retry_delay=None):
        super().__init__(f"{code} {status}")
        self.code = code
        details = [{"retryDelay": retry_delay}] if retry_delay else []
        self.details = {"error": {"code": code, "status": status, "details": details}}


def test_failed_models_are_skipped_on_next_message(client):
    data = start(client)
    first, second = gemini_service.models[0], gemini_service.models[1]
    form = {"session_id": str(data["session_id"]), "session_token": data["session_token"], "text": "1+1?"}

    calls = []
    mock_client = MagicMock()

    def create_chat(model, config, history):
        calls.append(model)
        chat = MagicMock()
        if model == first:
            chat.send_message.side_effect = _FakeApiError(429, "RESOURCE_EXHAUSTED", retry_delay="1779s")
        else:
            chat.send_message.return_value = MagicMock(text="ok")
        return chat

    mock_client.chats.create.side_effect = create_chat
    with patch.object(gemini_service, "_client", mock_client):
        client.post("/api/chat/send", data=form)
        client.post("/api/chat/send", data=form)
    # Tin 1 thử model 1 (hết hạn mức) rồi model 2; tin 2 đi thẳng model 2, không chờ model 1 nữa.
    assert calls == [first, second, second]
    remaining = gemini_service._cooldown_until[first] - __import__("time").monotonic()
    assert 1700 < remaining <= 1779


def test_cooldown_durations_by_error_type():
    from app.services.gemini_service import _cooldown_for
    assert _cooldown_for(_FakeApiError(429, "RESOURCE_EXHAUSTED", retry_delay="1779s")) == 1779
    assert _cooldown_for(_FakeApiError(429, "RESOURCE_EXHAUSTED")) == 900
    assert _cooldown_for(_FakeApiError(503, "UNAVAILABLE")) == 120
    assert _cooldown_for(_FakeApiError(504, "DEADLINE_EXCEEDED")) == 300
    assert _cooldown_for(_FakeApiError(404, "NOT_FOUND")) == 6 * 3600


def test_flash_models_use_low_thinking_and_lite_models_do_not():
    cfg = gemini_service._config("gemini-3.8-flash", temperature=0.4)
    assert cfg.thinking_config is not None
    assert gemini_service._config("gemini-3.5-flash-lite", temperature=0.4).thinking_config is None


# ---------- Gửi Telegram ----------

def test_telegram_test_endpoint_reports_exact_reason(client):
    from app.services.notify_service import TelegramError
    client.get("/api/dashboard/1")
    with patch("app.api.report.settings.TELEGRAM_TOKEN", ""):
        assert "TELEGRAM_TOKEN" in client.post("/api/reports/telegram-test").json()["reason"]
    with patch("app.api.report.settings.TELEGRAM_TOKEN", "123:abc"):
        assert "PARENT_TELEGRAM_ID" in client.post("/api/reports/telegram-test").json()["reason"]
        with patch("app.db.crud.settings.PARENT_TELEGRAM_ID", "42"):
            forbidden = MagicMock(status_code=403)
            forbidden.json.return_value = {"ok": False, "description": "Forbidden: bot can't initiate conversation with a user"}
            with patch("app.services.notify_service.requests.post", return_value=forbidden), \
                 patch("app.api.report.telegram_network_diagnostics", return_value={"dns": ["IPv4 1.2.3.4"]}):
                r = client.post("/api/reports/telegram-test").json()
            assert r["network"] == {"dns": ["IPv4 1.2.3.4"]}
            assert r["sent"] is False and "bot can't initiate conversation" in r["reason"]
            assert "123:abc" not in r["reason"]
            ok = MagicMock(status_code=200)
            ok.json.return_value = {"ok": True}
            with patch("app.services.notify_service.requests.post", return_value=ok):
                assert client.post("/api/reports/telegram-test").json() == {"sent": True, "reason": None}


def test_telegram_retries_only_when_not_connected():
    import requests as rq
    from app.services.notify_service import NotifyService
    ok = MagicMock(status_code=200)
    ok.json.return_value = {"ok": True}
    svc = NotifyService(telegram_token="123:abc")
    with patch("app.services.notify_service.time.sleep"), \
         patch("app.services.notify_service.requests.post", side_effect=[rq.ConnectionError("down"), ok]) as post:
        assert svc.send_telegram_report("42", "hi") == {"ok": True}
    assert post.call_count == 2
    # Đã gửi nhưng phản hồi chậm: không gửi lại (tránh phụ huynh nhận 2 báo cáo).
    with patch("app.services.notify_service.time.sleep"), \
         patch("app.services.notify_service.requests.post", side_effect=rq.ReadTimeout("slow")) as post:
        with pytest.raises(rq.ReadTimeout):
            svc.send_telegram_report("42", "hi")
    assert post.call_count == 1


# ---------- Database ----------

def test_db_url_names_postgres_driver_explicitly():
    from app.db.session import normalize_db_url
    for raw in ["postgresql://u:p@h:5432/db", "postgres://u:p@h:5432/db"]:
        url = normalize_db_url(raw)
        assert url.startswith(("postgresql+psycopg2://", "postgresql+pg8000://"))
        assert url.endswith("u:p@h:5432/db")
    assert normalize_db_url("sqlite:///./x.db") == "sqlite:///./x.db"
    assert normalize_db_url("postgresql+pg8000://u:p@h/db") == "postgresql+pg8000://u:p@h/db"


def test_database_crud_chat_sessions_and_messages(db_session):
    user = User(student_name="Nguyễn Minh Khôi", grade=7)
    db_session.add(user)
    db_session.commit()
    db_session.add(Chapter(id=1, chapter_name="Chương I: Số hữu tỉ", semester=1))
    chat_session = ChatSession(user_id=user.id, topic="Hỏi bài tập")
    db_session.add(chat_session)
    db_session.commit()

    db_session.add_all([
        Message(session_id=chat_session.id, role=RoleEnum.user, content="Tìm x: x - 1/2 = -3/4"),
        Message(session_id=chat_session.id, role=RoleEnum.model, content="Khi chuyển vế thì dấu đổi thế nào nhỉ?"),
    ])
    db_session.commit()
    saved = db_session.query(Message).filter(Message.session_id == chat_session.id).all()
    assert [m.role for m in saved] == [RoleEnum.user, RoleEnum.model]


# ---------- /api/chat/start ----------

def test_chat_start_uses_selected_mode(client, db_session):
    data = start(client, mode="grade_draft")
    assert data["mode"] == "grade_draft"
    assert data["topic"] == "Chữa bài"
    assert data["welcome_message"] == MODE_WELCOME_MESSAGES["grade_draft"]
    assert "chọn 1 trong 4 chế độ" not in data["welcome_message"]
    assert data["session_token"]
    msgs = db_session.query(Message).filter(Message.session_id == data["session_id"]).all()
    assert len(msgs) == 1 and msgs[0].role == RoleEnum.model


def test_chat_start_rejects_unknown_mode_and_unknown_user(client):
    assert client.post("/api/chat/start", json={"mode": "hack"}).status_code == 422
    assert client.post("/api/chat/start", json={"user_id": 999, "mode": "review"}).status_code == 404


# ---------- /api/chat/send ----------

def test_chat_send_requires_valid_session_token(client):
    data = start(client)
    form = {"session_id": str(data["session_id"]), "text": "hi"}
    assert client.post("/api/chat/send", data=form).status_code == 403
    form["session_token"] = "wrong"
    assert client.post("/api/chat/send", data=form).status_code == 403


def test_chat_send_with_image_passes_mode_and_saves_history(client, db_session):
    data = start(client, mode="grade_draft")
    mock_client = make_genai_client(reply="Dòng 2 con đổi dấu chưa đúng rồi.")
    with patch.object(gemini_service, "_client", mock_client):
        resp = client.post(
            "/api/chat/send",
            data={"session_id": str(data["session_id"]), "session_token": data["session_token"], "text": ""},
            files={"image": ("nhap.png", b"\x89PNG fake", "image/png")},
        )
    assert resp.status_code == 200
    body = resp.json()
    assert body["ai_ok"] is True
    assert body["reply"] == "Dòng 2 con đổi dấu chưa đúng rồi."

    _, kwargs = mock_client.chats.create.call_args
    assert kwargs["model"] == gemini_service.models[0]
    assert "CHẾ ĐỘ HIỆN TẠI CỦA BUỔI HỌC: \"Chữa bài\"" in kwargs["config"].system_instruction
    msgs = db_session.query(Message).filter(Message.session_id == data["session_id"]).order_by(Message.id).all()
    assert [m.role for m in msgs] == [RoleEnum.model, RoleEnum.user, RoleEnum.model]


def test_chat_send_falls_back_to_next_model(client):
    data = start(client)
    first, second = gemini_service.models[0], gemini_service.models[1]
    mock_client = make_genai_client(reply="Trả lời từ model dự phòng", fail_models={first})
    with patch.object(gemini_service, "_client", mock_client):
        resp = client.post(
            "/api/chat/send",
            data={"session_id": str(data["session_id"]), "session_token": data["session_token"], "text": "1+1?"},
        )
    assert resp.json()["reply"] == "Trả lời từ model dự phòng"
    used = [c.kwargs["model"] for c in mock_client.chats.create.call_args_list]
    assert used == [first, second]


def test_chat_send_when_ai_down_is_honest_and_not_saved(client, db_session):
    data = start(client)
    mock_client = make_genai_client(fail_models=set(gemini_service.models))
    with patch.object(gemini_service, "_client", mock_client):
        resp = client.post(
            "/api/chat/send",
            data={"session_id": str(data["session_id"]), "session_token": data["session_token"], "text": "Tìm x"},
        )
    body = resp.json()
    assert body["ai_ok"] is False
    assert body["reply"] == CO_MAY_UNAVAILABLE_MESSAGE
    assert body["model_message"] is None
    roles = [m.role for m in db_session.query(Message).filter(Message.session_id == data["session_id"])]
    assert roles == [RoleEnum.model, RoleEnum.user]


def test_chat_send_rejects_non_image_and_oversized_upload(client):
    data = start(client)
    form = {"session_id": str(data["session_id"]), "session_token": data["session_token"]}
    resp = client.post("/api/chat/send", data=form, files={"image": ("a.txt", b"hello", "text/plain")})
    assert resp.status_code == 415
    with patch("app.api.chat.settings.MAX_UPLOAD_MB", 1):
        big = b"0" * (1024 * 1024 + 10)
        resp = client.post("/api/chat/send", data=form, files={"image": ("big.png", big, "image/png")})
    assert resp.status_code == 413


# ---------- Dashboard ----------

def test_dashboard_has_no_fake_mistakes_and_rejects_unknown_user(client):
    resp = client.get("/api/dashboard/1")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["chapters_progress"]) == 10
    assert data["unresolved_mistakes"] == []
    assert client.get("/api/dashboard/999").status_code == 404


# ---------- Báo cáo phụ huynh ----------

def test_report_is_built_server_side_and_sent_once(client, db_session):
    data = start(client, mode="review")
    db_session.add(Chapter(id=1, chapter_name="Chương I: Số hữu tỉ", semester=1))
    db_session.add(MistakeLog(user_id=1, chapter_id=1, error_description="Quên đổi dấu khi chuyển vế.", resolved=False))
    db_session.query(User).filter(User.id == 1).update({"parent_telegram_id": "42"})
    db_session.commit()

    mock_client = make_genai_client(reply="Đúng rồi con!")
    tg_ok = MagicMock(status_code=200)
    tg_ok.json.return_value = {"ok": True}
    payload = {"session_id": data["session_id"], "session_token": data["session_token"]}
    with patch.object(gemini_service, "_client", mock_client), \
         patch("app.services.session_service.settings.TELEGRAM_TOKEN", "123:abc"), \
         patch("app.services.notify_service.requests.post", return_value=tg_ok) as mock_post:
        client.post("/api/chat/send", data={**{k: str(v) for k, v in payload.items()}, "text": "x + 1/2 = 1"})
        # Client cố gửi nội dung tự chế: server phải bỏ qua.
        resp = client.post("/api/reports/trigger", json={**payload, "topic": "SPAM", "strengths": "SPAM"})
        again = client.post("/api/reports/trigger", json=payload)

    assert resp.status_code == 200
    rep = resp.json()
    assert rep["telegram_sent"] is True
    assert "SPAM" not in rep["report_text"]
    assert "Nội dung đã học: Ôn bài" in rep["report_text"]
    assert "Thời gian học: 1 phút" in rep["report_text"]
    assert "Điểm mạnh: Con chủ động hỏi bài và tự chuyển vế đúng." in rep["report_text"]
    assert "Quên đổi dấu khi chuyển vế." in rep["report_text"]
    assert again.json()["telegram_sent"] is False
    mock_post.assert_called_once()


def test_parent_telegram_id_setting_applies_to_existing_student(client, db_session):
    client.get("/api/dashboard/1")
    db_session.query(User).filter(User.id == 1).update({"parent_telegram_id": "123456789"})
    db_session.commit()
    with patch("app.db.crud.settings.PARENT_TELEGRAM_ID", "777"):
        client.get("/api/dashboard/1")
    db_session.expire_all()
    assert db_session.get(User, 1).parent_telegram_id == "777"


def test_report_requires_token_and_reports_unsent_honestly(client):
    data = start(client)
    bad = client.post("/api/reports/trigger", json={"session_id": data["session_id"], "session_token": "x"})
    assert bad.status_code == 403
    resp = client.post(
        "/api/reports/trigger", json={"session_id": data["session_id"], "session_token": data["session_token"]}
    )
    assert resp.status_code == 200
    # Chưa cấu hình PARENT_TELEGRAM_ID -> không gửi, và API nói rõ là không gửi.
    assert resp.json()["telegram_sent"] is False


# ---------- Bảo mật phục vụ file tĩnh ----------

@pytest.mark.parametrize(
    "path",
    ["/..%2Fapp%2Fcore%2Fconfig.py", "/..%2F..%2F.env", "//etc/passwd", "/%2E%2E/%2E%2E/.env"],
)
def test_static_route_blocks_path_traversal(client, path):
    resp = client.get(path)
    assert "load_dotenv" not in resp.text
    assert "GEMINI_API_KEY" not in resp.text
    assert "root:" not in resp.text


def test_cors_is_not_open_to_other_sites(client):
    resp = client.get("/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in resp.headers


# ---------- Sổ lỗi sai & tiến độ thật (phân tích AI khi kết thúc buổi) ----------

def _finish_session(client, analysis, mode="grade_draft"):
    data = start(client, mode=mode)
    payload = {"session_id": data["session_id"], "session_token": data["session_token"]}
    with patch.object(gemini_service, "_client", make_genai_client(reply="Dòng 2 sai dấu rồi.", analysis=analysis)):
        client.post("/api/chat/send", data={**{k: str(v) for k, v in payload.items()}, "text": "x = 1/2 + 3/4"})
        return client.post("/api/reports/trigger", json=payload).json()


def test_session_analysis_logs_mistakes_and_progress(client, db_session):
    client.get("/api/dashboard/1")  # tạo học sinh + 10 chương
    rep = _finish_session(client, SessionAnalysis(
        strengths="Con trình bày rõ ràng.",
        chapters_practiced=[1, 99],  # 99 không tồn tại -> phải bị bỏ
        new_mistakes=[
            NewMistake(chapter_id=1, description="Con quên đổi dấu khi chuyển vế."),
            NewMistake(chapter_id=42, description="Chương không tồn tại"),
        ],
        resolved_mistake_ids=[12345],  # id không thuộc lỗi đang theo dõi -> bỏ qua
    ))
    assert "Con trình bày rõ ràng." in rep["report_text"]
    assert "Con quên đổi dấu khi chuyển vế." in rep["report_text"]
    assert rep["mistakes_count"] == 1

    dash = client.get("/api/dashboard/1").json()
    assert [m["error_description"] for m in dash["unresolved_mistakes"]] == ["Con quên đổi dấu khi chuyển vế."]
    ch1 = next(c for c in dash["chapters_progress"] if c["id"] == 1)
    assert ch1["sessions_count"] == 1 and ch1["progress_percent"] == 20 and ch1["completed"] is False
    others = [c for c in dash["chapters_progress"] if c["id"] != 1]
    assert all(c["sessions_count"] == 0 and c["progress_percent"] == 0 for c in others)
    assert db_session.query(ChapterPractice).count() == 1


def test_later_session_resolves_old_mistake(client, db_session):
    client.get("/api/dashboard/1")
    _finish_session(client, SessionAnalysis(
        strengths="ok", chapters_practiced=[1],
        new_mistakes=[NewMistake(chapter_id=1, description="Con quên đổi dấu khi chuyển vế.")],
    ))
    mistake_id = db_session.query(MistakeLog).one().id
    rep = _finish_session(client, SessionAnalysis(
        strengths="Hôm nay con chuyển vế đúng hết.", chapters_practiced=[1], resolved_mistake_ids=[mistake_id],
    ))
    assert "Con đã khắc phục được lỗi cũ: Con quên đổi dấu khi chuyển vế." in rep["report_text"]
    assert rep["mistakes_count"] == 0
    dash = client.get("/api/dashboard/1").json()
    assert dash["unresolved_mistakes"] == []
    assert next(c for c in dash["chapters_progress"] if c["id"] == 1)["sessions_count"] == 2


def test_report_twice_does_not_log_twice(client, db_session):
    client.get("/api/dashboard/1")
    data = start(client)
    payload = {"session_id": data["session_id"], "session_token": data["session_token"]}
    analysis = SessionAnalysis(strengths="ok", chapters_practiced=[1],
                               new_mistakes=[NewMistake(chapter_id=1, description="Lỗi A")])
    with patch.object(gemini_service, "_client", make_genai_client(analysis=analysis)):
        client.post("/api/chat/send", data={**{k: str(v) for k, v in payload.items()}, "text": "hi"})
        client.post("/api/reports/trigger", json=payload)
        client.post("/api/reports/trigger", json=payload)
    assert db_session.query(MistakeLog).count() == 1
    assert db_session.query(ChapterPractice).count() == 1


def test_analysis_failure_still_gives_report(client, db_session):
    client.get("/api/dashboard/1")
    data = start(client)
    payload = {"session_id": data["session_id"], "session_token": data["session_token"]}
    mock_client = make_genai_client()
    mock_client.models.generate_content.side_effect = RuntimeError("503")
    with patch.object(gemini_service, "_client", mock_client):
        client.post("/api/chat/send", data={**{k: str(v) for k, v in payload.items()}, "text": "hi"})
        rep = client.post("/api/reports/trigger", json=payload).json()
    assert "Con đã trao đổi 1 lượt với Cô Mây" in rep["report_text"]
    assert db_session.query(MistakeLog).count() == 0


# ---------- Tự kết thúc buổi học con bỏ dở ----------

def _abandoned_session(db_session, minutes_ago, with_student_message=True):
    from datetime import datetime, timedelta, timezone
    then = datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)
    s = ChatSession(user_id=1, topic="Chữa bài", start_time=then - timedelta(minutes=12))
    db_session.add(s)
    db_session.commit()
    db_session.add(Message(session_id=s.id, role=RoleEnum.model, content="Chào con!", created_at=s.start_time))
    if with_student_message:
        db_session.add(Message(session_id=s.id, role=RoleEnum.user, content="x = 1/2 + 3/4", created_at=then))
    db_session.commit()
    return s.id, then


def test_abandoned_session_is_closed_and_analyzed(client, db_session):
    client.get("/api/dashboard/1")
    db_session.query(User).filter(User.id == 1).update({"parent_telegram_id": "42"})
    db_session.commit()
    old_id, last_msg_at = _abandoned_session(db_session, minutes_ago=45)
    recent_id, _ = _abandoned_session(db_session, minutes_ago=5)

    analysis = SessionAnalysis(strengths="ok", chapters_practiced=[1],
                               new_mistakes=[NewMistake(chapter_id=1, description="Quên đổi dấu khi chuyển vế.")])
    tg_ok = MagicMock(status_code=200)
    tg_ok.json.return_value = {"ok": True}
    with patch.object(gemini_service, "_client", make_genai_client(analysis=analysis)), \
         patch("app.services.session_service.settings.TELEGRAM_TOKEN", "123:abc"), \
         patch("app.services.notify_service.requests.post", return_value=tg_ok) as mock_post:
        client.get("/api/dashboard/1")  # chạy nền dọn buổi bỏ dở
        client.get("/api/dashboard/1")  # lần 2 không được xử lý lại

    db_session.expire_all()
    old = db_session.get(ChatSession, old_id)
    assert old.end_time is not None
    assert abs((old.end_time.replace(tzinfo=None) - last_msg_at.replace(tzinfo=None)).total_seconds()) < 1
    assert db_session.get(ChatSession, recent_id).end_time is None  # còn đang học dở, chưa đóng
    assert [m.error_description for m in db_session.query(MistakeLog)] == ["Quên đổi dấu khi chuyển vế."]
    assert db_session.query(ChapterPractice).count() == 1
    mock_post.assert_called_once()
    assert "Thời gian học: 12 phút" in mock_post.call_args.kwargs["json"]["text"]


def test_abandoned_empty_session_closes_without_report(client, db_session):
    client.get("/api/dashboard/1")
    db_session.query(User).filter(User.id == 1).update({"parent_telegram_id": "42"})
    db_session.commit()
    sid, _ = _abandoned_session(db_session, minutes_ago=90, with_student_message=False)
    with patch("app.services.session_service.settings.TELEGRAM_TOKEN", "123:abc"), \
         patch("app.services.notify_service.requests.post") as mock_post:
        client.post("/api/chat/start", json={"mode": "review"})  # bắt đầu buổi mới cũng dọn buổi cũ
    db_session.expire_all()
    assert db_session.get(ChatSession, sid).end_time is not None
    mock_post.assert_not_called()


# ---------- Bài tập thực hành theo chương ----------

def _practice(client, chapter_id, results):
    return client.post(f"/api/practice/{chapter_id}", json={"results": results})


def test_practice_logs_wrong_skills_and_counts_progress(client, db_session):
    client.get("/api/dashboard/1")
    skill = "Cộng hai phân số khác mẫu: nhớ quy đồng mẫu trước."
    resp = _practice(client, 1, [
        {"exercise_id": "c1e1", "correct": False, "skill": skill},
        {"exercise_id": "c1e2", "correct": True, "skill": "Nhân hai số hữu tỉ"},
        {"exercise_id": "c1e3", "correct": True, "skill": "Nhân hai số hữu tỉ"},
    ]).json()
    assert resp["correct"] == 2 and resp["total"] == 3
    assert resp["logged_mistakes"] == [skill]

    # Làm lại vẫn sai: không ghi trùng lỗi.
    _practice(client, 1, [{"exercise_id": "c1e1", "correct": False, "skill": skill}])
    assert db_session.query(MistakeLog).filter(MistakeLog.error_description == skill).count() == 1

    dash = client.get("/api/dashboard/1").json()
    assert [m["error_description"] for m in dash["unresolved_mistakes"]] == [skill]
    ch1 = next(c for c in dash["chapters_progress"] if c["id"] == 1)
    assert ch1["sessions_count"] == 1  # chỉ lượt đúng >= 1/2 được tính (2/3 có, 0/1 không)

    # Lần sau làm đúng kỹ năng đó -> lỗi được gạch khỏi sổ.
    resp = _practice(client, 1, [{"exercise_id": "c1e1", "correct": True, "skill": skill}]).json()
    assert resp["resolved_mistakes"] == [skill]
    assert client.get("/api/dashboard/1").json()["unresolved_mistakes"] == []


def test_practice_validates_input(client):
    client.get("/api/dashboard/1")
    assert _practice(client, 99, [{"exercise_id": "x", "correct": True}]).status_code == 404
    assert _practice(client, 1, []).status_code == 422
    assert _practice(client, 1, [{"exercise_id": "x", "correct": True, "skill": "a" * 201}]).status_code == 422
    with patch("app.core.access.settings.APP_PIN", "2468"):
        assert _practice(client, 1, [{"exercise_id": "x", "correct": True}]).status_code == 401


# ---------- Giới hạn request & mã PIN gia đình ----------

def test_rate_limit_blocks_spam(client):
    codes = [client.post("/api/chat/start", json={"mode": "review"}).status_code for _ in range(31)]
    assert codes[:30] == [200] * 30
    assert codes[30] == 429


def test_rate_limit_uses_last_forwarded_ip(client):
    # Kẻ spam tự thêm IP giả ở đầu X-Forwarded-For không thoát được giới hạn.
    for i in range(30):
        client.post("/api/chat/start", json={"mode": "review"},
                    headers={"X-Forwarded-For": f"10.0.0.{i}, 203.0.113.7"})
    blocked = client.post("/api/chat/start", json={"mode": "review"},
                          headers={"X-Forwarded-For": "10.9.9.9, 203.0.113.7"})
    assert blocked.status_code == 429
    other_user = client.post("/api/chat/start", json={"mode": "review"},
                             headers={"X-Forwarded-For": "198.51.100.1"})
    assert other_user.status_code == 200


def test_app_pin_protects_api(client):
    assert client.get("/api/auth/status").json() == {"pin_required": False}
    with patch("app.core.access.settings.APP_PIN", "2468"), patch("app.main.settings.APP_PIN", "2468"):
        assert client.get("/api/auth/status").json() == {"pin_required": True}
        assert client.get("/api/dashboard/1").status_code == 401
        assert client.get("/api/dashboard/1", headers={"X-App-Pin": "0000"}).status_code == 401
        assert client.get("/api/dashboard/1", headers={"X-App-Pin": "2468"}).status_code == 200
        assert client.get("/api/auth/check", headers={"X-App-Pin": "2468"}).status_code == 200
        assert client.post("/api/chat/start", json={"mode": "review"}).status_code == 401
        # Trang web và /health vẫn mở để hiện màn hình nhập PIN.
        assert client.get("/").status_code == 200
        assert client.get("/health").status_code == 200


def test_app_pin_brute_force_is_limited(client):
    with patch("app.core.access.settings.APP_PIN", "2468"):
        codes = [client.get("/api/auth/check", headers={"X-App-Pin": f"{i:04d}"}).status_code for i in range(11)]
    assert codes[:10] == [401] * 10
    assert codes[10] == 429


# ---------- Góc Phụ huynh & Giao bài tập ----------

def test_parent_overview_session_detail_and_mistake_toggle(client):
    started = start(client, mode="ask_homework")
    with patch.object(gemini_service, "_client", make_genai_client("Gợi ý bước 1")):
        resp = client.post(
            "/api/chat/send",
            data={
                "session_id": str(started["session_id"]),
                "session_token": started["session_token"],
                "text": "Giải phương trình 2x + 3 = 7",
            },
        )
        assert resp.status_code == 200

    # Thêm một lượt luyện tập có 1 câu sai để tạo MistakeLog
    prac = client.post(
        "/api/practice/1",
        json={
            "results": [
                {"exercise_id": "c1-1", "correct": True, "skill": "Cộng số hữu tỉ"},
                {"exercise_id": "c1-2", "correct": False, "skill": "Nhân số hữu tỉ âm"},
            ]
        },
    )
    assert prac.status_code == 200

    ov = client.get("/api/parent/overview")
    assert ov.status_code == 200
    data = ov.json()
    assert data["summary"]["total_sessions"] == 1
    assert data["summary"]["total_practice_attempts"] == 1
    assert data["summary"]["practice_correct"] == 1
    assert data["summary"]["practice_total"] == 2
    assert data["summary"]["unresolved_mistakes_count"] == 1
    assert len(data["sessions"]) == 1
    assert data["sessions"][0]["student_turns"] == 1

    # Xem chi tiết hội thoại buổi học
    detail = client.get(f"/api/parent/sessions/{started['session_id']}")
    assert detail.status_code == 200
    msgs = detail.json()["messages"]
    assert any("2x + 3 = 7" in m["content"] for m in msgs)
    assert any("Gợi ý bước 1" in m["content"] for m in msgs)

    # Phụ huynh đánh dấu đã sửa lỗi
    mistake_id = data["mistakes"][0]["id"]
    toggled = client.post(f"/api/parent/mistakes/{mistake_id}/toggle")
    assert toggled.status_code == 200
    assert toggled.json()["resolved"] is True

    # Bảo vệ bằng mã PIN
    with patch("app.core.access.settings.APP_PIN", "2468"):
        assert client.get("/api/parent/overview").status_code == 401
        assert client.get("/api/parent/overview", headers={"X-App-Pin": "2468"}).status_code == 200


def test_parent_homework_crud_and_image_upload(client):
    # Thiếu cả đề bài và ảnh -> 422
    empty = client.post("/api/parent/homework", data={"title": "Trống", "instruction": ""})
    assert empty.status_code == 422

    # File không phải ảnh -> 415
    bad_file = client.post(
        "/api/parent/homework",
        data={"title": "Sai loại", "instruction": "Làm bài 1"},
        files={"image": ("note.txt", b"hello", "text/plain")},
    )
    assert bad_file.status_code == 415

    # Giao bài hợp lệ kèm ảnh PNG
    created = client.post(
        "/api/parent/homework",
        data={"title": "Bài tập cuối tuần", "instruction": "Làm bài 2 trang 15"},
        files={"image": ("de_bai.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
    )
    assert created.status_code == 200
    hw = created.json()
    assert hw["title"] == "Bài tập cuối tuần"
    assert hw["completed"] is False
    assert hw["image_data_url"].startswith("data:image/png;base64,")

    # Danh sách bài chưa làm có bài này
    listed = client.get("/api/parent/homework")
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    # Đánh dấu hoàn thành -> không còn trong danh sách chưa làm
    done = client.post(f"/api/parent/homework/{hw['id']}/complete")
    assert done.status_code == 200
    assert done.json()["completed"] is True
    assert client.get("/api/parent/homework").json() == []
    assert len(client.get("/api/parent/homework?include_completed=true").json()) == 1

    # Xoá bài tập
    deleted = client.delete(f"/api/parent/homework/{hw['id']}")
    assert deleted.status_code == 200
    assert client.get("/api/parent/homework?include_completed=true").json() == []
