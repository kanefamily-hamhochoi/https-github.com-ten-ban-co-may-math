import socket
import time
from typing import List, Dict, Any, Optional
import requests
import urllib3.util.connection as _urllib3_connection

# Trên Railway, IPv6 tới api.telegram.org không dùng được (kiểm tra thực tế: IPv6 lỗi, IPv4 ổn).
# requests chỉ dùng để gọi Telegram trong app này (Gemini dùng thư viện khác), nên ép IPv4 cho requests.
_urllib3_connection.allowed_gai_family = lambda: socket.AF_INET
from app.core.config import settings


class TelegramError(Exception):
    """Telegram từ chối tin nhắn; thông báo gồm mã lỗi và lý do Telegram đưa ra (không chứa token)."""


def describe_telegram_error(exc: Exception) -> str:
    """Mô tả lỗi gửi Telegram để ghi log / hiển thị, không bao giờ chứa bot token."""
    if isinstance(exc, TelegramError):
        return f"Telegram từ chối: {exc}"
    if isinstance(exc, requests.ReadTimeout):
        return "Đã gửi tới Telegram nhưng chờ phản hồi quá lâu (tin có thể đã tới hoặc chưa)"
    if isinstance(exc, (requests.ConnectionError, requests.ConnectTimeout)):
        return "Không kết nối được tới máy chủ Telegram"
    return type(exc).__name__


def telegram_network_diagnostics(token: str) -> Dict[str, Any]:
    """
    Chẩn đoán đường mạng từ server tới api.telegram.org (DNS, kết nối TCP theo IPv4/IPv6,
    gọi getMe mặc định và ép IPv4). Kết quả không chứa token.
    """
    import socket
    import urllib3.util.connection as urllib3_connection

    out: Dict[str, Any] = {}
    try:
        infos = socket.getaddrinfo("api.telegram.org", 443, proto=socket.IPPROTO_TCP)
        addrs = sorted({(info[0], info[4][0]) for info in infos}, key=lambda a: a[0])
        out["dns"] = [f"{'IPv6' if fam == socket.AF_INET6 else 'IPv4'} {ip}" for fam, ip in addrs]
        for fam, ip in addrs[:4]:
            sock = socket.socket(fam, socket.SOCK_STREAM)
            sock.settimeout(5)
            started = time.time()
            try:
                sock.connect((ip, 443))
                out[f"tcp {ip}"] = f"ok {time.time() - started:.2f}s"
            except Exception as exc:
                out[f"tcp {ip}"] = type(exc).__name__
            finally:
                sock.close()
    except Exception as exc:
        out["dns"] = type(exc).__name__

    url = f"https://api.telegram.org/bot{token}/getMe"

    def timed_get(label: str) -> None:
        started = time.time()
        try:
            r = requests.get(url, timeout=(5, 15))
            out[label] = f"HTTP {r.status_code} in {time.time() - started:.1f}s"
            if r.status_code != 200:
                try:
                    body = r.json()
                    out[label] += f" | {body.get('description')} | retry_after={body.get('parameters', {}).get('retry_after')}"
                except ValueError:
                    pass
        except Exception as exc:
            out[label] = f"{type(exc).__name__} after {time.time() - started:.1f}s"

    timed_get("getMe default")
    original = urllib3_connection.allowed_gai_family
    urllib3_connection.allowed_gai_family = lambda: socket.AF_INET
    try:
        timed_get("getMe IPv4 only")
    finally:
        urllib3_connection.allowed_gai_family = original
    return out


class NotifyService:
    def __init__(self, telegram_token: Optional[str] = None):
        self.telegram_token = telegram_token or settings.TELEGRAM_TOKEN

    def format_parent_report(
        self,
        duration_minutes: int,
        topic: str,
        strengths: str,
        mistake_descriptions: List[str],
    ) -> str:
        """
        Tạo nội dung báo cáo gửi phụ huynh theo đúng chuẩn Master Specification:
        📊 BÁO CÁO HỌC TOÁN HÔM NAY CỦA CON
        """
        if mistake_descriptions:
            joined_mistakes = "; ".join(mistake_descriptions)
            mistake_line = joined_mistakes
        else:
            mistake_line = "Chưa ghi nhận lỗi sai nào cần lưu ý."

        report_message = (
            "📊 BÁO CÁO HỌC TOÁN HÔM NAY CỦA CON\n\n"
            f"Thời gian học: {duration_minutes} phút\n\n"
            f"Nội dung đã học: {topic}\n\n"
            f"Điểm mạnh: {strengths}\n\n"
            f"Điểm cần lưu ý (Lỗi sai): {mistake_line}"
        )
        return report_message

    def send_telegram_report(self, chat_id: str, report_text: str) -> Dict[str, Any]:
        """
        Gửi tin nhắn báo cáo tới Telegram của phụ huynh qua Telegram Bot API.
        """
        url = f"https://api.telegram.org/bot{self.telegram_token}/sendMessage"
        payload = {
            "chat_id": chat_id,
            "text": report_text,
        }
        # Chỉ thử lại khi CHƯA kết nối được (tin chắc chắn chưa gửi). Không thử lại khi đã gửi nhưng
        # chờ phản hồi quá lâu (ReadTimeout), vì tin có thể đã tới và thử lại sẽ gửi trùng cho phụ huynh.
        last_error = None
        for attempt in range(3):
            try:
                response = requests.post(url, json=payload, timeout=(10, 30))
                try:
                    body = response.json()
                except ValueError:
                    body = {}
                if response.status_code != 200 or not body.get("ok", False):
                    # Lỗi do Telegram trả về (token sai, chưa bấm Start với bot...): nêu rõ lý do, không kèm token.
                    raise TelegramError(f"{response.status_code}: {body.get('description', 'không rõ lý do')}")
                return body
            except (requests.ConnectionError, requests.ConnectTimeout) as exc:
                if isinstance(exc, requests.ReadTimeout):
                    raise
                last_error = exc
                time.sleep(2 * (attempt + 1))
        raise last_error


notify_service = NotifyService()
