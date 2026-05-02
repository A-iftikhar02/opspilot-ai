from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.services.router_service import RouterService
from app.schemas.agent import AgentRequest
from app.core.config import settings
import json
import uuid

# Setup DB Session
engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def test_queries():
    # 1. Verification Target: "I forgot my password" -> question / qa
    # 2. Verification Target: "How do I reset my password?" -> question / qa
    # 3. Verification Target: "My dashboard is not working" -> issue / ticket
    # 4. Verification Target: "hello" -> unknown / clarify
    # 5. Session Follow-up: Q1: informational, Q2: failure indicator -> hybrid / qa_and_ticket
    
    queries_single = [
        "I forgot my password", # Short question-like
        "I would like some information about the company holiday policies", # Long informational, no question words
        "My dashboard is not working", # Issue
        "hello", # Short unknown
        "hi" # Short unknown
    ]
    
    db = SessionLocal()
    try:
        print("--- Testing Single Queries ---")
        for query in queries_single:
            print(f"\nTesting query: '{query}'")
            request = AgentRequest(query=query)
            response = RouterService.handle_query(db, request)
            print(f"Detected Intent: {response.intent}")
            print(f"Action Taken: {response.action}")

        print("\n--- Testing Session Follow-up Escalation ---")
        session_id = f"test-session-{uuid.uuid4()}"
        
        # Step 1: Informational
        q1 = "How do I reset my password?"
        print(f"\nStep 1: '{q1}'")
        resp1 = RouterService.handle_query(db, AgentRequest(query=q1, session_id=session_id))
        print(f"Detected Intent: {resp1.intent}")
        print(f"Action Taken: {resp1.action}")

        # Step 2: Failure signal
        q2 = "the reset email didn't work"
        print(f"\nStep 2: '{q2}' (using session {session_id})")
        resp2 = RouterService.handle_query(db, AgentRequest(query=q2, session_id=session_id))
        print(f"Detected Intent: {resp2.intent}")
        print(f"Action Taken: {resp2.action}")
            
    finally:
        db.close()

if __name__ == "__main__":
    test_queries()
