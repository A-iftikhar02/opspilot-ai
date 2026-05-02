from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.schemas.automation_log import AutomationLogRead
from app.schemas.responses import APIResponse
from app.services.automation_log_service import AutomationLogService
from app.utils.logger import logger

router = APIRouter(prefix="/automation-logs", tags=["automation-logs"])

@router.get("/", response_model=APIResponse[List[AutomationLogRead]])
def read_automation_logs(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    """
    List automation logs with optional filtering.
    """
    logger.info(f"Fetching automation logs (status: {status}, priority: {priority})")
    logs = AutomationLogService.get_logs(db, skip, limit, status, priority)
    return APIResponse(
        status="success",
        data=logs
    )
