"""
Bảo vệ truy cập đơn giản cho ứng dụng gia đình:
- Giới hạn số request theo IP (chống người lạ spam làm tốn quota Gemini / spam Telegram).
- Mã PIN gia đình tuỳ chọn (APP_PIN): khi đã đặt, mọi API /api/* cần header X-App-Pin đúng.

Bộ đếm lưu trong bộ nhớ của tiến trình (phù hợp khi chạy 1 tiến trình uvicorn như hiện tại).
"""
import hmac
import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict
from fastapi import HTTPException, Request
from app.core.config import settings

_hits: Dict[str, Deque[float]] = defaultdict(deque)
_lock = threading.Lock()


def client_ip(request: Request) -> str:
    # Trên Render/Railway, proxy thêm IP thật của client vào CUỐI X-Forwarded-For;
    # các giá trị phía trước có thể do client tự giả mạo nên không dùng.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def _check(bucket: str, ip: str, limit: int, window_seconds: int) -> bool:
    """Ghi nhận 1 lượt; trả về False nếu vượt giới hạn trong cửa sổ thời gian."""
    now = time.monotonic()
    key = f"{bucket}:{ip}"
    with _lock:
        q = _hits[key]
        while q and now - q[0] > window_seconds:
            q.popleft()
        if len(q) >= limit:
            return False
        q.append(now)
        return True


def reset_rate_limits() -> None:
    with _lock:
        _hits.clear()


def rate_limit(bucket: str, limit: int, window_seconds: int = 3600):
    def dependency(request: Request) -> None:
        if not _check(bucket, client_ip(request), limit, window_seconds):
            raise HTTPException(status_code=429, detail="Con gửi hơi nhiều rồi, nghỉ một lát rồi thử lại nhé!")

    return dependency


def require_app_pin(request: Request) -> None:
    pin = settings.APP_PIN
    if not pin:
        return
    given = request.headers.get("x-app-pin", "")
    if given and hmac.compare_digest(given.encode(), pin.encode()):
        return
    # Đếm số lần nhập sai để chống dò PIN.
    if not _check("pin_fail", client_ip(request), limit=10, window_seconds=900):
        raise HTTPException(status_code=429, detail="Nhập sai mã quá nhiều lần, thử lại sau 15 phút.")
    detail = "Mã PIN chưa đúng, bố mẹ nhập lại nhé." if given else "Cần mã PIN gia đình."
    raise HTTPException(status_code=401, detail=detail)
