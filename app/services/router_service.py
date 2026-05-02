import uuid
import re
from sqlalchemy.orm import Session
from app.services.intent_service import IntentService
from app.services.qa_service import QAService
from app.services.ticket_service import TicketService
from app.services.memory_service import MemoryService
from app.schemas.agent import AgentRequest, AgentResponse
from app.schemas.retrieval import QARequest
from app.schemas.ticket import TicketCreate
from app.utils.logger import logger
from app.core.config import settings

class RouterService:
    """Service for routing user queries to the appropriate agent action with context awareness."""

    @staticmethod
    async def handle_query(db: Session, request: AgentRequest) -> AgentResponse:
        """ Detects intent and routes to either QAService, TicketService, or both. """
        
        # 1. Manage Session Identity
        session_id = request.session_id or str(uuid.uuid4())
        if not request.session_id:
            logger.info(f"Generated new session_id: {session_id}")

        # 2. Load Conversation Context
        context = MemoryService.get_context(db, session_id)

        # 3. Detect Intent (Context-Aware)
        intent = IntentService.classify(request.query, context)
        logger.info(f"Detected intent: {intent} for query: {request.query} (Session: {session_id})")

        # STRICT ROUTING OVERRIDE: Broad system issues should be ISSUE (Ticket) only.
        broad_issue_patterns = [r"cannot\s+(?:access|login)", r"can't\s+(?:access|login)", r"system\s+not\s+working"]
        is_broad_issue = any(re.search(p, request.query.lower()) for p in broad_issue_patterns)
        
        if is_broad_issue:
            logger.info("Broad system issue detected: forcing ISSUE routing")
            intent = "issue"

        response_obj = None

        # 4. Route accordingly
        if intent == "hybrid":
            logger.info("Agent action selected: qa_and_ticket")
            qa_request = QARequest(query=request.query, context=context, top_k=3)
            qa_response = QAService.ask(db, qa_request)
            
            ticket_in = TicketCreate(
                user_query=request.query,
                user_email=request.user_email or "unknown@example.com"
            )
            ticket = await TicketService.create_ticket(db, ticket_in)
            
            # HYBRID STRUCTURE: Direct acknowledgment and next steps
            combined_message = (
                f"The previous step did not work.\n\n"
                f"Try:\n• {qa_response.answer}\n\n"
                f"Since this issue is unresolved, I've created a support ticket."
            )
            
            response_obj = AgentResponse(
                intent="hybrid",
                action="qa_and_ticket",
                message=combined_message,
                session_id=session_id,
                data={
                    "qa_result": qa_response.model_dump(),
                    "ticket_result": {
                        "ticket_id": ticket.id,
                        "status": ticket.status,
                        "priority": ticket.priority
                    }
                }
            )

        elif intent == "issue":
            logger.info("Evaluating issue for hybrid vs ticket-only...")
            
            if is_broad_issue:
                has_strong_guidance = False
                qa_response = None
            else:
                qa_request = QARequest(query=request.query, context=context, top_k=3)
                qa_response = QAService.ask(db, qa_request)
                has_strong_guidance = any(
                    chunk.score >= settings.RAG_SIMILARITY_THRESHOLD 
                    for chunk in qa_response.supporting_chunks
                )

            if has_strong_guidance:
                logger.info("Strong guidance found for issue: upgrading to qa_and_ticket")
                ticket_in = TicketCreate(
                    user_query=request.query,
                    user_email=request.user_email or "unknown@example.com"
                )
                ticket = await TicketService.create_ticket(db, ticket_in)
                
                # HYBRID-ISSUE STRUCTURE: Best step + ticket
                combined_message = (
                    f"You're experiencing an issue with your request.\n\n"
                    f"Try:\n• {qa_response.answer}\n\n"
                    f"Since this issue is unresolved, I've created a support ticket."
                )
                
                response_obj = AgentResponse(
                    intent="issue",
                    action="qa_and_ticket",
                    message=combined_message,
                    session_id=session_id,
                    data={
                        "qa_result": qa_response.model_dump(),
                        "ticket_result": {
                            "ticket_id": ticket.id,
                            "status": ticket.status,
                            "priority": ticket.priority
                        }
                    }
                )
            else:
                logger.info("Routing as ISSUE only (no guidance or broad issue)")
                ticket_in = TicketCreate(
                    user_query=request.query,
                    user_email=request.user_email or "unknown@example.com"
                )
                ticket = await TicketService.create_ticket(db, ticket_in)
                
                # ISSUE STRUCTURE: Simple checks + ticket
                response_obj = AgentResponse(
                    intent="issue",
                    action="ticket",
                    message=(
                        "You're experiencing a technical issue.\n\n"
                        "Try:\n• Check your internet connection\n• Refresh the application\n\n"
                        "I've created a support ticket for further assistance."
                    ),
                    session_id=session_id,
                    data={
                        "ticket_result": {
                            "ticket_id": ticket.id,
                            "status": ticket.status,
                            "priority": ticket.priority
                        }
                    }
                )

        elif intent == "unknown":
            words = request.query.strip().split()
            if len(words) <= 2:
                logger.info("Agent action selected: clarify")
                response_obj = AgentResponse(
                    intent="unknown",
                    action="clarify",
                    message="Please provide more details about your inquiry so I can better assist you.",
                    session_id=session_id,
                    data={}
                )
            else:
                logger.info("Unknown intent with content: falling back to QA")
                qa_request = QARequest(query=request.query, context=context, top_k=3)
                qa_response = QAService.ask(db, qa_request)
                response_obj = AgentResponse(
                    intent="question",
                    action="qa",
                    message=qa_response.answer,
                    session_id=session_id,
                    data={
                        "qa_result": qa_response.model_dump()
                    }
                )

        else: # intent == "question"
            logger.info("Agent action selected: qa")
            qa_request = QARequest(query=request.query, context=context, top_k=3)
            qa_response = QAService.ask(db, qa_request)

            response_obj = AgentResponse(
                intent="question",
                action="qa",
                message=qa_response.answer,
                session_id=session_id,
                data={
                    "qa_result": qa_response.model_dump()
                }
            )

        # 5. Update Memory
        MemoryService.add_message(db, session_id, "user", request.query)
        MemoryService.add_message(db, session_id, "agent", response_obj.message)
        
        return response_obj
