from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class AutomationLogBase(BaseModel):
    event_type: str
    issue: str
    user_email: Optional[str] = None
    priority: str
    target: str
    status: str
    response_code: Optional[int] = None
    error_message: Optional[str] = None

class AutomationLogCreate(AutomationLogBase):
    pass

class AutomationLogRead(AutomationLogBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
