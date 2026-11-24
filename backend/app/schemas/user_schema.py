from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class ChapterProgressItem(BaseModel):
    id: int
    chapter_name: str
    semester: int
    progress_percent: int
    sessions_count: int = 0
    sessions_target: int = 5
    completed: bool


class MistakeLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    chapter_id: int
    chapter_name: Optional[str] = None
    error_description: str
    resolved: bool


class DashboardResponse(BaseModel):
    user_id: int
    student_name: str
    grade: int
    chapters_progress: List[ChapterProgressItem]
    unresolved_mistakes: List[MistakeLogItem]


class ReportTriggerRequest(BaseModel):
    # Nội dung báo cáo do server tự tính từ phiên học; client chỉ gửi phiên nào và token của phiên đó.
    session_id: int
    session_token: str


class ReportTriggerResponse(BaseModel):
    status: str
    user_id: int
    report_text: str
    telegram_sent: bool
    mistakes_count: int
