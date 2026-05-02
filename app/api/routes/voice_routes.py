import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.services.ticket_service import TicketService
from app.schemas.voice import VoiceRequest, VoiceResponse
from app.schemas.ticket import TicketCreate
from app.utils.logger import logger

router = APIRouter()

def classify_intent(message: str) -> str:
    """
    Intelligently classifies user intent using local pattern matching.
    Supports: dashboard_issue, password_reset, password_reset_failed, greeting, unknown.
    """
    msg = message.lower().strip()
    
    if not msg:
        return "unknown"

    # Analyze flags for debug log
    has_password = any(word in msg for word in ["password", "reset", "forgot", "sign in", "login"])
    has_failure = any(word in msg for word in ["not working", "broken", "failed", "error", "can't", "cannot", "won't", "issue", "problem"])
    has_dashboard = any(word in msg for word in ["dashboard", "blank", "loading", "access"])

    # Classification logic
    intent = "unknown"
    if any(word in msg for word in ["hi", "hello", "hey", "morning", "evening", "greetings"]):
        intent = "greeting"
    elif has_password:
        if has_failure:
            intent = "password_reset_failed"
        elif has_dashboard:
            intent = "dashboard_issue"
        else:
            intent = "password_reset"
    elif has_dashboard or has_failure:
        intent = "dashboard_issue"

    # Exact log requested by user
    logger.info(f"VOICE_INTENT_DEBUG: message='{message}' normalized='{msg}' has_password={has_password} has_failure={has_failure} has_dashboard={has_dashboard} intent='{intent}'")
    
    return intent

@router.post("/handle", response_model=VoiceResponse)
async def handle_voice_query(request: VoiceRequest, db: Session = Depends(get_db)):
    """
    Voice-optimized entry point for OpsPilot AI.
    Uses local intent detection for fast, predictable, and conversational responses.
    """
    try:
        # Normalize and Log
        message = request.message or ""
        intent = classify_intent(message)
        
        answer = ""
        action = intent
        created_ticket = None

        # Logic based on detected intent
        if intent == "greeting":
            answer = "Hello there! I'm OpsPilot, your operational assistant. How can I help you today?"
            
        elif intent == "password_reset":
            answer = "To reset your password, just click the 'Forgot Password' link on the login screen. You'll get an email with a reset link right away."
            
        elif intent in ["password_reset_failed", "dashboard_issue"]:
            # Create a support ticket automatically for technical failures
            ticket_in = TicketCreate(
                user_query=message,
                user_email=request.user_email or "voice-user@opspilot.ai"
            )
            db_ticket = await TicketService.create_ticket(db, ticket_in)
            
            created_ticket = {
                "id": db_ticket.id,
                "status": db_ticket.status.value,
                "priority": db_ticket.priority.value,
                "user_query": db_ticket.user_query
            }

            if intent == "password_reset_failed":
                answer = "I'm sorry your password reset isn't working. I've created a support ticket for you, and our technical team will investigate why the reset email isn't arriving."
            else:
                answer = "I'm sorry you're having trouble with the dashboard. I've just created a support ticket for you, and our team will look into it. In the meantime, try refreshing your page."
            
            action = "ticket"
            
        else: # unknown
            answer = "I'm not quite sure I understood that. Could you please tell me more about what's happening so I can help?"
            action = "clarify"

        return VoiceResponse(
            answer=answer,
            session_id=request.session_id or "voice-session",
            action=action,
            ticket=created_ticket
        )

    except Exception as e:
        logger.error(f"Error in voice handler: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal voice processing error")
