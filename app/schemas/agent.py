from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, Literal
from app.schemas.retrieval import QAResponse
from app.schemas.ticket import TicketRead

class AgentRequest(BaseModel):
    query: str = Field(..., example="I can't log in to the dashboard, it shows an error.")
    session_id: Optional[str] = Field(None, example="user-session-123")
    user_email: Optional[str] = Field(None, example="user@example.com")

class AgentResponse(BaseModel):
    intent: Literal["question", "issue", "unknown", "hybrid"]
    action: Literal["qa", "ticket", "clarify", "qa_and_ticket"]
    message: str
    session_id: str
    data: Optional[Dict[str, Any]] = None
