from sqlalchemy import Column, Integer, String, Text, DateTime, func
from app.db.base import Base

class DocumentSourceType(String):
    """Simple string-based indicator for document sources."""
    pass

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    source_type = Column(String, nullable=False)  # e.g., 'pdf', 'txt', 'slack'
    raw_text = Column(Text, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Document(id={self.id}, title='{self.title}')>"
