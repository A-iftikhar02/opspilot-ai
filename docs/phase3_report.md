# Phase 3: Intelligent Agent Layer

## Phase 3.1 – Intent Detection and Routing

### Objective
Implement an intelligent coordination layer that can differentiate between informational queries (answering via RAG) and actionable requests (creating support tickets). This moves the system from a passive search tool to an active assistant.

### Files Created or Updated
- **Schemas**: `app/schemas/agent.py` (Request/Response models for routing)
- **Services**: 
    - `app/services/intent_service.py` (Pattern-matching classification)
    - `app/services/router_service.py` (Coordination between QA and Tickets)
- **API**: `app/api/routes/agent_routes.py` (Unified `/agent/handle` endpoint)
- **Main**: `app/main.py` (Global router registration)

### Design: Rule-Based Intent Detection
For Phase 3.1, we implemented intent detection using **regex-based pattern matching**.

**Why rule-based first?**
1.  **Latency**: Pattern matching is instantaneous (<1ms), avoiding additional LLM round-trips for simple classification.
2.  **Deterministic Behavior**: Known problem keywords (error, bug, crash) should *always* trigger a ticket in a support context. Rules guarantee this.
3.  **Cost**: Zero token cost for high-volume classification.
### Intent Detection Refinement (2026-04-12)
Initial internal testing showed that while "issue" detection was robust, informational questions that didn't use specific keywords (e.g., "What should I do if...") often fell through to "unknown".

**Improvements made:**
- **Question Starters**: Added a comprehensive list of interrogative words (`what`, `how`, `why`, `should`, etc.) that trigger the "question" intent when they appear at the start of a query.
- **Punctuation Sensitivity**: Detection now recognizes `?` as an explicit signal for the "question" intent.
- **Hierarchical Logic**: Maintained a strict hierarchy where **Issue Detection** (problems, errors) always takes precedence over questions, ensuring that "how do I fix this error?" correctly generates a support ticket.
- **Clean Fallbacks**: Preserved "unknown" for vague, non-actionable inputs (e.g., "help", "hello"), preventing unnecessary RAG processing or ticket generation for greetings.
### Routing Logic
- **`question`**: Routes to `QAService` for RAG-grounded answering.
- **`issue`**: Routes to `TicketService` for automated ticket creation. Returns the ticket ID immediately.
- **`unknown`**: Defaults to `QAService` but informs the user that they can escalate to a ticket by being more specific.

### Verification Summary
- **Endpoint**: `POST /api/v1/agent/handle`
- **Test Case 1 (Question)**: "How do I reset my password?" -> Correctly routed to QA (Status 200).
- **Test Case 2 (Issue)**: "I'm getting a 500 error on the dashboard" -> Correctly routed to Ticket creation (Status 200, returned Ticket ID).
- **Test Case 3 (Unknown)**: "Hello" -> Routed to QA with helpful instructional message.

### Future Improvements
- **Multi-Intent Support**: Handle queries that are both a question and a request (e.g., "Explain how MFA works and then reset my device").
- **Confidence Scoring**: Only route to LLM if rule-based confidence is low to further optimize costs.

---

## Phase 3.2 – LLM-Based Intent Detection

### Objective
Upgrade the intent detection system to utilize Large Language Models (LLMs) for nuanced semantic understanding. This allows the system to correctly route complex, ambiguous, or conversational queries that rule-based regex patterns might miss.

### Files Created or Updated
- **AI Logic**: `app/ai/llm.py` (Unified `generate_response` method for generic chat completions)
- **Services**: `app/services/intent_service.py` (Implementation of LLM-first classification with rule-based fallback)

### Motivation for LLM Upgrading
While regex-based rules are fast, they are inherently brittle. For example:
- **Implicit Issues**: "The screen is completely black after the update" (No "error" or "bug" keywords, but clearly an issue).
- **Complex Inquiries**: "Could you please elaborate on the security protocols for remote access?" (Matches complex informational intent).

LLMs use semantic reasoning to understand the *meaning* behind the words, providing significantly higher accuracy for conversational inputs.

### Resilient Design: Hybrid Fallback Strategy
To maintain production-grade reliability, we implemented a hybrid approach:
1.  **LLM Attempt**: System sends a concise, zero-temperature prompt to Groq (Llama-3-70B) for instant classification.
2.  **Validation**: The output is strictly validated against allowed categories (`question`, `issue`, `unknown`).
3.  **Rule-Based Fallback**: If the LLM call fails (network issue, API limit) or returns invalid formatting, the system automatically falls back to the **Phase 3.1 Regex Rules**.

This ensures that the agent **never fails to route**, even if the AI provider is temporarily unavailable.

### Verification Summary
- **Test Case (Implicit Issue)**: "My dashboard won't load anything" -> **Result**: `issue` (Correctly missed by regex but caught by LLM).
- **Test Case (Casual)**: "You guys are doing a great job" -> **Result**: `unknown` (Correctly routed to generic fallback).

---

## Phase 3.3 – Multi-Step Orchestration

### Objective
Enhance the agent's autonomy by allowing it to perform multiple actions for a single request. This specifically targets "hybrid" scenarios where a user needs immediate information but is also experiencing a persistent issue that warrants a support ticket.

### Files Created or Updated
- **Schemas**: `app/schemas/agent.py` (Added `hybrid` intent and `qa_and_ticket` action type)
- **Services**: 
    - `app/services/intent_service.py` (Updated to detect hybrid intent via LLM and rules)
    - `app/services/router_service.py` (Implemented orchestration logic for multi-service execution)

### Hybrid Scenario Handling
Real-world support queries are often complex. A user might say: *"How do I log in? I keep getting an error."* 
- In Phase 3.1/3.2, this would stop at either answering **or** opening a ticket.
- In Phase 3.3, the system detects this as a **`hybrid`** intent.

**Orchestration Flow (`qa_and_ticket`):**
1.  **Retrieval**: The system first queries the knowledge base via `QAService` to provide immediate "self-help" guidance.
2.  **Action**: Simultaneously, it creates a support ticket via `TicketService` since the mention of an "error" suggests a technical failure that self-help might not solve.
3.  **Unified Response**: The agent returns both the guidance and the ticket confirmation in a single structured response.

### Why this is "Agentic"
Unlike simple routing (A or B), multi-step orchestration allows the system to:
- **Reason** about the sufficiency of a single action.
- **Compose** multiple services into a complex workflow.
- **Fail gracefully** by providing a human escalation path (the ticket) even while attempting automated resolution (the QA).

### Verification Summary
- **Test Case (Hybrid)**: "I forgot my password and reset email is not working"
    - **Intent**: `hybrid`
    - **Action**: `qa_and_ticket`
    - **Result**: Returns documentation on "How to reset password" + confirms Ticket ID creation.

### Sample Hybrid Response
```json
{
  "status": "success",
  "message": "Query handled via qa_and_ticket",
  "data": {
    "intent": "hybrid",
    "action": "qa_and_ticket",
    "message": "I found guidance from the knowledge base and also created a support ticket because your issue appears unresolved.",
    "data": {
      "qa_result": {
        "answer": "To reset your password, visit the login page...",
        "context": [...]
      },
      "ticket_result": {
        "ticket_id": "TKT-12345",
        "status": "open",
        "priority": "medium"
      }
    }
  }
}

---

## Phase 3.4 – Short-Term Memory and Context Awareness

### Objective
Move the agent from purely stateless routing to context-aware interactions. This allows the system to understand follow-up questions (e.g., "and what about remote employees?") and recognize unresolved threads (e.g., "that didn't work") based on recent conversation history.

### Files Created or Updated
- **Models**: `app/models/conversation.py` (Persistence for recent exchanges)
- **Schemas**: `app/schemas/agent.py` (Support for `session_id` in requests/responses)
- **Services**: 
    - `app/services/memory_service.py` (Context retrieval and history management)
    - `app/services/intent_service.py` (LLM prompt updated to utilize injected context)
    - `app/services/router_service.py` (Orchestration of memory loading and persistence)

### How Context Awareness Works
The system follows a 5-step process for every request:
1.  **Session Identification**: Uses the provided `session_id` or generates a new one.
2.  **Memory Loading**: Fetches the last 5 exchanges (10 messages) from the database as a formatted string.
3.  **Context-Injected Classification**: The LLM is provided with both the history and the new query. 
    - *Example*: 
      - History: "User: How do I reset password? Agent: [Instructions]"
      - New Query: "it didn't work"
      - AI Reasoning: "User is referring to password reset failure" -> Intent: `issue`.
4.  **Action Orchestration**: Performs QA, Ticket creation, or both.
5.  **Memory Persistence**: Saves the new interaction and trims logs older than the memory window.

### Limitations & Design Choices
- **Sliding Window**: We use a hard limit of 5 exchanges to keep LLM context windows small and avoid "distraction" from stale topics.
- **Short-Term Only**: Conversation history is stored for session continuity; it is not currently used for long-term user personalization.
- **DB-Backed**: Unlike in-memory caches (Redis/Dict), using PostgreSQL ensures memory persistence across server restarts during dev/staging.

### Verification Summary
- **Test Case (Follow-up)**: 
    - Q1: "How do I reset my password?" -> Action: `qa`.
    - Q2: "the email didn't work" -> Action: `ticket`.
    - **Result**: The agent successfully linked the "email" to the previous "password reset" context and escalated to a ticket.
- **Test Case (Vague Continuation)**: 
    - Q1: "What are holiday policies?" -> Action: `qa`.
    - Q2: "what about remote staff?" -> Action: `qa`.
    - **Result**: Correctly identified as another informational question using the previous subject.

---

## Post-Phase 3 Refinement: Escalation Logic Tuning (2026-04-12)

### The Over-Escalation Bug
Initial testing of the unified agent revealed that it was "over-eager" to create tickets. Generic help requests like *"I forgot my password"* or *"How do I log in?"* were being classified as technical **issues** rather than **informational questions**, leading to unnecessary ticket volume for help-desk staff.

### The Fix: Guidance vs. Failure
We refined the routing and intent detection logic to explicitly separate **Support Guidance** from **Technical Failures**:

1.  **Strict Prompt Engineering**: The Intent Service LLM prompt was updated with a **CRITICAL** instruction: Do not classify simple requests for help as an `issue` unless there is an explicit failure signal (e.g., "failed", "broken", "didn't work").
2.  **Failure Signal Detection**: Updated keyword patterns (`ISSUE_PATTERNS`) to focus on resolved/unresolved state markers (e.g., `still not`, `reset failed`, `didn't work`) rather than generic topic keywords like `issue` or `problem`.
3.  **Context-Aware Escalation**: The system now uses memory to intelligently escalate only when a user indicates that the provided guidance was insufficient.
    - **Step 1**: "How do I reset password?" -> Detected as `question` (Routes to `qa` for instructions).
    - **Step 2**: "the link didn't work" -> Detected as `issue` (or `hybrid`) based on context (Routes to `ticket` creation).

### Verification Summary
- **Test Case (Pure Guidance)**: "I forgot my password" -> **Result**: `question` / `qa` (Correctly avoids ticket).
- **Test Case (Clear Failure)**: "My dashboard is broken" -> **Result**: `issue` / `ticket` (Correctly escalates).
- **Test Case (Unresolved Follow-up)**: "it still doesn't work" (after QA instructions) -> **Result**: `issue` / `ticket` (Correctly escalates via memory).

---

## Phase 3.5 – Production Ready Rendering & Routing (2026-04-13)

### Objective
Finalize the agent's behavior and frontend rendering logic to ensure a seamless, professional user experience. This includes fixing response shape inconsistencies, improving hybrid answer quality, and establishing a consistent rule for issue-first routing.

### 1. Rendering Fix: Content-First UI
**The Problem**: QA responses were showing generic status text ("I've processed your question...") as the primary message, with the actual answer hidden or nested.
**The Fix**:
- **Backend**: Moved the actual AI-generated answer into the top-level `message` field for all `qa` and `hybrid` actions.
- **Frontend**: Updated `ResponseCard` to display this primary message prominently and removed the redundant nested answer display.

### 2. Hybrid Answer Quality Improvement
**The Problem**: Hybrid responses (QA + Ticket) often felt disjointed or overly generic.
**The Fix**:
- **Unified Messaging**: Hybrid responses now combine the grounded guidance and the ticket confirmation into a single cohesive narrative.
- **Example**: *"To reset your password, visit the SSO portal. I've also created a support ticket for you so our team can investigate why the automated email failed."*

### 3. Routing Decision: Choice B (Grounded Escalation)
**The Problem**: Queries that are purely technical issues (e.g., "My dashboard is not loading") needed a consistent rule: ticket-only or hybrid?
**Decision**: **Choice B – qa_and_ticket when strong guidance exists.**
**Implementation**:
- If a query is classified as an `issue`, the agent first attempts a knowledge base lookup.
- If **strong guidance** (high similarity score) is found, the agent performs a `qa_and_ticket` action to provide immediate help while escalating.
- If no relevant documentation is found, it performs a `ticket` action only, avoiding "I don't know" noise.

### 4. Response Shape Normalization
Standardized the `data` payload across all actions to facilitate easier frontend parsing:
- **`qa`**: `{"qa_result": { ... }}`
- **`ticket`**: `{"ticket_result": { ... }}`
- **`qa_and_ticket`**: `{"qa_result": { ... }, "ticket_result": { ... }}`
- **`clarify`**: `{}`

### Verification Summary
- **Test Case (QA)**: "How do I reset password?" -> UI shows only the answer and sources.
- **Test Case (Issue w/ Docs)**: "Dashboard error" -> UI shows grounded fix + ticket status + sources.
- **Test Case (Issue w/o Docs)**: "Unknown error XYZ" -> UI shows ticket status only.

### Sample Response Shapes

**`qa` Action**
```json
{
  "intent": "question",
  "action": "qa",
  "message": "Visit the settings page to change your password.",
  "session_id": "...",
  "data": {
    "qa_result": {
      "answer": "Visit the settings page to change your password.",
      "supporting_chunks": [...]
    }
  }
}
```

**`qa_and_ticket` Action**
```json
{
  "intent": "issue",
  "action": "qa_and_ticket",
  "message": "Try clearing your cache. Since this persists, I've created a support ticket for you.",
  "session_id": "...",
  "data": {
    "qa_result": {
      "answer": "Try clearing your cache.",
      "supporting_chunks": [...]
    },
    "ticket_result": {
      "ticket_id": "TKT-123",
      "status": "open",
      "priority": "medium"
    }
  }
}
```
