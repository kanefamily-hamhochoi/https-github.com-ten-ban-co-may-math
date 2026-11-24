import hashlib
import hmac
from fastapi import HTTPException
from app.core.config import settings


def make_session_token(session_id: int) -> str:
    """Token ký HMAC cho một phiên học: chỉ trình duyệt đã tạo phiên mới gửi tin / kết thúc phiên được."""
    message = f"chat_session:{session_id}".encode()
    return hmac.new(settings.SECRET_KEY.encode(), message, hashlib.sha256).hexdigest()


def require_session_token(session_id: int, token: str) -> None:
    if not token or not hmac.compare_digest(make_session_token(session_id), token):
        raise HTTPException(status_code=403, detail="Phiên học không hợp lệ hoặc đã hết hạn.")
