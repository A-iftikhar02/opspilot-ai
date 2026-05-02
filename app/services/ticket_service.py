from sqlalchemy.orm import Session
from typing import List, Optional
from app.models.ticket import Ticket, TicketStatus, TicketPriority
from app.schemas.ticket import TicketCreate, TicketUpdate
from app.core.exceptions import NotFoundException
import asyncio
from app.utils.n8n_client import send_issue_to_n8n

class TicketService:
    @staticmethod
    def _infer_priority(query: str) -> TicketPriority:
        """
        Refined rule-based priority inference.
        - HIGH: Severe outages or critical production-level blocking issues.
        - MEDIUM: Reported failures, unresolved steps, or technical issues.
        - LOW: Pure questions, knowledge inquiries, or informational requests.
        """
        # Normalize quotes to handle "didn't" vs "didn’t"
        query_lower = query.lower().replace("’", "'")
        
        # 1. High priority: Production-grade outages and mission-critical incidents
        high_keywords = [
            "production", "outage", "down", "emergency", "critical", "urgent"
        ]
        
        # 2. Medium priority: Unresolved steps, technical failures, and hybrid issues
        # These indicators suggest a process failed to help the user.
        medium_keywords = [
            "didn't work", "did not work", "failed", "still not working",
            "cannot access", "can't access", "not loading", "unresolved",
            "error", "issue", "broken", "bug"
        ]
        
        # 3. Low priority: Informational questions, how-to, and policy checks
        low_keywords = [
            "help", "how do i", "how to", "clarification", "onboarding", 
            "policy", "understanding", "reset", "minor", "informational", 
            "follow-up", "non-blocking"
        ]
        
        # Check HIGH first (Outages/Critical)
        if any(kw in query_lower for kw in high_keywords):
            return TicketPriority.HIGH
            
        # Check MEDIUM (Failures/Hybrid cases)
        if any(kw in query_lower for kw in medium_keywords):
            return TicketPriority.MEDIUM
            
        # Check LOW (Pure Questions)
        if any(kw in query_lower for kw in low_keywords):
            return TicketPriority.LOW
            
        return TicketPriority.MEDIUM

    @staticmethod
    async def create_ticket(db: Session, ticket_in: TicketCreate) -> Ticket:
        # Automatically infer priority from the user query
        inferred_priority = TicketService._infer_priority(ticket_in.user_query)
        
        db_ticket = Ticket(
            user_query=ticket_in.user_query,
            user_email=ticket_in.user_email,
            status=TicketStatus.OPEN,
            priority=inferred_priority
        )
        db.add(db_ticket)
        db.commit()
        db.refresh(db_ticket)
        
        # Escalation logic: Trigger n8n webhook asynchronously (non-blocking)
        # Uses the real inferred priority for the payload
        asyncio.create_task(send_issue_to_n8n(
            issue=db_ticket.user_query,
            user=db_ticket.user_email or "anonymous",
            priority=db_ticket.priority.value
        ))
        
        return db_ticket

    @staticmethod
    def get_tickets(
        db: Session, 
        skip: int = 0, 
        limit: int = 100,
        status: Optional[str] = None,
        priority: Optional[str] = None
    ) -> List[Ticket]:
        query = db.query(Ticket)
        
        if status:
            query = query.filter(Ticket.status == status)
        if priority:
            query = query.filter(Ticket.priority == priority)
            
        return query.order_by(Ticket.created_at.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_ticket_by_id(db: Session, ticket_id: int) -> Ticket:
        db_ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
        if not db_ticket:
            raise NotFoundException(f"Ticket with ID {ticket_id} not found")
        return db_ticket

    @staticmethod
    def update_ticket(db: Session, ticket_id: int, ticket_in: TicketUpdate) -> Ticket:
        db_ticket = TicketService.get_ticket_by_id(db, ticket_id)
        
        update_data = ticket_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_ticket, field, value)
            
        db.commit()
        db.refresh(db_ticket)
        return db_ticket
