from sqlalchemy.orm import Session
from typing import List
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.schemas.document import DocumentCreate
from app.ai.chunking import TextChunker
from app.ai.embeddings import get_embedder

class DocumentService:
    """Service layer for document ingestion and chunk management."""
    
    @staticmethod
    def ingest_document(db: Session, doc_in: DocumentCreate) -> Document:
        """Complete ingestion flow: save doc -> chunk -> embed -> store chunks."""
        # 1. Save the Document original source
        db_doc = Document(
            title=doc_in.title,
            source_type=doc_in.source_type,
            raw_text=doc_in.raw_text
        )
        db.add(db_doc)
        db.flush()  # Get ID without committing
        
        # 2. Chunk the document text
        chunker = TextChunker()
        chunks = chunker.split_text(doc_in.raw_text)
        
        # 3. Generate embeddings for all chunks in batch
        if chunks:
            embedder = get_embedder()
            embeddings = embedder.generate_embeddings(chunks)
            
            # 4. Store Chunks with their Vectors
            for i, (chunk_text, embedding) in enumerate(zip(chunks, embeddings)):
                db_chunk = DocumentChunk(
                    document_id=db_doc.id,
                    chunk_index=i,
                    chunk_text=chunk_text,
                    embedding=embedding
                )
                db.add(db_chunk)
        
        db.commit()
        db.refresh(db_doc)
        return db_doc

    @staticmethod
    def get_document_by_id(db: Session, doc_id: int) -> Document:
        return db.query(Document).filter(Document.id == doc_id).first()

    @staticmethod
    def get_document_chunks(db: Session, doc_id: int) -> List[DocumentChunk]:
        return db.query(DocumentChunk).filter(DocumentChunk.document_id == doc_id).order_by(DocumentChunk.chunk_index).all()
