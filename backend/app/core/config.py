import logging
import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
load_dotenv(BASE_DIR / ".env")

logger = logging.getLogger(__name__)


def _csv_env(name: str, default: str = "") -> list:
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


def _secret_key() -> str:
    key = os.getenv("SECRET_KEY")
    if key:
        return key
    logger.warning(
        "SECRET_KEY chưa được đặt: đang dùng khoá ngẫu nhiên, các phiên học sẽ mất hiệu lực khi server khởi động lại."
    )
    return secrets.token_hex(32)


class Settings:
    PROJECT_NAME: str = "Gia Sư Toán 7 - Cô Mây"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    # Không đặt DB_URL -> dùng SQLite cục bộ cho dev. Đã đặt DB_URL mà không kết nối được -> báo lỗi, không âm thầm đổi DB.
    DB_URL: str = os.getenv("DB_URL", "sqlite:///./comay_local.db")
    TELEGRAM_TOKEN: str = os.getenv("TELEGRAM_TOKEN", "")
    # Telegram chat ID của phụ huynh cho học sinh mặc định. Để trống = không gửi báo cáo Telegram.
    PARENT_TELEGRAM_ID: str = os.getenv("PARENT_TELEGRAM_ID", "")
    STUDENT_NAME: str = os.getenv("STUDENT_NAME", "Bảo Ngọc")
    # Thử lần lượt từng model; model sau được dùng khi model trước quá tải hoặc lỗi.
    GEMINI_MODELS: list = _csv_env(
        "GEMINI_MODELS",
        "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite",
    )
    # Thời gian chờ tối đa cho mỗi lần gọi một model; quá hạn thì chuyển sang model tiếp theo.
    GEMINI_TIMEOUT_SECONDS: int = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "20"))
    # Danh sách origin được gọi API từ trình duyệt (phân tách bằng dấu phẩy). Rỗng = chỉ cùng domain.
    ALLOWED_ORIGINS: list = _csv_env("ALLOWED_ORIGINS")
    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "10"))
    # Mã PIN gia đình (tuỳ chọn). Đặt thì app hỏi PIN một lần trên mỗi thiết bị; để trống thì không hỏi.
    APP_PIN: str = os.getenv("APP_PIN", "")
    # Buổi học im lặng quá số phút này (con đóng app không bấm "Kết thúc") sẽ được tự kết thúc và phân tích.
    ABANDONED_SESSION_MINUTES: int = int(os.getenv("ABANDONED_SESSION_MINUTES", "30"))
    SECRET_KEY: str = _secret_key()


settings = Settings()
