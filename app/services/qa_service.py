from sqlalchemy.orm import Session
from app.services.retrieval_service import RetrievalService
from app.schemas.retrieval import QARequest, QAResponse, RetrievalQuery
from app.ai.llm import get_llm
from app.utils.logger import logger
from app.core.config import settings

class QAService:
    """Service layer for grounded Question Answering (QA)."""

    @staticmethod
    def ask(db: Session, qa_in: QARequest) -> QAResponse:
        """
        Answering user query grounded ONLY in retrieved document chunks.
        Includes similarity threshold filtering for grounding safety.
        """
        logger.info(f"Processing grounded QA for query: {qa_in.query}")

        # 1. Retrieve relevant chunks
        retrieval_query = RetrievalQuery(query=qa_in.query, top_k=qa_in.top_k)
        retrieval_response = RetrievalService.search(db, retrieval_query)
        
        # 2. Filter by similarity threshold
        # We only consider chunks that meet our quality/relevance bar
        strong_chunks = [
            chunk for chunk in retrieval_response.results 
            if chunk.score >= settings.RAG_SIMILARITY_THRESHOLD
        ]

        # 3. Handle weak or empty retrieval results
        if not strong_chunks:
            logger.warning(f"No chunks met the similarity threshold ({settings.RAG_SIMILARITY_THRESHOLD}).")
            return QAResponse(
                query=qa_in.query,
                answer="I'm sorry, I don't know the answer to that based on my current knowledge. The available information is not sufficiently relevant to your question.",
                supporting_chunks=retrieval_response.results[:2] # Return top 2 weak matches for debugging
            )

        # 4. Construct context string from strong matches
        context_string = "\n\n".join([f"Source {i+1}:\n{chunk.text}" for i, chunk in enumerate(strong_chunks)])

        # 5. Define refined prompt engineering (Final Response Logic)
        context_input = f"\nCONVERSATION CONTEXT:\n{qa_in.context}" if qa_in.context else ""
        
        prompt = f"""
        You are a concise OpsPilot AI support bot. 
        Your goal: provide a direct, 2–3 line answer based ONLY on the provided SOURCES.

        {context_input}

        SOURCES:
        {context_string}

        USER QUERY: {qa_in.query}

        STRICT RULES:
        1. 2–3 lines maximum.
        2. Direct answer only. No extra explanations.
        3. No escalation or ticket mentions.
        4. No closing phrases (no "let me know", "hope this helps", etc.).
        5. Tone: Confident and professional.
        6. If unknown, say "I couldn't find a solution for this in our records."
        """

        # 6. Generate grounded answer
        llm = get_llm()
        answer = llm.generate_answer(prompt=prompt, context=context_string)

        return QAResponse(
            query=qa_in.query,
            answer=answer.strip(),
            supporting_chunks=strong_chunks
        )
