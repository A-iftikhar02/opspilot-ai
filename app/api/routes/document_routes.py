from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.api import deps
from app.db.session import get_db
from app.schemas.document import DocumentCreate, DocumentRead, DocumentChunkRead
from app.services.document_service import DocumentService
from app.schemas.responses import APIResponse
from app.utils.logger import logger

from app.schemas.retrieval import RetrievalQuery, RetrievalResponse, QARequest, QAResponse
from app.services.retrieval_service import RetrievalService
from app.services.qa_service import QAService

router = APIRouter(prefix="/documents", tags=["documents"])

@router.post("/search", response_model=APIResponse[RetrievalResponse])
def search_documents(query_in: RetrievalQuery, db: Session = Depends(get_db)):
    """Semantic search across all documents using vector similarity."""
    logger.info(f"Performing semantic search for query: {query_in.query}")
    try:
        results = RetrievalService.search(db, query_in)
        return APIResponse(
            status="success",
            data=results
        )
    except Exception as e:
        logger.error(f"Search failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {str(e)}"
        )

@router.post("", response_model=APIResponse[DocumentRead], status_code=status.HTTP_201_CREATED)
def create_document(
    doc_in: DocumentCreate, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_admin_user)
):
    """Ingest a new document, chunk it, and store embeddings."""
    logger.info(f"Ingesting document: {doc_in.title}")
    try:
        document = DocumentService.ingest_document(db, doc_in)
        return APIResponse(
            status="success",
            message="Document ingested and vectorized successfully",
            data=document
        )
    except Exception as e:
        logger.error(f"Failed to ingest document: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ingestion failed: {str(e)}"
        )

@router.get("/{document_id}", response_model=APIResponse[DocumentRead])
def get_document(document_id: int, db: Session = Depends(get_db)):
    """Retrieve raw document metadata."""
    document = DocumentService.get_document_by_id(db, document_id)
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    
    return APIResponse(status="success", data=document)

@router.get("/{document_id}/chunks", response_model=APIResponse[List[DocumentChunkRead]])
def get_document_chunks(document_id: int, db: Session = Depends(get_db)):
    """Retrieve vectorized chunks for a specific document."""
    chunks = DocumentService.get_document_chunks(db, document_id)
    return APIResponse(status="success", data=chunks)

@router.post("/ask", response_model=APIResponse[QAResponse])
def ask_question(qa_in: QARequest, db: Session = Depends(get_db)):
    """Answer a user question grounded in retrieved document context."""
    logger.info(f"Answering question: {qa_in.query}")
    try:
        results = QAService.ask(db, qa_in)
        return APIResponse(
            status="success",
            data=results
        )
    except Exception as e:
        logger.error(f"QA failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"QA failed: {str(e)}"
        )
