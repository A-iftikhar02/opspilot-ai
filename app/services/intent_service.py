import re
from typing import Literal, Optional
from app.ai.llm import get_llm
from app.utils.logger import logger

class IntentService:
    """Service for classifying user intent from natural language queries."""

    # Keywords signaling an actual failure, blocker, or unresolved problem
    ISSUE_PATTERNS = [
        r"not\s+working", r"error", r"broken", r"bug", r"failure", 
        r"crash", r"doesn't\s+work", r"can't\s+access", r"emergency", 
        r"down", r"preventing", r"failed", r"cannot\s+login", r"still\s+not",
        r"can't", r"blocked", r"didn't\s+work", r"unresolved", r"issue", r"problem"
    ]

    # Signal words that usually start a question
    QUESTION_STARTERS = [
        "what", "how", "why", "when", "where", "who", "can", "should", 
        "is", "are", "do", "does", "could", "would", "tell"
    ]

    # Phrases signaling informational intent
    INFO_PATTERNS = [
        r"explain", r"meaning", r"policy", r"procedure", r"guide", 
        r"documentation", r"help\s+me\s+understand"
    ]

    @staticmethod
    def classify(query: str, context: str = "") -> Literal["question", "issue", "unknown", "hybrid"]:
        """
        Classify intent into question, issue, hybrid, or unknown.
        Tries LLM-based classification first with optional context, with a rule-based fallback.
        """
        # 1. Try LLM Classification
        llm_intent = IntentService.classify_intent_llm(query, context)
        if llm_intent:
            if context:
                logger.info(f"Context-aware intent detected: {llm_intent.upper()}")
            else:
                logger.info(f"LLM intent detected: {llm_intent.upper()}")
            return llm_intent

        # 2. Fallback to Rule-Based
        rule_intent = IntentService.classify_intent_rules(query)
        logger.warning(f"Fallback to rule-based intent detection: {rule_intent.upper()}")
        return rule_intent

    @staticmethod
    def classify_intent_llm(query: str, context: str = "") -> Optional[Literal["question", "issue", "unknown", "hybrid"]]:
        """Uses Groq LLM to intelligently classify intent, optionally using conversation history."""
        try:
            llm = get_llm()
            system_prompt = (
                "Classify the user's intent based on the following rules:\n"
                "- question: Use when the user is seeking guidance, asking how to do something, or requesting facts (e.g., 'I forgot my password', 'how do I reset?').\n"
                "- issue: Use ONLY when the user reports a specific technical failure, error, or blocker after an attempt (e.g., 'the link is broken', 'reset email failed').\n"
                "- hybrid: Use when the user asks a question AND reports an explicit failure/blocker (e.g., 'How do I log in? The page shows an error.').\n"
                "- unknown: Use for vague, unclear, or purely social input.\n\n"
                "CRITICAL: Do NOT classify simple requests for help as 'issue' unless there is an actual failure signal.\n"
                "Respond ONLY with one word: question, issue, hybrid, or unknown."
            )
            
            user_prompt = f"Query: {query}"
            if context:
                user_prompt = f"Previous Context:\n{context}\n\nRecent Query: {query}\n\nBased on both context and query, classify the intent."
            
            # Use lower() and strip() for normalization
            raw_response = llm.generate_response(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                temperature=0.0
            )
            
            if not raw_response:
                return None

            response = raw_response.lower().strip().replace(".", "").replace("!", "")

            valid_intents = ["question", "issue", "hybrid", "unknown"]
            if response in valid_intents:
                return response
            
            # Robust mapping if LLM provides slightly more text
            for choice in valid_intents:
                if choice in response:
                    return choice

            return None
        except Exception as e:
            logger.error(f"Error in LLM intent classification: {str(e)}")
            return None

    @staticmethod
    def classify_intent_rules(query: str) -> Literal["question", "issue", "unknown", "hybrid"]:
        """Legacy rule-based classification using pattern matching."""
        query_strip = query.strip()
        if not query_strip:
            return "unknown"

        query_lower = query_strip.lower()

        # 3. Hybrid Detection (Rule-based simple heuristic)
        # If it has a question starter/mark AND an issue pattern
        # 3. Enhanced Rule Logic
        words = query_lower.split()
        first_word = words[0] if words else ""
        
        # Rule: Contains "?" or starts with question word
        is_question = "?" in query_lower or first_word in IntentService.QUESTION_STARTERS
        
        # Rule: Informational patterns
        for pattern in IntentService.INFO_PATTERNS:
            if re.search(pattern, query_lower):
                is_question = True
                break
        
        # Rule: Length heuristic (long queries are usually questions/descriptions)
        if len(words) > 5:
            is_question = True

        # Rule: Issue patterns
        is_issue = False
        for pattern in IntentService.ISSUE_PATTERNS:
            if re.search(pattern, query_lower):
                is_issue = True
                break
        
        # Determine final intent
        if is_question and is_issue:
            return "hybrid"
        if is_issue:
            return "issue"
        if is_question:
            return "question"

        # Tight definition of clarify/unknown
        # Only true unknowns are very short and non-descriptive
        if len(words) <= 2:
            return "unknown"

        # Default fallback for rule-based
        return "question"
