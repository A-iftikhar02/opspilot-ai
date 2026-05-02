from sqlalchemy.orm import Session
from typing import List, Optional
from app.models.automation_log import AutomationLog
from app.schemas.automation_log import AutomationLogCreate
from app.models.ticket import TicketPriority

class AutomationLogService:
    @staticmethod
    def create_log(db: Session, log_in: AutomationLogCreate) -> AutomationLog:
        """
        Persists an automation escalation attempt in the database.
        """
        db_log = AutomationLog(**log_in.model_dump())
        db.add(db_log)
        db.commit()
        db.refresh(db_log)
        return db_log

    @staticmethod
    def get_logs(
        db: Session, 
        skip: int = 0, 
        limit: int = 100,
        status: Optional[str] = None,
        priority: Optional[str] = None
    ) -> List[AutomationLog]:
        """
        Retrieves automation attempts from the database with optional filtering.
        Ordered by newest first.
        """
        query = db.query(AutomationLog)
        
        if status:
            query = query.filter(AutomationLog.status == status)
        if priority:
            query = query.filter(AutomationLog.priority == priority)
            
        return query.order_by(AutomationLog.created_at.desc()).offset(skip).limit(limit).all()
