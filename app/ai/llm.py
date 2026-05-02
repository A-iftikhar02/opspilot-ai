from abc import ABC, abstractmethod
from typing import List, Optional
import re
from groq import Groq
from app.utils.logger import logger
from app.core.config import settings

class BaseLLM(ABC):
    """Abstract base class for swappable LLM providers."""
    @abstractmethod
    def generate_answer(self, prompt: str, context: str) -> str:
        pass

    @abstractmethod
    def generate_response(self, system_prompt: str, user_prompt: str, temperature: float = 0.1) -> str:
        """Generic method for non-RAG chat completions."""
        pass

class GroqLLM(BaseLLM):
    """
    Production-grade LLM implementation using Groq's API.
    Provides fast, grounded inference.
    """
    def __init__(self):
        if not settings.GROQ_API_KEY:
            raise ValueError("GROQ_API_KEY must be set to use GroqLLM")
        self.client = Groq(api_key=settings.GROQ_API_KEY)
        self.model = settings.GROQ_MODEL

    def generate_answer(self, prompt: str, context: str) -> str:
        logger.info(f"Generating grounded answer via Groq ({self.model})...")
        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful OpsPilot AI assistant. Answer questions based ONLY on the provided context."
                    },
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                model=self.model,
                temperature=0.1, # Low temperature for consistent, grounded facts
                max_tokens=500,
            )
            answer = chat_completion.choices[0].message.content
            return answer.strip()
        except Exception as e:
            logger.error(f"Groq API error: {str(e)}")
            # Fallback to a controlled message if API fails
            return "I encountered an error while generating your answer. Please try again later."

    def generate_response(self, system_prompt: str, user_prompt: str, temperature: float = 0.1) -> str:
        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model=self.model,
                temperature=temperature,
                max_tokens=100, # Short responses for classification/logic
            )
            return chat_completion.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"Groq generic API error: {str(e)}")
            return ""

class MockLLM(BaseLLM):
    """
    Mock LLM generator for local development without external API dependencies.
    Simulates grounded QA behavior via keyword matching.
    """
    def generate_answer(self, prompt: str, context: str) -> str:
        """
        Derives a simple grounded answer by finding the most relevant sentences
        in the context based on keyword overlap with the question.
        """
        logger.info("Generating grounded answer via MockLLM (Development Fallback)...")
        
        if not context or context.strip() == "":
            return "I don't know the answer to that based on the provided information."

        # 1. Attempt to extract the user's specific question from the prompt
        question = ""
        if "QUESTION:" in prompt:
            question = prompt.split("QUESTION:")[-1].strip()
        
        # 2. Clean context and split into sentences
        clean_context = re.sub(r"Source \d+:", "", context)
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', clean_context) if s.strip()]
        
        if not question or not sentences:
            return "I don't know the answer to that based on the provided information."

        # 3. Simple keyword matching heuristic
        stop_words = {"what", "how", "where", "when", "does", "should", "the", "this", "that", "with", "from"}
        query_words = {w.lower().rstrip('?') for w in question.split() if len(w) > 3 and w.lower() not in stop_words}
        
        best_sentence = ""
        max_matches = 0
        
        for sentence in sentences:
            matches = sum(1 for kw in query_words if kw in sentence.lower())
            if matches > max_matches:
                max_matches = matches
                best_sentence = sentence
        
        if max_matches > 0:
            idx = sentences.index(best_sentence)
            result = best_sentence
            if idx + 1 < len(sentences) and len(result) < 100:
                result += " " + sentences[idx + 1]
            return result
            
        return "I'm sorry, I don't know the answer to that based on the provided documentation."

    def generate_response(self, system_prompt: str, user_prompt: str, temperature: float = 0.1) -> str:
        """Mock implementation: returns empty to trigger rule-based fallback."""
        return ""

def get_llm() -> BaseLLM:
    """
    Factory function to return the configured LLM implementation.
    Prioritizes Groq if API key is present.
    """
    if settings.GROQ_API_KEY:
        return GroqLLM()
    
    logger.warning("GROQ_API_KEY not found. Falling back to MockLLM for development.")
    return MockLLM()
