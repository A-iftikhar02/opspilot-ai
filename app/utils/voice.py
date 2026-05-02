import re

def clean_for_voice(text: str) -> str:
    """
    Cleans text for voice output by removing markdown, URLs, and artifacts.
    Ensures the response is natural and speakable.
    """
    if not text:
        return ""

    # 1. Remove URLs
    text = re.sub(r'http\S+|www\S+|https\S+', '', text, flags=re.MULTILINE)
    
    # 2. Remove Markdown links [text](url) -> text
    text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    
    # 3. Remove Markdown bold/italic
    text = re.sub(r'(\*\*|__)(.*?)\1', r'\2', text)
    text = re.sub(r'(\*|_)(.*?)\1', r'\2', text)
    
    # 4. Remove Markdown headers
    text = re.sub(r'#+\s+', '', text)
    
    # 5. Remove bullet points and list indicators
    # Handle both start of line and inline bullet symbols
    text = re.sub(r'^\s*[-*+•]\s+', '', text, flags=re.MULTILINE)
    text = re.sub(r'\s*[•*+]\s*', ' ', text)
    text = re.sub(r'^\s*\d+\.\s+', '', text, flags=re.MULTILINE)
    
    # 6. Remove section labels and conversational artifacts
    labels_to_remove = [
        r'Try:', r'Note:', r'Steps:', r'Grounded Context:', r'Context:', 
        r'Action:', r'Result:', r'Summary:', r'Recommendation:'
    ]
    for label in labels_to_remove:
        text = re.sub(label, '', text, flags=re.IGNORECASE)
    
    # 7. Remove overly long formatting artifacts (e.g., lines of dashes)
    text = re.sub(r'[-=]{3,}', '', text)
    
    # 8. Replace newlines with spaces for smoother speaking
    text = text.replace('\n', ' ')
    
    # 9. Remove multiple spaces and trim
    text = re.sub(r'\s+', ' ', text).strip()
    
    return text

def shape_voice_response(text: str, action: str = None) -> str:
    """
    Shapes the response to be highly concise (max 2 sentences) and natural for voice.
    Removes robotic filler phrases and handles ticket actions gracefully.
    """
    if not text:
        return "I'm sorry, I couldn't find an answer to that."

    # 1. Action-specific high-level overrides (Spoken Templates)
    if action in ["ticket", "qa_and_ticket"]:
        # Extract the core answer if it exists (before the 'Try:' or ticket mention)
        # We want to give a status then the action.
        core_msg = text.split("Try:")[0].split("Since this issue")[0].strip()
        
        # Simplify the core message for voice
        if "experiencing an issue" in core_msg.lower() or "did not work" in core_msg.lower():
            core_msg = "It looks like there's an issue with that right now."
        
        # Clean the core message
        core_msg = clean_for_voice(core_msg)
        
        # Final spoken version: [Status] + [Action]
        return f"{core_msg} I've created a support ticket for you."

    # 2. General Q&A cleaning
    cleaned = clean_for_voice(text)
    
    # 3. Aggressive phrase removal for voice
    robotic_phrases = [
        r"with your request\.?",
        r"you're experiencing an (?:technical )?issue\.?",
        r"please note that",
        r"it is possible that",
        r"for further assistance",
        r"to resolve this",
        r"due to scheduled maintenance",
        r"the previous step did not work\.?",
    ]
    for phrase in robotic_phrases:
        cleaned = re.sub(phrase, "", cleaned, flags=re.IGNORECASE)
    
    # Clean up hanging prepositions or artifacts left by phrase removal (e.g., "due to .")
    cleaned = re.sub(r'\s+(?:due to|for|with|to)\s*([.!?])', r'\1', cleaned, flags=re.IGNORECASE)
    
    # Shorten long maintenance explanations
    cleaned = re.sub(r'Maintenance occurs every Sunday at 02:00 UTC and can last up to 15 minutes', 'Maintenance is scheduled for early Sunday.', cleaned, flags=re.IGNORECASE)
    
    # Remove empty sentences like ". ." or "  . "
    cleaned = re.sub(r'\s*\.\s*\.', '.', cleaned)
    
    # 4. Split into sentences and limit to 2
    sentences = re.split(r'(?<=[.!?])\s+', cleaned)
    
    # Filter out empty or extremely short sentences
    sentences = [s.strip() for s in sentences if len(re.sub(r'[^a-zA-Z]', '', s)) > 3]
    
    # Take max 2 sentences
    shaped_sentences = sentences[:2]
    
    # 5. Join and final cleanup
    final_text = " ".join(shaped_sentences).strip()
    
    # Ensure it ends with a period
    if final_text and not final_text.endswith(('.', '!', '?')):
        final_text += "."
        
    # Final check: if we removed too much, fall back to a safe default
    if not final_text or len(final_text) < 10:
        return clean_for_voice(text.split(".")[0]) + "."

    return final_text
