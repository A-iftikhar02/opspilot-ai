from typing import List, Optional
from app.core.config import settings

class TextChunker:
    """Handles recursive character-based splitting of documents into chunks."""
    def __init__(self, chunk_size: int = settings.CHUNK_SIZE, chunk_overlap: int = settings.CHUNK_OVERLAP):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def split_text(self, text: str) -> List[str]:
        """Simple recursive-like splitting logic by paragraphs or characters."""
        if not text:
            return []
        
        # Simple implementation using separators for basic 'bad split' avoidance
        separators = ["\n\n", "\n", ". ", " ", ""]
        final_chunks = self._recursive_split(text, separators)
        return final_chunks

    def _recursive_split(self, text: str, separators: List[str]) -> List[str]:
        """Core splitting logic that tries better separators first."""
        if len(text) <= self.chunk_size:
            return [text]
        
        # Pick the first separator that exists in the text
        separator = ""
        for s in separators:
            if s in text:
                separator = s
                break
        
        splits = text.split(separator) if separator != "" else list(text)
        
        # Combine splits into chunks of roughly chunk_size
        chunks = []
        current_chunk = ""
        
        for part in splits:
            if len(current_chunk) + len(part) + len(separator) <= self.chunk_size:
                current_chunk += (separator if current_chunk else "") + part
            else:
                if current_chunk:
                    chunks.append(current_chunk)
                
                # Handle edge case where a single part is larger than chunk_size
                if len(part) > self.chunk_size:
                    # Further split this large part with remaining separators
                    chunks.extend(self._recursive_split(part, separators[separators.index(separator)+1:]))
                    current_chunk = ""
                else:
                    current_chunk = part

        if current_chunk:
            chunks.append(current_chunk)
            
        return chunks
