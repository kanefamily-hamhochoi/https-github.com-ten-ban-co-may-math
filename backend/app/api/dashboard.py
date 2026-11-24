from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.core.access import rate_limit
from app.db.session import get_db
from app.db.crud import ensure_chapters, get_or_create_default_user
from app.db.models import User, Chapter, ChapterPractice, MistakeLog, PracticeAttempt
from app.schemas.user_schema import DashboardResponse, ChapterProgressItem, MistakeLogItem
from app.services.session_service import close_abandoned_sessions

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

# Số buổi luyện một chương để thanh tiến độ đầy (chương "hoàn thành" khi đủ số buổi và không còn lỗi chưa sửa).
SESSIONS_TARGET_PER_CHAPTER = 5


def seed_chapters_and_user_if_needed(db: Session, user_id: int) -> User:
    user = get_or_create_default_user(db, user_id)
    ensure_chapters(db)
    return user


@router.get("/{user_id}", response_model=DashboardResponse, dependencies=[Depends(rate_limit("dashboard", 300))])
def get_user_dashboard(user_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    user = seed_chapters_and_user_if_needed(db, user_id)
    # Tự kết thúc + phân tích các buổi con bỏ dở (chạy nền, không làm chậm màn hình chính).
    background_tasks.add_task(close_abandoned_sessions, db.get_bind(), user.id)

    chapters = db.query(Chapter).order_by(Chapter.id.asc()).all()
    unresolved_logs = (
        db.query(MistakeLog)
        .filter(MistakeLog.user_id == user.id, MistakeLog.resolved.is_(False))
        .all()
    )

    chapter_map = {c.id: c.chapter_name for c in chapters}

    # Tiến độ thật: số buổi học (khác nhau) đã luyện mỗi chương, theo phân tích AI khi kết thúc buổi.
    sessions_per_chapter = dict(
        db.query(ChapterPractice.chapter_id, func.count(func.distinct(ChapterPractice.session_id)))
        .filter(ChapterPractice.user_id == user.id)
        .group_by(ChapterPractice.chapter_id)
        .all()
    )
    # Lượt làm bài tập thực hành đúng từ một nửa trở lên cũng tính là một buổi luyện chương đó.
    practice_per_chapter = dict(
        db.query(PracticeAttempt.chapter_id, func.count(PracticeAttempt.id))
        .filter(PracticeAttempt.user_id == user.id, PracticeAttempt.correct_count * 2 >= PracticeAttempt.total)
        .group_by(PracticeAttempt.chapter_id)
        .all()
    )
    chapters_with_open_mistakes = {m.chapter_id for m in unresolved_logs}

    progress_list = []
    for ch in chapters:
        sessions = sessions_per_chapter.get(ch.id, 0) + practice_per_chapter.get(ch.id, 0)
        progress_list.append(
            ChapterProgressItem(
                id=ch.id,
                chapter_name=ch.chapter_name,
                semester=ch.semester,
                progress_percent=min(100, round(sessions * 100 / SESSIONS_TARGET_PER_CHAPTER)),
                sessions_count=sessions,
                sessions_target=SESSIONS_TARGET_PER_CHAPTER,
                completed=sessions >= SESSIONS_TARGET_PER_CHAPTER and ch.id not in chapters_with_open_mistakes,
            )
        )

    mistake_items = [
        MistakeLogItem(
            id=m.id,
            user_id=m.user_id,
            chapter_id=m.chapter_id,
            chapter_name=chapter_map.get(m.chapter_id, f"Chương {m.chapter_id}"),
            error_description=m.error_description,
            resolved=m.resolved,
        )
        for m in unresolved_logs
    ]

    return DashboardResponse(
        user_id=user.id,
        student_name=user.student_name,
        grade=user.grade,
        chapters_progress=progress_list,
        unresolved_mistakes=mistake_items,
    )
