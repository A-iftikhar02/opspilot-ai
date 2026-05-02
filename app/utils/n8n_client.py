import httpx
from app.utils.logger import logger
from app.core.config import settings
from app.db.session import SessionLocal
from app.services.automation_log_service import AutomationLogService
from app.schemas.automation_log import AutomationLogCreate

async def send_issue_to_n8n(issue: str, user: str, priority: str):
    """
    Sends structured issue data to n8n webhook for escalation.
    Persists the attempt in AutomationLog.
    """
    if not settings.N8N_TICKET_WEBHOOK_URL:
        logger.warning("n8n webhook URL not configured. Skipping escalation.")
        return

    payload = {
        "issue": issue,
        "user": user,
        "priority": priority
    }

    status = "SUCCESS"
    response_code = None
    error_message = None

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                settings.N8N_TICKET_WEBHOOK_URL,
                json=payload,
                timeout=10.0
            )
            response_code = response.status_code
            response.raise_for_status()
            logger.info(f"Sent issue to n8n successfully: {issue[:50]}...")
    except Exception as e:
        status = "FAILED"
        error_message = str(e)
        if isinstance(e, httpx.HTTPStatusError):
            response_code = e.response.status_code
        logger.error(f"Failed to send issue to n8n: {str(e)}")
    
    # Audit trail persistence
    try:
        with SessionLocal() as db:
            AutomationLogService.create_log(
                db, 
                AutomationLogCreate(
                    event_type="ticket_escalation",
                    issue=issue,
                    user_email=user if "@" in user else None,
                    priority=priority,
                    target="n8n_slack",
                    status=status,
                    response_code=response_code,
                    error_message=error_message
                )
            )
    except Exception as db_e:
        logger.error(f"Failed to persist automation log: {db_e}")
