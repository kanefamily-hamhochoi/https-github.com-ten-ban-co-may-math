from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class MenuOption(BaseModel):
    id: int
    label: str
    mode: str


class ChatStartRequest(BaseModel):
    user_id: int = 1
    mode: str = "ask_homework"


class ChatStartResponse(BaseModel):
    session_id: int
    session_token: str
    user_id: int
    mode: str
    topic: Optional[str]
    welcome_message: str
    menu_options: List[MenuOption]


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    role: str
    content: str
    image_url: Optional[str] = None
    created_at: datetime


class ChatSendResponse(BaseModel):
    session_id: int
    user_message: MessageResponse
    model_message: Optional[MessageResponse] = None
    reply: str
    ai_ok: bool
