"""
Dọn dữ liệu mẫu do phiên bản cũ tự tạo (chạy một lần trên database production sau khi deploy bản mới).

Phiên bản cũ tạo học sinh với liên hệ phụ huynh giả (Telegram 123456789, email/Zalo mẫu) và một
lỗi sai giả "Con hay nhầm dấu khi nhân hai số âm." -> báo cáo có thể bị gửi tới người lạ trên
Telegram và luôn kèm lỗi sai giả.

Mặc định chỉ XEM sẽ thay đổi gì (không ghi gì). Thêm --apply để thực hiện.

    cd backend
    python -m scripts.cleanup_placeholder_data                 # dùng DB_URL trong .env / biến môi trường
    python -m scripts.cleanup_placeholder_data --apply
    python -m scripts.cleanup_placeholder_data --db-url "postgresql://..." --apply
"""
import argparse
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

PLACEHOLDER_CONTACTS = {
    "parent_telegram_id": "123456789",
    "parent_email": "phuhuynh@example.com",
    "parent_zalo_id": "0901234567",
}
PLACEHOLDER_MISTAKE = "Con hay nhầm dấu khi nhân hai số âm."


def run(db_url: str, apply: bool) -> int:
    from app.db.models import MistakeLog, User

    engine = create_engine(db_url)
    changes = 0
    with Session(engine) as db:
        for field, value in PLACEHOLDER_CONTACTS.items():
            rows = db.query(User).filter(getattr(User, field) == value).all()
            for user in rows:
                print(f"- users.id={user.id}: xoá {field} mẫu ({value})")
                setattr(user, field, None)
                changes += 1

        fake_mistakes = db.query(MistakeLog).filter(MistakeLog.error_description == PLACEHOLDER_MISTAKE).all()
        for m in fake_mistakes:
            print(f"- mistake_logs.id={m.id} (user {m.user_id}): xoá lỗi sai mẫu \"{PLACEHOLDER_MISTAKE}\"")
            db.delete(m)
            changes += 1

        if not changes:
            print("Không có dữ liệu mẫu nào cần dọn.")
        elif apply:
            db.commit()
            print(f"Đã dọn {changes} mục.")
        else:
            db.rollback()
            print(f"Chạy thử: {changes} mục sẽ được dọn. Thêm --apply để thực hiện.")
    return changes


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--db-url", help="URL database (mặc định: DB_URL trong .env / biến môi trường)")
    parser.add_argument("--apply", action="store_true", help="Thực hiện thay đổi (mặc định chỉ chạy thử)")
    args = parser.parse_args()

    db_url = args.db_url
    if not db_url:
        from app.core.config import settings

        db_url = settings.DB_URL
    from app.db.session import normalize_db_url

    run(normalize_db_url(db_url), args.apply)


if __name__ == "__main__":
    main()
