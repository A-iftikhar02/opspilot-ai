from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.api import deps
from app.db.session import get_db
from app.schemas.ticket import TicketCreate, TicketRead, TicketUpdate
from app.schemas.responses import APIResponse
from app.services.ticket_service import TicketService
from app.utils.logger import logger

router = APIRouter(prefix="/tickets", tags=["tickets"])

@router.post("/", response_model=APIResponse[TicketRead], status_code=status.HTTP_201_CREATED)
async def create_ticket(ticket_in: TicketCreate, db: Session = Depends(get_db)):
    """Create a new ticket."""
    logger.info(f"Creating ticket with query: {ticket_in.user_query}")
    ticket = await TicketService.create_ticket(db, ticket_in)
    return APIResponse(
        status="success",
        message="Ticket created successfully",
        data=ticket
    )

@router.get("/", response_model=APIResponse[List[TicketRead]])
def read_tickets(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_admin_user)
):
    """List all tickets with optional filtering."""
    logger.info(f"Fetching tickets (status: {status}, priority: {priority})")
    tickets = TicketService.get_tickets(db, skip, limit, status, priority)
    return APIResponse(
        status="success",
        data=tickets
    )

@router.get("/{ticket_id}", response_model=APIResponse[TicketRead])
def read_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a single ticket by ID."""
    ticket = TicketService.get_ticket_by_id(db, ticket_id)
    return APIResponse(
        status="success",
        data=ticket
    )

@router.patch("/{ticket_id}", response_model=APIResponse[TicketRead])
def update_ticket(
    ticket_id: int, 
    ticket_in: TicketUpdate, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_admin_user)
):
    """Update ticket fields."""
    logger.info(f"Updating ticket {ticket_id}")
    ticket = TicketService.update_ticket(db, ticket_id, ticket_in)
    return APIResponse(
        status="success",
        message="Ticket updated successfully",
        data=ticket
    )
