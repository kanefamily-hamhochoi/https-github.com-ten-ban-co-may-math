from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

def normalize_db_url(url: str) -> str:
    """
    Ghi rõ driver Postgres thay vì dùng mặc định của SQLAlchemy (SQLAlchemy 2.1 đổi mặc định sang
    'psycopg' v3, không có trong requirements). Dùng psycopg2 nếu có, không thì pg8000 (thuần Python).
    """
    if url.startswith("postgres://"):  # một số nhà cung cấp dùng tiền tố cũ này
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        try:
            import psycopg2  # noqa: F401
            driver = "psycopg2"
        except ImportError:
            driver = "pg8000"
        url = url.replace("postgresql://", f"postgresql+{driver}://", 1)
    return url


db_url = normalize_db_url(settings.DB_URL)


def _build_engine(url: str):
    if url.startswith("sqlite"):
        return create_engine(url, connect_args={"check_same_thread": False})
    # pool_pre_ping: tự kết nối lại khi Postgres ngắt kết nối. Lỗi kết nối được báo ra ngoài,
    # không âm thầm chuyển sang SQLite (tránh mất dữ liệu trên production).
    return create_engine(url, pool_pre_ping=True)


engine = _build_engine(db_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
