from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.core.access import rate_limit
from app.core.config import settings
from app.core.prompts import CO_MAY_MENU_OPTIONS, MODE_LABELS, MODE_WELCOME_MESSAGES
from app.core.security import make_session_token, require_session_token
from app.db.crud import get_or_create_default_user
from app.db.models import ChatSession, Message, RoleEnum
from app.db.session import get_db
from app.schemas.chat_schema import ChatStartRequest, ChatStartResponse, ChatSendResponse, MessageResponse
from app.services.gemini_service import gemini_service
from app.services.session_service import close_abandoned_sessions

router = APIRouter(prefix="/api/chat", tags=["chat"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}


@router.post("/start", response_model=ChatStartResponse, dependencies=[Depends(rate_limit("chat_start", 30))])
def start_chat_session(
    background_tasks: BackgroundTasks,
    payload: Optional[ChatStartRequest] = None,
    db: Session = Depends(get_db),
):
    req = payload or ChatStartRequest()
    if req.mode not in MODE_LABELS:
        raise HTTPException(status_code=422, detail="Chế độ học không hợp lệ.")
    user = get_or_create_default_user(db, req.user_id)
    # Buổi cũ con bỏ dở (đóng app không bấm "Kết thúc") được tự kết thúc và phân tích, chạy nền.
    background_tasks.add_task(close_abandoned_sessions, db.get_bind(), user.id)

    # topic lưu tên chế độ học, dùng để báo Gemini biết con đang ở chế độ nào và ghi vào báo cáo.
    new_session = ChatSession(user_id=user.id, topic=MODE_LABELS[req.mode])
    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    welcome = MODE_WELCOME_MESSAGES[req.mode]
    db.add(Message(session_id=new_session.id, role=RoleEnum.model, content=welcome))
    db.commit()

    return ChatStartResponse(
        session_id=new_session.id,
        session_token=make_session_token(new_session.id),
        user_id=user.id,
        mode=req.mode,
        topic=new_session.topic,
        welcome_message=welcome,
        menu_options=CO_MAY_MENU_OPTIONS,
    )


async def _read_image(image: UploadFile) -> bytes:
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Con chỉ gửi được ảnh (JPG, PNG, WEBP, HEIC) thôi nhé.")
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    data = await image.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail=f"Ảnh quá lớn, tối đa {settings.MAX_UPLOAD_MB} MB.")
    return data


@router.post("/send", response_model=ChatSendResponse, dependencies=[Depends(rate_limit("chat_send", 120))])
async def send_chat_message(
    session_id: int = Form(...),
    session_token: str = Form(""),
    text: str = Form(""),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    require_session_token(session_id, session_token)
    chat_session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not chat_session:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên học (chat_session).")
    if chat_session.end_time is not None:
        raise HTTPException(status_code=409, detail="Buổi học này đã kết thúc.")

    image_bytes = None
    image_mime_type = "image/jpeg"
    if image is not None and image.filename:
        image_bytes = await _read_image(image)
        image_mime_type = image.content_type
    if not text.strip() and not image_bytes:
        raise HTTPException(status_code=422, detail="Tin nhắn trống.")

    existing_messages = (
        db.query(Message)
        .filter(Message.session_id == session_id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )

    ai_result = gemini_service.generate_socratic_response(
        history_messages=existing_messages,
        user_text=text,
        image_bytes=image_bytes,
        image_mime_type=image_mime_type,
        mode_label=chat_session.topic or "",
    )

    user_msg = Message(
        session_id=session_id,
        role=RoleEnum.user,
        content=text.strip() or "[Đã gửi ảnh giấy nháp]",
    )
    db.add(user_msg)

    # Chỉ lưu câu trả lời thật của AI; lời báo "đang trục trặc" không đưa vào lịch sử buổi học.
    model_msg = None
    if ai_result["ok"]:
        model_msg = Message(session_id=session_id, role=RoleEnum.model, content=ai_result["reply"])
        db.add(model_msg)
    db.commit()
    db.refresh(user_msg)
    if model_msg is not None:
        db.refresh(model_msg)

    return ChatSendResponse(
        session_id=session_id,
        user_message=MessageResponse.model_validate(user_msg),
        model_message=MessageResponse.model_validate(model_msg) if model_msg is not None else None,
        reply=ai_result["reply"],
        ai_ok=ai_result["ok"],
    )
