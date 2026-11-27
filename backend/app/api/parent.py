import base64
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.chat import ALLOWED_IMAGE_TYPES
from app.core.access import rate_limit
from app.core.config import settings
from app.db.crud import DEFAULT_USER_ID, ensure_chapters, get_or_create_default_user
from app.db.models import (
    AssignedHomework,
    Chapter,
    ChatSession,
    Message,
    MistakeLog,
    PracticeAttempt,
    RoleEnum,
)
from app.db.session import get_db
from app.services.session_service import close_abandoned_sessions

router = APIRouter(prefix="/api/parent", tags=["parent"])


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _session_duration_minutes(s: ChatSession) -> int:
    end = _as_utc(s.end_time) if s.end_time else datetime.now(timezone.utc)
    start = _as_utc(s.start_time)
    return max(1, round((end - start).total_seconds() / 60))


class ParentSummary(BaseModel):
    total_sessions: int
    total_minutes: int
    total_practice_attempts: int
    practice_correct: int
    practice_total: int
    unresolved_mistakes_count: int
    resolved_mistakes_count: int
    pending_homework_count: int


class ParentSessionItem(BaseModel):
    id: int
    topic: str
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_minutes: int
    student_turns: int
    messages_count: int
    ended: bool


class ParentPracticeItem(BaseModel):
    id: int
    chapter_id: int
    chapter_name: str
    correct_count: int
    total: int
    created_at: datetime


class ParentMistakeItem(BaseModel):
    id: int
    chapter_id: int
    chapter_name: str
    error_description: str
    resolved: bool


class HomeworkItem(BaseModel):
    id: int
    title: str
    instruction: str
    image_data_url: Optional[str] = None
    completed: bool
    created_at: datetime
    completed_at: Optional[datetime] = None


class ParentOverviewResponse(BaseModel):
    user_id: int
    student_name: str
    grade: int
    telegram_configured: bool
    summary: ParentSummary
    sessions: List[ParentSessionItem]
    practice_attempts: List[ParentPracticeItem]
    mistakes: List[ParentMistakeItem]
    homeworks: List[HomeworkItem]


class SessionMessageItem(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime


class ParentSessionDetailResponse(BaseModel):
    id: int
    topic: str
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_minutes: int
    ended: bool
    messages: List[SessionMessageItem]


def _serialize_homework(hw: AssignedHomework) -> HomeworkItem:
    data_url = None
    if hw.image_base64 and hw.image_mime:
        data_url = f"data:{hw.image_mime};base64,{hw.image_base64}"
    return HomeworkItem(
        id=hw.id,
        title=hw.title,
        instruction=hw.instruction or "",
        image_data_url=data_url,
        completed=hw.completed,
        created_at=hw.created_at,
        completed_at=hw.completed_at,
    )


@router.get("/overview", response_model=ParentOverviewResponse, dependencies=[Depends(rate_limit("parent_overview", 120))])
def get_parent_overview(
    background_tasks: BackgroundTasks,
    user_id: int = DEFAULT_USER_ID,
    db: Session = Depends(get_db),
):
    user = get_or_create_default_user(db, user_id)
    ensure_chapters(db)
    background_tasks.add_task(close_abandoned_sessions, db.get_bind(), user.id)

    chapters = db.query(Chapter).all()
    chapter_map = {c.id: c.chapter_name for c in chapters}

    all_sessions = (
        db.query(ChatSession)
        .filter(ChatSession.user_id == user.id)
        .order_by(ChatSession.start_time.desc(), ChatSession.id.desc())
        .all()
    )
    session_items: List[ParentSessionItem] = []
    total_minutes = 0
    for s in all_sessions:
        dur = _session_duration_minutes(s)
        total_minutes += dur
        if len(session_items) < 30:
            msgs = db.query(Message).filter(Message.session_id == s.id).all()
            student_turns = sum(1 for m in msgs if m.role == RoleEnum.user)
            session_items.append(
                ParentSessionItem(
                    id=s.id,
                    topic=s.topic or "Toán 7",
                    start_time=s.start_time,
                    end_time=s.end_time,
                    duration_minutes=dur,
                    student_turns=student_turns,
                    messages_count=len(msgs),
                    ended=s.end_time is not None,
                )
            )

    all_attempts = (
        db.query(PracticeAttempt)
        .filter(PracticeAttempt.user_id == user.id)
        .order_by(PracticeAttempt.created_at.desc(), PracticeAttempt.id.desc())
        .all()
    )
    practice_correct = sum(a.correct_count for a in all_attempts)
    practice_total = sum(a.total for a in all_attempts)
    attempt_items = [
        ParentPracticeItem(
            id=a.id,
            chapter_id=a.chapter_id,
            chapter_name=chapter_map.get(a.chapter_id, f"Chương {a.chapter_id}"),
            correct_count=a.correct_count,
            total=a.total,
            created_at=a.created_at,
        )
        for a in all_attempts[:30]
    ]

    all_mistakes = (
        db.query(MistakeLog)
        .filter(MistakeLog.user_id == user.id)
        .order_by(MistakeLog.resolved.asc(), MistakeLog.id.desc())
        .all()
    )
    unresolved_count = sum(1 for m in all_mistakes if not m.resolved)
    resolved_count = sum(1 for m in all_mistakes if m.resolved)
    mistake_items = [
        ParentMistakeItem(
            id=m.id,
            chapter_id=m.chapter_id,
            chapter_name=chapter_map.get(m.chapter_id, f"Chương {m.chapter_id}"),
            error_description=m.error_description,
            resolved=m.resolved,
        )
        for m in all_mistakes
    ]

    all_homeworks = (
        db.query(AssignedHomework)
        .filter(AssignedHomework.user_id == user.id)
        .order_by(AssignedHomework.completed.asc(), AssignedHomework.created_at.desc(), AssignedHomework.id.desc())
        .limit(20)
        .all()
    )
    pending_hw_count = (
        db.query(AssignedHomework)
        .filter(AssignedHomework.user_id == user.id, AssignedHomework.completed.is_(False))
        .count()
    )

    return ParentOverviewResponse(
        user_id=user.id,
        student_name=user.student_name,
        grade=user.grade,
        telegram_configured=bool(settings.TELEGRAM_TOKEN and user.parent_telegram_id),
        summary=ParentSummary(
            total_sessions=len(all_sessions),
            total_minutes=total_minutes,
            total_practice_attempts=len(all_attempts),
            practice_correct=practice_correct,
            practice_total=practice_total,
            unresolved_mistakes_count=unresolved_count,
            resolved_mistakes_count=resolved_count,
            pending_homework_count=pending_hw_count,
        ),
        sessions=session_items,
        practice_attempts=attempt_items,
        mistakes=mistake_items,
        homeworks=[_serialize_homework(hw) for hw in all_homeworks],
    )


@router.get("/sessions/{session_id}", response_model=ParentSessionDetailResponse, dependencies=[Depends(rate_limit("parent_session_detail", 120))])
def get_session_detail(session_id: int, db: Session = Depends(get_db)):
    chat_session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not chat_session:
        raise HTTPException(status_code=404, detail="Không tìm thấy buổi học.")
    msgs = (
        db.query(Message)
        .filter(Message.session_id == session_id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )
    return ParentSessionDetailResponse(
        id=chat_session.id,
        topic=chat_session.topic or "Toán 7",
        start_time=chat_session.start_time,
        end_time=chat_session.end_time,
        duration_minutes=_session_duration_minutes(chat_session),
        ended=chat_session.end_time is not None,
        messages=[
            SessionMessageItem(
                id=m.id,
                role=m.role.value if hasattr(m.role, "value") else str(m.role),
                content=m.content,
                created_at=m.created_at,
            )
            for m in msgs
        ],
    )


@router.post("/mistakes/{mistake_id}/toggle", dependencies=[Depends(rate_limit("parent_mistake_toggle", 60))])
def toggle_mistake_resolved(mistake_id: int, db: Session = Depends(get_db)):
    mistake = db.query(MistakeLog).filter(MistakeLog.id == mistake_id).first()
    if not mistake:
        raise HTTPException(status_code=404, detail="Không tìm thấy mục lỗi sai.")
    mistake.resolved = not mistake.resolved
    db.commit()
    db.refresh(mistake)
    return {"id": mistake.id, "resolved": mistake.resolved}


@router.get("/homework", response_model=List[HomeworkItem], dependencies=[Depends(rate_limit("homework_list", 200))])
def list_homework(
    include_completed: bool = False,
    user_id: int = DEFAULT_USER_ID,
    db: Session = Depends(get_db),
):
    user = get_or_create_default_user(db, user_id)
    query = db.query(AssignedHomework).filter(AssignedHomework.user_id == user.id)
    if not include_completed:
        query = query.filter(AssignedHomework.completed.is_(False))
    rows = query.order_by(AssignedHomework.completed.asc(), AssignedHomework.created_at.desc(), AssignedHomework.id.desc()).limit(20).all()
    return [_serialize_homework(hw) for hw in rows]


@router.post("/homework", response_model=HomeworkItem, dependencies=[Depends(rate_limit("homework_create", 30))])
async def create_homework(
    title: str = Form(""),
    instruction: str = Form(""),
    image: Optional[UploadFile] = File(None),
    user_id: int = Form(DEFAULT_USER_ID),
    db: Session = Depends(get_db),
):
    user = get_or_create_default_user(db, user_id)
    clean_title = title.strip()
    clean_instruction = instruction.strip()

    image_mime = None
    image_b64 = None
    if image is not None and image.filename:
        if image.content_type not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(status_code=415, detail="Chỉ hỗ trợ ảnh JPG, PNG, WEBP, HEIC.")
        max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
        data = await image.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise HTTPException(status_code=413, detail=f"Ảnh quá lớn, tối đa {settings.MAX_UPLOAD_MB} MB.")
        image_mime = image.content_type
        image_b64 = base64.b64encode(data).decode("ascii")

    if not clean_instruction and not image_b64:
        raise HTTPException(status_code=422, detail="Vui lòng nhập nội dung đề bài hoặc đính kèm ảnh bài tập.")

    if not clean_title:
        clean_title = (clean_instruction[:60] + ("..." if len(clean_instruction) > 60 else "")) if clean_instruction else "Bài tập bằng ảnh"

    hw = AssignedHomework(
        user_id=user.id,
        title=clean_title,
        instruction=clean_instruction,
        image_mime=image_mime,
        image_base64=image_b64,
        completed=False,
    )
    db.add(hw)
    db.commit()
    db.refresh(hw)
    return _serialize_homework(hw)


@router.post("/homework/{homework_id}/complete", response_model=HomeworkItem, dependencies=[Depends(rate_limit("homework_complete", 60))])
def toggle_homework_complete(homework_id: int, db: Session = Depends(get_db)):
    hw = db.query(AssignedHomework).filter(AssignedHomework.id == homework_id).first()
    if not hw:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập đã giao.")
    hw.completed = not hw.completed
    hw.completed_at = datetime.now(timezone.utc) if hw.completed else None
    db.commit()
    db.refresh(hw)
    return _serialize_homework(hw)


@router.delete("/homework/{homework_id}", dependencies=[Depends(rate_limit("homework_delete", 60))])
def delete_homework(homework_id: int, db: Session = Depends(get_db)):
    hw = db.query(AssignedHomework).filter(AssignedHomework.id == homework_id).first()
    if not hw:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập đã giao.")
    db.delete(hw)
    db.commit()
    return {"deleted": True, "id": homework_id}
