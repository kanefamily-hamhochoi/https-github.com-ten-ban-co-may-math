"""
Lưu kết quả phần "Bài tập thực hành" của từng chương.
- Mỗi lượt làm bài được lưu (tính vào tiến độ chương nếu đúng từ một nửa trở lên).
- Kỹ năng con làm sai được ghi vào Sổ lỗi sai; kỹ năng đang có trong sổ mà lần này con làm đúng hết
  thì được đánh dấu đã khắc phục.
"""
from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.core.access import rate_limit
from app.db.crud import DEFAULT_USER_ID, ensure_chapters, get_or_create_default_user
from app.db.models import Chapter, MistakeLog, PracticeAttempt
from app.db.session import get_db

router = APIRouter(prefix="/api/practice", tags=["practice"])


class ExerciseResult(BaseModel):
    exercise_id: str = Field(max_length=20)
    correct: bool
    skill: str = Field(default="", max_length=200)


class PracticeSubmission(BaseModel):
    results: List[ExerciseResult] = Field(min_length=1, max_length=30)


@router.post("/{chapter_id}", dependencies=[Depends(rate_limit("practice", 60))])
def save_practice(chapter_id: int, submission: PracticeSubmission, db: Session = Depends(get_db)):
    user = get_or_create_default_user(db, DEFAULT_USER_ID)
    ensure_chapters(db)
    if not db.query(Chapter).filter(Chapter.id == chapter_id).first():
        raise HTTPException(status_code=404, detail="Không tìm thấy chương.")

    results = submission.results
    correct_count = sum(1 for r in results if r.correct)
    db.add(PracticeAttempt(user_id=user.id, chapter_id=chapter_id, correct_count=correct_count, total=len(results)))

    # Gom theo kỹ năng: sai ít nhất một câu -> cần ôn; đúng hết -> đã nắm.
    skill_ok: Dict[str, bool] = {}
    for r in results:
        skill = r.skill.strip()
        if skill:
            skill_ok[skill] = skill_ok.get(skill, True) and r.correct

    open_logs = {
        m.error_description: m
        for m in db.query(MistakeLog).filter(
            MistakeLog.user_id == user.id,
            MistakeLog.chapter_id == chapter_id,
            MistakeLog.resolved.is_(False),
        )
    }
    logged, resolved = [], []
    for skill, ok in skill_ok.items():
        if not ok and skill not in open_logs:
            db.add(MistakeLog(user_id=user.id, chapter_id=chapter_id, error_description=skill, resolved=False))
            logged.append(skill)
        elif ok and skill in open_logs:
            open_logs[skill].resolved = True
            resolved.append(skill)
    db.commit()

    return {
        "saved": True,
        "correct": correct_count,
        "total": len(results),
        "logged_mistakes": logged,
        "resolved_mistakes": resolved,
    }
