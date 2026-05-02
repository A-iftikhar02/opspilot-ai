from pydantic import BaseModel, Field
from typing import Optional

class VoiceRequest(BaseModel):
    message: str = Field(..., example="I can't log in to the dashboard.")
    session_id: Optional[str] = Field(None, example="voice-session-123")
    user_email: Optional[str] = Field(None, example="user@example.com")

class VoiceTicket(BaseModel):
    id: int
    status: str
    priority: str
    user_query: str

class VoiceResponse(BaseModel):
    answer: str = Field(..., example="I've created a support ticket for your login issue.")
    session_id: str = Field(..., example="voice-session-123")
    action: str = Field(..., example="ticket")
    ticket: Optional[VoiceTicket] = Field(None, example={
        "id": 123,
        "status": "OPEN",
        "priority": "HIGH",
        "user_query": "My dashboard is not working"
    })
