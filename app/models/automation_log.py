from sqlalchemy import Column, Integer, String, Text, DateTime, func
from app.db.base import Base

class AutomationLog(Base):
    __tablename__ = "automation_logs"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String, nullable=False, index=True)  # e.g. "ticket_escalation"
    issue = Column(Text, nullable=False)
    user_email = Column(String, nullable=True, index=True)
    priority = Column(String, nullable=False)
    target = Column(String, nullable=False)  # e.g. "n8n_slack"
    status = Column(String, nullable=False, index=True)  # e.g. "SUCCESS" or "FAILED"
    response_code = Column(Integer, nullable=True)
    error_message = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<AutomationLog(id={self.id}, event_type={self.event_type}, status={self.status})>"
