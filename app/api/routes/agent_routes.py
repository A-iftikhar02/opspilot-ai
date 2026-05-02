from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.schemas.agent import AgentRequest, AgentResponse
from app.services.router_service import RouterService
from app.schemas.responses import APIResponse

router = APIRouter()

@router.post("/handle", response_model=APIResponse[AgentResponse])
async def handle_agent_query(request: AgentRequest, db: Session = Depends(get_db)):
    """
    Unified entry point for the AI Agent.
    Intelligently routes the query to either RAG QA or Ticket Creation based on intent.
    """
    try:
        result = await RouterService.handle_query(db, request)
        return APIResponse(
            status="success",
            message=f"Query handled via {result.action}",
            data=result
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
