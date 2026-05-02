from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.ticket import Ticket, TicketStatus, TicketPriority
from app.models.automation_log import AutomationLog
from app.schemas.dashboard import DashboardSummary

class DashboardService:
    @staticmethod
    def get_summary(db: Session) -> DashboardSummary:
        """
        Calculates high-level metrics for the operational dashboard.
        Ensures accurate, non-duplicated counts using specific model queries.
        """
        # Ticket metrics (Volume and status)
        total_tickets = db.query(Ticket).count()
        open_tickets = db.query(Ticket).filter(Ticket.status == TicketStatus.OPEN).count()
        
        # Automation/Alert metrics (System performance)
        # High Priority Alerts are counts of high priority escalation attempts
        high_priority_alerts = db.query(AutomationLog).filter(AutomationLog.priority == "HIGH").count()
        
        # Automation Failures are specifically failed attempts
        automation_failures = db.query(AutomationLog).filter(AutomationLog.status == "FAILED").count()
        
        # Calculate health status based on alerts and failures
        health_status = "Healthy"
        if high_priority_alerts > 5 or automation_failures > 10:
            health_status = "Critical"
        elif high_priority_alerts > 0 or automation_failures > 0:
            health_status = "Warning"

        return DashboardSummary(
            total_tickets=total_tickets,
            open_tickets=open_tickets,
            high_priority_alerts=high_priority_alerts,
            automation_failures=automation_failures,
            health_status=health_status,
            last_updated=datetime.now(timezone.utc)
        )
