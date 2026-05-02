from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.models.conversation import ConversationMessage
from app.utils.logger import logger

class MemoryService:
    """Service for managing short-term conversation memory."""
    
    # Configuration for memory window (5 exchanges = 10 messages)
    MEMORY_LIMIT = 5 

    @staticmethod
    def get_context(db: Session, session_id: str) -> str:
        """
        Fetches recent conversation history as a formatted string to provide context for AI.
        Returns the last N exchanges in chronological order.
        """
        messages = (
            db.query(ConversationMessage)
            .filter(ConversationMessage.session_id == session_id)
            .order_by(desc(ConversationMessage.created_at))
            .limit(MemoryService.MEMORY_LIMIT * 2) 
            .all()
        )
        
        # Reverse to get chronological order for the AI prompt
        messages.reverse()
        
        if not messages:
            return ""
            
        context_parts = []
        for msg in messages:
            role_label = "User" if msg.role == "user" else "Assistant"
            context_parts.append(f"{role_label}: {msg.content}")
            
        context = "\n".join(context_parts)
        logger.info(f"Loaded session context for session_id={session_id} ({len(messages)} messages)")
        return context

    @staticmethod
    def add_message(db: Session, session_id: str, role: str, content: str):
        """
        Appends a new message to the conversation history and enforces the memory limit.
        """
        try:
            new_msg = ConversationMessage(
                session_id=session_id,
                role=role,
                content=str(content)
            )
            db.add(new_msg)
            db.commit()
            
            # Maintenance: Trim older messages for this session
            MemoryService.trim_history(db, session_id)
            
            logger.info(f"Memory updated for session_id={session_id} (Role: {role})")
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to update memory for session_id={session_id}: {str(e)}")

    @staticmethod
    def trim_history(db: Session, session_id: str):
        """
        Removes messages older than the MEMORY_LIMIT to keep storage efficient.
        """
        # Find IDs of record to keep
        keep_ids_query = (
            db.query(ConversationMessage.id)
            .filter(ConversationMessage.session_id == session_id)
            .order_by(desc(ConversationMessage.created_at))
            .limit(MemoryService.MEMORY_LIMIT * 2)
            .all()
        )
        
        keep_ids = [r.id for r in keep_ids_query]
        
        if keep_ids:
            # Delete everything else for this session
            db.query(ConversationMessage).filter(
                ConversationMessage.session_id == session_id,
                ~ConversationMessage.id.in_(keep_ids)
            ).delete(synchronize_session=False)
            db.commit()
