import numpy as np
from sqlalchemy.orm import Session
from typing import List

from app.models.document_chunk import DocumentChunk
from app.ai.embeddings import get_embedder
from app.schemas.retrieval import RetrievalQuery, RetrievalResult, RetrievalResponse

class RetrievalService:
    """Service layer for semantic search and chunk retrieval."""

    @staticmethod
    def search(db: Session, query_in: RetrievalQuery) -> RetrievalResponse:
        """Perform semantic search across all stored document chunks."""
        # 1. Generate embedding for the query
        embedder = get_embedder()
        query_embedding = embedder.generate_embeddings([query_in.query])[0]
        
        # 2. Fetch all chunks from the database
        # Note: In a production environment with millions of chunks, 
        # this should be replaced with a vector database or pgvector.
        chunks = db.query(DocumentChunk).all()
        if not chunks:
            return RetrievalResponse(query=query_in.query, results=[])

        # 3. Calculate similarities
        query_vec = np.array(query_embedding)
        chunk_vecs = np.array([chunk.embedding for chunk in chunks])
        
        # Compute cosine similarity: (A . B) / (||A|| * ||B||)
        dot_product = np.dot(chunk_vecs, query_vec)
        chunk_norms = np.linalg.norm(chunk_vecs, axis=1)
        query_norm = np.linalg.norm(query_vec)
        
        # Avoid division by zero
        similarities = dot_product / (chunk_norms * query_norm + 1e-9)
        
        # 4. Rank and select top_k
        top_indices = np.argsort(similarities)[::-1][:query_in.top_k]
        
        results = []
        for idx in top_indices:
            chunk = chunks[idx]
            results.append(RetrievalResult(
                id=chunk.id,
                document_id=chunk.document_id,
                text=chunk.chunk_text,
                score=float(similarities[idx]),
                metadata={
                    "chunk_index": chunk.chunk_index,
                    "created_at": str(chunk.created_at)
                }
            ))
            
        return RetrievalResponse(
            query=query_in.query,
            results=results
        )
