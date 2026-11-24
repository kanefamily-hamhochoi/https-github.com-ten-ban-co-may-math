import logging
import threading
import time
from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from app.core.config import settings
from app.core.prompts import CO_MAY_UNAVAILABLE_MESSAGE, build_system_instruction

try:
    from google import genai
    from google.genai import types
except Exception:  # pragma: no cover - thư viện chưa cài / môi trường bị chặn
    genai = None
    types = None

logger = logging.getLogger(__name__)


class NewMistake(BaseModel):
    chapter_id: int
    description: str


class SessionAnalysis(BaseModel):
    strengths: str
    chapters_practiced: List[int] = []
    new_mistakes: List[NewMistake] = []
    resolved_mistake_ids: List[int] = []


def _retry_delay_seconds(exc: Exception) -> Optional[float]:
    """Đọc thời gian Google yêu cầu chờ (retryDelay, vd '1779s') trong lỗi 429, nếu có."""
    details = getattr(exc, "details", None)
    if not isinstance(details, dict):
        return None
    for item in details.get("error", {}).get("details") or []:
        delay = item.get("retryDelay") if isinstance(item, dict) else None
        if isinstance(delay, str) and delay.endswith("s"):
            try:
                return float(delay[:-1])
            except ValueError:
                return None
    return None


def _cooldown_for(exc: Exception) -> float:
    """Số giây tạm bỏ qua một model sau khi nó lỗi, tuỳ loại lỗi."""
    code = getattr(exc, "code", None)
    text = str(exc)
    if code == 429 or "RESOURCE_EXHAUSTED" in text:
        # Hết hạn mức (gói miễn phí: ~20 lượt/ngày/model): bỏ qua tới khi Google cho phép lại.
        return min(max(_retry_delay_seconds(exc) or 900, 60), 6 * 3600)
    if code == 404 or "NOT_FOUND" in text:
        return 6 * 3600
    if code == 503 or "UNAVAILABLE" in text:
        return 120
    if code == 504 or "DEADLINE" in text or "timed out" in text.lower() or "timeout" in type(exc).__name__.lower():
        # Model treo tới hết thời gian chờ là tốn nhiều thời gian nhất cho con -> nghỉ lâu hơn.
        return 300
    return 30


class GeminiService:
    def __init__(self, api_key: Optional[str] = None, models: Optional[List[str]] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY
        self.models = models or settings.GEMINI_MODELS
        self._client = None
        # Model đang "nghỉ" (vừa lỗi/hết hạn mức) -> thời điểm được thử lại. Giúp không phải chờ
        # lần lượt các model hỏng ở mỗi tin nhắn (nguyên nhân chính làm Cô Mây trả lời chậm).
        self._cooldown_until: Dict[str, float] = {}
        self._no_thinking_config: set = set()
        self._lock = threading.Lock()

    def _models_to_try(self) -> List[str]:
        now = time.monotonic()
        with self._lock:
            ready = [m for m in self.models if self._cooldown_until.get(m, 0) <= now]
            if ready:
                return ready
            # Tất cả đang nghỉ: vẫn thử, ưu tiên model sắp hết thời gian nghỉ nhất.
            return sorted(self.models, key=lambda m: self._cooldown_until.get(m, 0))

    def _record_failure(self, model_name: str, exc: Exception) -> None:
        seconds = _cooldown_for(exc)
        with self._lock:
            self._cooldown_until[model_name] = time.monotonic() + seconds
        logger.warning("Gemini model %s lỗi, tạm bỏ qua %ds: %s", model_name, seconds, str(exc)[:200])

    def _record_success(self, model_name: str) -> None:
        with self._lock:
            self._cooldown_until.pop(model_name, None)

    def _config(self, model_name: str, **kwargs) -> Any:
        """Cấu hình gọi model; model Flash (không phải lite) giảm 'suy nghĩ' để trả lời nhanh hơn."""
        if "lite" not in model_name and model_name not in self._no_thinking_config:
            kwargs["thinking_config"] = types.ThinkingConfig(thinking_level="LOW")
        return types.GenerateContentConfig(**kwargs)

    def _call_with_fallback(self, call, label: str):
        """
        Gọi lần lượt các model sẵn sàng. call(model_name) trả về kết quả, hoặc None (coi là không dùng được).
        Model nào không hỗ trợ thinking_config thì thử lại ngay không kèm cấu hình đó.
        """
        for model_name in self._models_to_try():
            for _ in range(2):
                try:
                    result = call(model_name)
                    if result is None:
                        logger.warning("%s: model %s trả về kết quả rỗng/không hợp lệ", label, model_name)
                        break
                    self._record_success(model_name)
                    return model_name, result
                except Exception as exc:
                    if getattr(exc, "code", None) == 400 and "thinking" in str(exc).lower() \
                            and model_name not in self._no_thinking_config:
                        self._no_thinking_config.add(model_name)
                        continue
                    self._record_failure(model_name, exc)
                    break
        return None, None

    @property
    def client(self) -> Any:
        if self._client is None:
            if genai is None:
                raise RuntimeError("Chưa cài thư viện google-genai.")
            if not self.api_key:
                raise RuntimeError("Chưa đặt GEMINI_API_KEY.")
            # Có timeout để một model bị treo không làm đứng màn hình của con; quá hạn -> thử model tiếp theo.
            # attempts=1: SDK không tự thử lại (mỗi lần thử lại cộng thêm thời gian chờ);
            # việc thử lại do vòng lặp qua settings.GEMINI_MODELS đảm nhận, chuyển ngay sang model khác.
            self._client = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(
                    timeout=settings.GEMINI_TIMEOUT_SECONDS * 1000,
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        return self._client

    def build_gemini_history(self, db_messages: List[Any]) -> List[Any]:
        """Chuyển lịch sử tin nhắn trong DB sang định dạng Content của Google GenAI SDK."""
        history: List[Any] = []
        for msg in db_messages:
            role_val = msg.role.value if hasattr(msg.role, "value") else str(msg.role)
            sdk_role = "model" if role_val == "model" else "user"
            history.append(types.Content(role=sdk_role, parts=[types.Part.from_text(text=msg.content)]))
        return history

    def generate_socratic_response(
        self,
        history_messages: List[Any],
        user_text: str,
        image_bytes: Optional[bytes] = None,
        image_mime_type: str = "image/jpeg",
        mode_label: str = "",
    ) -> Dict[str, Any]:
        """
        Gửi tin nhắn của con tới Gemini với system instruction của Cô Mây.
        Thử lần lượt các model trong settings.GEMINI_MODELS. Nếu tất cả đều lỗi,
        trả về ok=False cùng lời nhắn trung thực (không bịa nhận xét về bài làm).
        """
        has_image = bool(image_bytes)
        prompt_text = (user_text or "").strip() or "Cô Mây ơi, xem giúp con tờ giấy nháp này với ạ!"

        try:
            client = self.client
            history = self.build_gemini_history(history_messages)
            message: Any = prompt_text
            if has_image:
                message = [types.Part.from_bytes(data=image_bytes, mime_type=image_mime_type), prompt_text]
            system_instruction = build_system_instruction(mode_label)
        except Exception:
            logger.exception("Không khởi tạo được Gemini")
            return {"reply": CO_MAY_UNAVAILABLE_MESSAGE, "ok": False, "model_used": None}

        def call(model_name: str) -> Optional[str]:
            config = self._config(model_name, system_instruction=system_instruction, temperature=0.4)
            chat = client.chats.create(model=model_name, config=config, history=history)
            response = chat.send_message(message)
            return (getattr(response, "text", None) or "").strip() or None

        started = time.monotonic()
        model_used, reply_text = self._call_with_fallback(call, "Trả lời")
        if reply_text:
            logger.info("Trả lời bằng %s trong %.1fs", model_used, time.monotonic() - started)
            return {"reply": reply_text, "ok": True, "model_used": model_used}

        logger.error("Tất cả Gemini model đều lỗi: %s", self.models)
        return {"reply": CO_MAY_UNAVAILABLE_MESSAGE, "ok": False, "model_used": None}

    def analyze_session(
        self,
        transcript_messages: List[Any],
        chapters: List[Dict[str, Any]],
        open_mistakes: List[Dict[str, Any]],
    ) -> Optional[SessionAnalysis]:
        """
        Phân tích một buổi học đã kết thúc (một lần gọi AI, trả về JSON có cấu trúc):
        điểm mạnh, các chương đã luyện, lỗi sai mới, và lỗi cũ con đã khắc phục.
        Kết quả đã được lọc: chỉ giữ id chương / id lỗi hợp lệ. None nếu không phân tích được.
        """
        lines = []
        for msg in transcript_messages:
            role_val = msg.role.value if hasattr(msg.role, "value") else str(msg.role)
            speaker = "Cô Mây" if role_val == "model" else "Con"
            lines.append(f"{speaker}: {msg.content}")
        if not any(line.startswith("Con:") for line in lines):
            return None

        chapter_list = "\n".join(f"- {c['id']}: {c['chapter_name']}" for c in chapters)
        mistake_list = "\n".join(f"- {m['id']}: {m['error_description']}" for m in open_mistakes) or "(chưa có)"
        prompt = (
            "Bạn phân tích một buổi học Toán 7 (sách Kết nối tri thức) giữa gia sư Cô Mây và học sinh.\n"
            "Chỉ dựa vào hội thoại bên dưới, không bịa thêm. Trả về:\n"
            "- strengths: 1-2 câu tiếng Việt gửi phụ huynh về điểm mạnh con thể hiện. "
            "Nếu hội thoại quá ngắn để nhận xét, nói rõ điều đó.\n"
            "- chapters_practiced: id các chương con thực sự đã luyện trong buổi (chọn từ danh sách chương).\n"
            "- new_mistakes: lỗi sai về kiến thức con mắc trong buổi mà con CHƯA tự sửa được "
            "(tối đa 3; mỗi lỗi: id chương + mô tả ngắn 1 câu viết cho học sinh, xưng 'con'). "
            "Không tính lỗi trùng với danh sách lỗi đang theo dõi.\n"
            "- resolved_mistake_ids: id các lỗi trong danh sách lỗi đang theo dõi mà trong buổi này "
            "con đã làm đúng / tự sửa được rõ ràng.\n"
            "Viết tiếng Việt CÓ DẤU đầy đủ, văn bản thuần (không Markdown, không LaTeX).\n\n"
            f"DANH SÁCH CHƯƠNG:\n{chapter_list}\n\n"
            f"LỖI ĐANG THEO DÕI:\n{mistake_list}\n\n"
            "HỘI THOẠI:\n" + "\n".join(lines[-60:])
        )
        valid_chapters = {c["id"] for c in chapters}
        valid_mistakes = {m["id"] for m in open_mistakes}

        def call(model_name: str) -> Optional[SessionAnalysis]:
            config = self._config(
                model_name,
                response_mime_type="application/json",
                response_schema=SessionAnalysis,
                temperature=0.2,
            )
            result = self.client.models.generate_content(model=model_name, contents=prompt, config=config).parsed
            if not isinstance(result, SessionAnalysis) or not result.strengths.strip():
                return None
            return result

        _, result = self._call_with_fallback(call, "Phân tích buổi học")
        if result is None:
            return None
        return SessionAnalysis(
            strengths=result.strengths.strip()[:600],
            chapters_practiced=sorted({c for c in result.chapters_practiced if c in valid_chapters}),
            new_mistakes=[
                NewMistake(chapter_id=m.chapter_id, description=m.description.strip()[:300])
                for m in result.new_mistakes
                if m.chapter_id in valid_chapters and m.description.strip()
            ][:3],
            resolved_mistake_ids=sorted({i for i in result.resolved_mistake_ids if i in valid_mistakes}),
        )


gemini_service = GeminiService()
