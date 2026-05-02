from abc import ABC, abstractmethod
from typing import List
import numpy as np
from sentence_transformers import SentenceTransformer
from app.core.config import settings

class BaseEmbedder(ABC):
    """Abstract base class for swappable embedding providers."""
    @abstractmethod
    def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        pass

class SentenceTransformerEmbedder(BaseEmbedder):
    """Local embedding generator using the SentenceTransformers library."""
    def __init__(self, model_name: str = settings.EMBEDDING_MODEL):
        # This will download the model locally on the first run
        self.model = SentenceTransformer(model_name)

    def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        
        # Generate embeddings using the local model
        embeddings = self.model.encode(texts)
        
        # Ensure the output is a list of lists of floats for JSON storage compatibility
        return [embedding.tolist() for embedding in embeddings]

# Factory method for easily swapping providers later (e.g. OpenAIEmbedder)
def get_embedder() -> BaseEmbedder:
    return SentenceTransformerEmbedder()
