import enum
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    Enum,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


def utc_now():
    return datetime.now(timezone.utc)


class RoleEnum(str, enum.Enum):
    user = "user"
    model = "model"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    student_name = Column(String(255), nullable=False)
    grade = Column(Integer, default=7, nullable=False)
    parent_telegram_id = Column(String(255), nullable=True)
    parent_email = Column(String(255), nullable=True)
    parent_zalo_id = Column(String(255), nullable=True)

    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")
    mistake_logs = relationship("MistakeLog", back_populates="user", cascade="all, delete-orphan")


class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    chapter_name = Column(String(255), nullable=False)
    semester = Column(Integer, nullable=False)  # 1 or 2

    mistake_logs = relationship("MistakeLog", back_populates="chapter")


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    start_time = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=True)
    topic = Column(String(255), nullable=True)

    user = relationship("User", back_populates="chat_sessions")
    messages = relationship("Message", back_populates="session", cascade="all, delete-orphan", order_by="Message.created_at")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False, index=True)
    role = Column(Enum(RoleEnum), nullable=False)
    content = Column(Text, nullable=False)
    image_url = Column(String(512), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    session = relationship("ChatSession", back_populates="messages")


class MistakeLog(Base):
    __tablename__ = "mistake_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False, index=True)
    error_description = Column(Text, nullable=False)
    resolved = Column(Boolean, default=False, nullable=False)

    user = relationship("User", back_populates="mistake_logs")
    chapter = relationship("Chapter", back_populates="mistake_logs")


class PracticeAttempt(Base):
    """Một lượt làm bài tập thực hành của một chương (phần "Học bài theo chương")."""

    __tablename__ = "practice_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False, index=True)
    correct_count = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class ChapterPractice(Base):
    """Một buổi học đã luyện tập một chương (do AI phân tích khi kết thúc buổi). Dùng để tính tiến độ thật."""

    __tablename__ = "chapter_practice"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class AssignedHomework(Base):
    """Bài tập phụ huynh giao cho con (có thể kèm văn bản và/hoặc ảnh đề bài)."""

    __tablename__ = "assigned_homework"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    instruction = Column(Text, nullable=True)
    image_mime = Column(String(64), nullable=True)
    image_base64 = Column(Text, nullable=True)
    completed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
