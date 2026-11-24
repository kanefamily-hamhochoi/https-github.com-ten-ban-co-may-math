"""
Kết thúc một buổi học: phân tích AI (sổ lỗi sai, chương đã luyện), lập báo cáo và gửi phụ huynh.
Dùng chung cho nút "Kết thúc buổi học" và việc tự đóng các buổi con bỏ dở (đóng app mà không bấm nút).
"""
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.crud import ensure_chapters
from app.db.models import Chapter, ChapterPractice, ChatSession, Message, MistakeLog, RoleEnum, User
from app.services.gemini_service import gemini_service
from app.services.notify_service import describe_telegram_error, notify_service

logger = logging.getLogger(__name__)


@dataclass
class SessionReport:
    user_id: int
    report_text: str
    telegram_sent: bool
    mistakes_count: int


def _as_utc(dt: datetime) -> datetime:
    # SQLite trả về datetime không có múi giờ; coi như UTC.
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _claim_session_end(db: Session, chat_session: ChatSession, end_time: datetime) -> bool:
    """Đặt end_time một cách nguyên tử. True nếu lần gọi này là lần kết thúc buổi học đầu tiên."""
    claimed = (
        db.query(ChatSession)
        .filter(ChatSession.id == chat_session.id, ChatSession.end_time.is_(None))
        .update({"end_time": end_time}, synchronize_session=False)
    )
    db.commit()
    db.refresh(chat_session)
    return claimed == 1


def finalize_session(
    db: Session,
    chat_session: ChatSession,
    end_time: Optional[datetime] = None,
    report_if_empty: bool = True,
) -> SessionReport:
    """
    Kết thúc buổi học và trả về báo cáo. Gọi lại cho buổi đã kết thúc thì chỉ dựng lại báo cáo,
    không phân tích / ghi sổ lỗi / gửi Telegram lần nữa.
    report_if_empty=False: buổi con chưa gửi gì thì không gửi báo cáo cho phụ huynh.
    """
    first_time_ending = _claim_session_end(db, chat_session, end_time or datetime.now(timezone.utc))
    user = db.query(User).filter(User.id == chat_session.user_id).first()

    elapsed = _as_utc(chat_session.end_time) - _as_utc(chat_session.start_time)
    duration_minutes = max(1, round(elapsed.total_seconds() / 60))

    messages = (
        db.query(Message)
        .filter(Message.session_id == chat_session.id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )
    student_turns = sum(1 for m in messages if m.role == RoleEnum.user)
    ensure_chapters(db)

    def open_mistakes():
        return (
            db.query(MistakeLog)
            .filter(MistakeLog.user_id == user.id, MistakeLog.resolved.is_(False))
            .order_by(MistakeLog.id.asc())
            .all()
        )

    analysis = None
    if first_time_ending and student_turns > 0:
        chapters = [{"id": c.id, "chapter_name": c.chapter_name} for c in db.query(Chapter).all()]
        tracked = [{"id": m.id, "error_description": m.error_description} for m in open_mistakes()]
        analysis = gemini_service.analyze_session(messages, chapters, tracked)

    newly_resolved = []
    if analysis is not None:
        for chapter_id in analysis.chapters_practiced:
            db.add(ChapterPractice(user_id=user.id, session_id=chat_session.id, chapter_id=chapter_id))
        for mistake in analysis.new_mistakes:
            db.add(
                MistakeLog(
                    user_id=user.id,
                    chapter_id=mistake.chapter_id,
                    error_description=mistake.description,
                    resolved=False,
                )
            )
        if analysis.resolved_mistake_ids:
            resolved_rows = (
                db.query(MistakeLog)
                .filter(MistakeLog.user_id == user.id, MistakeLog.id.in_(analysis.resolved_mistake_ids))
                .all()
            )
            for row in resolved_rows:
                row.resolved = True
                newly_resolved.append(row.error_description)
        db.commit()

    if student_turns == 0:
        strengths = "Buổi học kết thúc trước khi con gửi câu hỏi hay bài làm nào."
    elif analysis is not None:
        strengths = analysis.strengths
    else:
        strengths = f"Con đã trao đổi {student_turns} lượt với Cô Mây trong buổi học."
    if newly_resolved:
        strengths += " Con đã khắc phục được lỗi cũ: " + "; ".join(newly_resolved)

    mistake_descriptions = [m.error_description for m in open_mistakes()]
    report_text = notify_service.format_parent_report(
        duration_minutes=duration_minutes,
        topic=chat_session.topic or "Toán 7",
        strengths=strengths,
        mistake_descriptions=mistake_descriptions,
    )

    # Chỉ gửi Telegram một lần cho mỗi buổi học, và chỉ khi đã cấu hình bot + chat ID phụ huynh.
    telegram_sent = False
    should_notify = first_time_ending and (student_turns > 0 or report_if_empty)
    if should_notify and user.parent_telegram_id and settings.TELEGRAM_TOKEN:
        try:
            notify_service.send_telegram_report(chat_id=user.parent_telegram_id, report_text=report_text)
            telegram_sent = True
        except Exception as exc:
            # Không log exc đầy đủ vì URL lỗi có chứa bot token.
            logger.error("Gửi báo cáo Telegram thất bại: %s", describe_telegram_error(exc))

    return SessionReport(
        user_id=user.id,
        report_text=report_text,
        telegram_sent=telegram_sent,
        mistakes_count=len(mistake_descriptions),
    )


def close_abandoned_sessions(bind, user_id: int, idle_minutes: Optional[int] = None) -> int:
    """
    Tự kết thúc các buổi học con bỏ dở (không bấm "Kết thúc buổi học") đã im lặng quá idle_minutes.
    Giờ kết thúc = tin nhắn cuối cùng, để thời gian học trong báo cáo đúng thực tế.
    Chạy nền (BackgroundTasks) với phiên DB riêng. Trả về số buổi đã đóng.
    """
    idle = timedelta(minutes=idle_minutes if idle_minutes is not None else settings.ABANDONED_SESSION_MINUTES)
    now = datetime.now(timezone.utc)
    closed = 0
    db = Session(bind=bind)
    try:
        open_sessions = (
            db.query(ChatSession)
            .filter(ChatSession.user_id == user_id, ChatSession.end_time.is_(None))
            .order_by(ChatSession.id.asc())
            .all()
        )
        for chat_session in open_sessions:
            last_activity = (
                db.query(func.max(Message.created_at)).filter(Message.session_id == chat_session.id).scalar()
                or chat_session.start_time
            )
            last_activity = _as_utc(last_activity)
            if now - last_activity < idle:
                continue
            try:
                finalize_session(db, chat_session, end_time=last_activity, report_if_empty=False)
                closed += 1
            except Exception:
                db.rollback()
                logger.exception("Không tự đóng được buổi học %s", chat_session.id)
    finally:
        db.close()
    if closed:
        logger.info("Đã tự đóng %d buổi học bỏ dở của học sinh %s", closed, user_id)
    return closed
