# Phase 5 – Automation, Escalation, and Real-time Alerting

## 1. Phase 5 Overview
The primary objective of Phase 5 was to transform OpsPilot AI from a passive assistant into an active operational tool. By integrating real-time automation and escalation workflows, the system now ensures that critical issues detected by the AI are immediately communicated to human operators. 

Automation is essential in modern AI support systems to:
- **Reduce Response Time (MTTR)**: Notifying teams instantly via Slack reduces the delay between user frustration and support response.
- **Ensure Accountability**: Persisting every automation attempt in an audit trail provides visibility into system failures.
- **Bridge the Gap**: Connects unstructured AI conversations to formal, structured support workflows.

---

## 2. Architecture Design
The escalation pipeline follows a robust, event-driven architecture designed for high availability and responsiveness.

**Pipeline Flow:**
`User Query` → `FastAPI Backend` → `Intent Detection` → `Ticket Creation` → `Async n8n Webhook` → `n8n Workflow` → `Slack Notification`

### Component Roles:
- **FastAPI Backend**: The brain of the operation. It manages intent, persists tickets, and triggers external logic.
- **n8n (Workflow Automation)**: Acts as the low-code middleware to handle complex integration logic (formatting Slack blocks, managing retries, and multi-channel routing).
- **Slack**: The final presentation layer for real-time human alerting.

### Design Decisions:
- **Why n8n?**: Chosen for its flexibility. It allows for easy modification of notification templates or adding new notification targets (like PagerDuty or Jira) without redeploying the core backend.
- **Why Async?**: We used `asyncio.create_task` to trigger webhooks. This non-blocking approach ensures the user receives an immediate response in the UI, protecting the system from latency or downtime in external services.

---

## 3. n8n Integration Setup
The n8n instance was deployed using **Docker** to ensure environment consistency across dev and production.

### Docker Management:
- **Setup**: Deployed via Docker with persistent volume mapping for workflow data.
- **Commands**: 
  - Start: `docker-compose up -d`
  - Logs: `docker-compose logs -f n8n`
  - Restart: `docker restart n8n`

### Webhook Configuration:
- **Test vs Production**: Distinguished between the **Test URL** (for development) and the **Production URL** (for live escalation), avoiding common 404 errors during deployment.
- **JSON Payload**: Standardized the payload structure to include `issue`, `user`, and `priority` as key/value pairs.

---

## 4. Slack Integration
- **Incoming Webhooks**: Setup a Slack App with webhook permissions restricted to the `#notifications` channel.
- **Formatting**: Leveraged Slack **Block Kit** to create rich, actionable messages.
- **Notification Clarity**: Messages now include clear headers, the user's real email address, and a visual priority tag.

---

## 5. Backend Implementation

### 5.1 Async Webhook Client (`n8n_client.py`)
Developed a resilient client using `httpx.AsyncClient`. 
- **Error Handling**: Implemented multi-layered `try-except` blocks to handle connection timeouts and HTTP status errors.
- **Logging**: Integrated success and failure logging for every outgoing webhook attempt.

### 5.2 Ticket Escalation Logic
The escalation is triggered within `TicketService.create_ticket`. By decoupling the ticket creation from the notification, we ensure the user experience is never degraded by integration delays.

### 5.3 Priority Inference System
Implemented a tiered, rule-based priority engine:

- **HIGH** (Outages/Incidents): Triggered by keywords like `production`, `outage`, `down`, or `emergency`.
  - *Example*: "Production dashboard is down" → **HIGH**
- **MEDIUM** (Hybrid/Failures): Triggered by unresolved failure indicators, even if they involve simple steps.
  - *Example*: "The reset email didn’t work" → **MEDIUM**
- **LOW** (Knowledge/Help): Assigned to standard "how-to" or policy questions.
  - *Example*: "How do I reset my password?" → **LOW**

---

## 6. Frontend Integration
The frontend was updated to ensure user identity is preserved:
- **Hybrid Response UI**: Modified components to render both AI guidance and a formal ticket card simultaneously.
- **User Email Propagation**: Updated the `AgentRequest` flow to send the real logged-in user email (e.g., `demo1@gmail.com`) from the `AuthContext` to the backend.
- **End-to-End Visibility**: Users see a "Support Ticket Created" card in the UI while a Slack alert is sent to the operations team with their real email.

---

## 7. Testing & Debugging
Real issues encountered and resolved:

- **Docker DNS Failure**: Fixed by adding standard DNS resolvers to the Docker `daemon.json` and verifying local firewall rules.
- **Webhook 404 Errors**: Resolved by clarifying the distinction between n8n "Test" and "Production" endpoints in the configuration settings.
- **Priority Mismatch**: Found that hybrid failures were being tagged as LOW because they contained "reset" keywords. Resolved by adding a specific check for "failure indicators" (**MEDIUM**) that takes precedence over general keywords (**LOW**).
- **Missing User Emails**: Replaced hardcoded `unknown@example.com` placeholders with real identity propagation from the frontend.

---

## 8. Logging & Observability
The new `automation_logs` table provides a dedicated audit history for the escalation system:
- **Success Tracking**: All successful Slack notifications are recorded with their 200/201 response codes.
- **Failure Auditing**: Network errors or Slack API rejects are caught and stored with detailed error messages for quick troubleshooting.

---

## 9. Final System Capabilities
OpsPilot AI is now a complete automation and escalation suite:
- **Intent-Driven Routing**: Automatically switches between RAG-based QA and manual ticket escalation.
- **Instant Slack Notifications**: Real-time alerting for operational issues.
- **Dynamic Triage**: Automated priority assignment based on semantic analysis.
- **Audit Trails**: Full database logging of all automation tasks.

---

## 10. Voice Response Optimization (Vapi)
To ensure OpsPilot feels natural over the phone, we implemented an aggressive voice formatting layer:

- **Robotic Phrase Stripping**: Automatically removes filler like "With your request," "You're experiencing an issue," and "Please note that."
- **Action-Specific Templates**: When a ticket is created, the voice response pivots to a concise "Status + Action" format (e.g., "It looks like there's an issue right now. I've created a support ticket for you.").
- **Sentence Cap**: Strictly limits spoken responses to the first 2 sentences to prevent "monologue" behavior.
- **Maintenance Simplification**: Condenses complex scheduling details into brief, speakable phrases.

### Before vs. After
- **Before**: "You're experiencing an issue. With your request. It's possible the dashboard is unavailable due to scheduled maintenance. Maintenance occurs every Sunday at 02:00 UTC and can last up to 15 minutes."
- **After**: "It's possible the dashboard is unavailable. Maintenance is scheduled for early Sunday."

---

## 11. Verification Steps
1. **Tool Body Test**: Use the corrected Vapi body with `{{message}}`.
2. **Backend Logic**: Run `python -m app.scripts.test_voice_formatter` to verify regex and sentence limiting.
3. **End-to-End**: Trigger an "access issue" via Vapi and verify the voice response matches the "After" example above while a ticket is still created in the database.

---

## 12. Conclusion
Phase 5 has successfully bridged the gap between text-based operations and real-time voice assistance, making OpsPilot a multi-modal support powerhouse. The system is no longer an isolated chatbot; it is a connected service capable of notifying the right people at the right time while maintaining a premium, human-like voice interface.
