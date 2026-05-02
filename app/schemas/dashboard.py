from pydantic import BaseModel
from datetime import datetime
from typing import Literal

class DashboardSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    high_priority_alerts: int
    automation_failures: int
    health_status: Literal["Healthy", "Warning", "Critical"]
    last_updated: datetime
