from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import List, Optional

class DocumentBase(BaseModel):
    title: str
    source_type: str
    raw_text: str

class DocumentCreate(DocumentBase):
    pass

class DocumentRead(DocumentBase):
    id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class DocumentChunkRead(BaseModel):
    id: int
    document_id: int
    chunk_index: int
    chunk_text: str
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
