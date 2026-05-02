from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
from datetime import datetime

class RetrievalQuery(BaseModel):
    query: str
    top_k: int = 5

class RetrievalResult(BaseModel):
    id: int
    document_id: int
    text: str
    score: float
    metadata: Optional[dict] = None
    
    model_config = ConfigDict(from_attributes=True)

class RetrievalResponse(BaseModel):
    query: str
    results: List[RetrievalResult]

class QARequest(BaseModel):
    query: str = Field(..., min_length=1, description="The user question to answer.")
    context: Optional[str] = None
    top_k: int = 5

class QAResponse(BaseModel):
    query: str
    answer: str
    supporting_chunks: List[RetrievalResult]
