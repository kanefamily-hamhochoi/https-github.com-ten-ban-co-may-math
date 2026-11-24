from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.prompts import DEFAULT_CHAPTERS_KNTT
from app.db.models import Chapter, User

DEFAULT_USER_ID = 1


def ensure_chapters(db: Session) -> None:
    """Tạo danh sách 10 chương Toán 7 (Kết nối tri thức) nếu DB còn trống."""
    if db.query(Chapter).count() == 0:
        for ch in DEFAULT_CHAPTERS_KNTT:
            db.add(Chapter(id=ch["id"], chapter_name=ch["chapter_name"], semester=ch["semester"]))
        db.commit()


def get_or_create_default_user(db: Session, user_id: int) -> User:
    """
    Trả về học sinh theo id. Chỉ tự tạo học sinh mặc định (id=1) khi DB còn trống;
    không tạo user cho id bất kỳ do client gửi lên.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        # PARENT_TELEGRAM_ID trên server là nguồn chính cho học sinh mặc định: đổi biến môi trường là có hiệu lực ngay.
        if (
            user.id == DEFAULT_USER_ID
            and settings.PARENT_TELEGRAM_ID
            and user.parent_telegram_id != settings.PARENT_TELEGRAM_ID
        ):
            user.parent_telegram_id = settings.PARENT_TELEGRAM_ID
            db.commit()
        return user
    if user_id != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Không tìm thấy học sinh.")
    user = User(
        id=DEFAULT_USER_ID,
        student_name=settings.STUDENT_NAME,
        grade=7,
        parent_telegram_id=settings.PARENT_TELEGRAM_ID or None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
