# OpsPilot AI 🚀

OpsPilot AI is a production-style operational assistant that bridges the gap between AI-driven communication and backend automation. Featuring a sophisticated Voice AI interface and a deterministic intent engine, it enables users to resolve technical issues, manage support tickets, and automate workflows through natural conversation.

## 🌟 Key Features
- **🎙 Voice AI Assistant**: Real-time, low-latency voice interaction powered by Vapi.
- **⚙ Backend Automation**: Direct integration with FastAPI to perform database operations and trigger external webhooks.
- **🧠 Deterministic Intent Engine**: High-accuracy local classification for greetings, troubleshooting, and escalation.
- **🎫 Automated Ticket System**: Intelligent detection of critical issues resulting in automatic support ticket generation.
- **🔄 Hybrid Failure Handling**: Advanced logic to detect when standard self-service flows fail, triggering immediate escalation.
- **💬 Premium Chat UI**: A sleek, dark-themed Next.js interface with real-time state visualization and voice feedback.
- **📢 Slack Notifications**: Automated incident escalation to Slack channels via n8n workflows.
- **🔐 Authentication System**: Secure login/signup with role-based routing for User/Admin.
- **🎛 Interactive Voice UI**: Compact voice controls with real-time status and end-call management.
- **🧾 Voice Ticket Feedback**: Visual confirmation when voice-created tickets are generated.




## 🧠 Intent Engine
OpsPilot uses a **deterministic, rule-based classifier** to ensure reliability and speed. Unlike stochastic LLM-based classification, this approach provides:
- **Predictable Behavior**: Consistent mapping of phrases to actions.
- **Fast Responses**: Zero-latency local processing.
- **Reduced Hallucination**: Prevents the assistant from making up backend capabilities.
- **Easy Debugging**: Transparent logic for troubleshooting intent drift.

### Supported Intents:
- `greeting`: General assistance and welcoming.
- `password_reset`: Step-by-step guidance for account recovery.
- `dashboard_issue`: Troubleshooting UI and performance bottlenecks.
- `password_reset_failed`: **Hybrid Intent** that triggers automatic ticket creation and Slack escalation.
- `unknown`: Graceful clarification requests for ambiguous queries.

## 🛠 Tech Stack
- **Frontend**: Next.js, TypeScript, Tailwind CSS, Lucide React.
- **Backend**: FastAPI (Python 3.10+), SQLAlchemy, Pydantic.
- **Voice**: Vapi SDK & Tool Integration.
- **Database**: PostgreSQL (via SQLAlchemy).
- **Automation**: n8n Webhook Integration.

## 🏗 System Architecture
The system follows a high-performance, tool-oriented architecture:
1. **User Interaction**: User speaks or types an issue in the frontend.
2. **Orchestration**: Vapi (for voice) or the internal router (for text) identifies the intent.
3. **Tool Execution**: The backend executes specific services based on the intent (e.g., `TicketService`).
4. **Escalation**: For critical issues, an asynchronous call is made to an **n8n webhook**, which notifies **Slack**.
5. **Contextual Response**: A concise, clean response is generated and sent back to the user via speech synthesis or chat bubble.

## 📂 Project Structure
```text
opspilot-ai/
├── app/                # Backend FastAPI Application
│   ├── api/            # API Routes & Endpoints
│   ├── core/           # Configuration & Security
│   ├── models/         # Database Models
│   ├── schemas/        # Pydantic Validation Schemas
│   └── services/       # Business Logic & Intent Engine
├── frontend/           # Next.js Application
├── docs/               # Technical Documentation & Reports
└── scripts/            # Utility & Setup Scripts
```

## 🔐 Environment Note
- Never commit `.env` or `.env.local` files.
- Backend uses root `.env`.
- Frontend uses `frontend/.env.local`.
- Use public Vapi key only in frontend.
- Keep private keys server-side only.

## 🚀 Setup Instructions

### 🐳 Docker Deployment (Recommended)
```bash
docker-compose up --build
```
This spins up PostgreSQL, the FastAPI backend, and the Next.js frontend automatically.

### 🐍 Manual Backend Setup
1. **Environment**: Create a `.env` file in the **project root**.
   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/opspilot
   SECRET_KEY=your_secret_key
   N8N_TICKET_WEBHOOK_URL=your_n8n_webhook_url
   ```
2. **Installation**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # venv\Scripts\activate on Windows
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

### 💻 Manual Frontend Setup
1. **Environment**: Create a `.env.local` file in the **frontend/** directory.
   ```env
   NEXT_PUBLIC_VAPI_PUBLIC_KEY=your_vapi_public_key
   NEXT_PUBLIC_VAPI_ASSISTANT_ID=your_assistant_id
   ```
2. **Installation**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### 🔗 n8n & Slack Integration
OpsPilot uses **visual workflow automation via n8n** to manage its **Webhook → Slack notification pipeline**. The **Executions tab can be used to verify successful/failed automation runs**.

1. **Host n8n**: `docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n n8nio/n8n`
2. **Workflow**: Create a POST Webhook node in n8n and connect it to a Slack node.
3. **Connect**: Update `N8N_TICKET_WEBHOOK_URL` in your root `.env`.

## ⚡ Quick Demo
1. Run backend and frontend
2. Start n8n and publish the workflow
3. Click "Voice Mode"
4. Say: "My dashboard is not working"
5. Observe:
   - voice response
   - support ticket creation
   - optional UI ticket confirmation
   - Slack notification
   - n8n execution log

## 📡 API Endpoints

### Voice Handler
`POST /api/v1/voice/handle`
**Request:**
```json
{
  "message": "My dashboard is not working",
  "session_id": "abc-123",
  "user_email": "user@example.com"
}
```
**Response:**
```json
{
  "answer": "I understand you're having dashboard issues. I've created a support ticket for our team to investigate.",
  "session_id": "abc-123",
  "action": "ticket",
  "ticket": {
    "id": 123,
    "status": "OPEN",
    "priority": "HIGH",
    "user_query": "My dashboard is not working"
  }
}
```

*Note: `ticket` is `null` when no ticket is created.*

### Other Core Endpoints
- `POST /api/v1/agent/handle`: Primary text-based RAG orchestration.
- `GET /api/v1/tickets`: Retrieve support ticket history.
- `GET /api/v1/dashboard/stats`: Fetch real-time operational metrics.

## ⚠️ Limitations & Notes
- **Rule-Based Engine**: Intent classification is currently deterministic/rule-based rather than ML-based. While highly reliable for the supported scope, it requires manual updates for new phrases.
- **Voice Hardware**: Voice interaction performance is dependent on the browser's microphone permissions and Vapi service availability.
- **Networking**: Local development uses `localhost`. For external access (e.g., Vapi webhooks), an `ngrok` tunnel is required.
- **Security**: This version is built for demonstration. Production deployment requires stronger authentication hardening and CORS restriction.

## 👤 Author
**Abdullah Iftikhar**  
*Data Scientist*

---
*Built with ❤️ for the future of AI Operations.*
