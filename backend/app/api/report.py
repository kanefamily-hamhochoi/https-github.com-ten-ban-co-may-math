from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.access import rate_limit
from app.core.config import settings
from app.core.security import require_session_token
from app.db.crud import DEFAULT_USER_ID, get_or_create_default_user
from app.db.models import ChatSession
from app.db.session import get_db
from app.schemas.user_schema import ReportTriggerRequest, ReportTriggerResponse
from app.services.notify_service import describe_telegram_error, notify_service, telegram_network_diagnostics
from app.services.session_service import finalize_session

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.post("/trigger", response_model=ReportTriggerResponse, dependencies=[Depends(rate_limit("report", 20))])
def trigger_parent_report(req: ReportTriggerRequest, db: Session = Depends(get_db)):
    require_session_token(req.session_id, req.session_token)
    chat_session = db.query(ChatSession).filter(ChatSession.id == req.session_id).first()
    if not chat_session:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên học.")

    report = finalize_session(db, chat_session)
    return ReportTriggerResponse(
        status="success",
        user_id=report.user_id,
        report_text=report.report_text,
        telegram_sent=report.telegram_sent,
        mistakes_count=report.mistakes_count,
    )


@router.post("/telegram-test", dependencies=[Depends(rate_limit("telegram_test", 5))])
def send_telegram_test(db: Session = Depends(get_db)):
    """
    Gửi một tin nhắn thử tới Telegram của phụ huynh (học sinh mặc định) để kiểm tra cấu hình.
    Trả về lý do cụ thể nếu không gửi được. Cần mã PIN gia đình như mọi API khác.
    """
    user = get_or_create_default_user(db, DEFAULT_USER_ID)
    if not settings.TELEGRAM_TOKEN:
        return {"sent": False, "reason": "Server chưa đặt TELEGRAM_TOKEN."}
    if not user.parent_telegram_id:
        return {"sent": False, "reason": "Chưa có chat ID phụ huynh (PARENT_TELEGRAM_ID)."}
    try:
        notify_service.send_telegram_report(
            chat_id=user.parent_telegram_id,
            report_text="✅ Tin nhắn thử từ Cô Mây: báo cáo học tập sẽ được gửi về đây sau mỗi buổi học.",
        )
        return {"sent": True, "reason": None}
    except Exception as exc:
        return {
            "sent": False,
            "reason": describe_telegram_error(exc),
            "network": telegram_network_diagnostics(settings.TELEGRAM_TOKEN),
        }
