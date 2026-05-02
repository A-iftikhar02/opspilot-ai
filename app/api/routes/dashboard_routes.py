from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardSummary
from app.schemas.responses import APIResponse
from app.services.dashboard_service import DashboardService
from app.utils.logger import logger

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/summary", response_model=APIResponse[DashboardSummary])
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    """
    Get high-level summary metrics for the dashboard.
    """
    logger.info("Generating dashboard summary")
    summary = DashboardService.get_summary(db)
    return APIResponse(
        status="success",
        data=summary
    )
