# OpsPilot AI Frontend (Phase 4)

This is the Next.js frontend for the OpsPilot AI support agent. It provides a modern, responsive chat interface with multi-step orchestration support (QA + Tickets).

## Features
- **Modern Chat UI**: Polished, professional aesthetic using Tailwind CSS.
- **Intent-Aware Rendering**: Custom cards for QA results, support tickets, and clarifications.
- **Session Continuity**: Persistent `session_id` using localStorage to maintain short-term memory context.
- **RAG Citations**: Collapsible section for viewing supporting document chunks.
- **Suggested Actions**: Quick-starts for common user queries.
- **Responsive Design**: Works on mobile and desktop.

## Project Structure
- `src/components/`: Modular React components (ChatWindow, MessageBubble, ResponseCard, etc.)
- `src/lib/`: API clients and session management.
- `src/types.ts`: TypeScript interfaces matching backend response shapes.

## Getting Started

### 1. Configure the Backend URL
Create a `.env.local` file in this directory and specify your backend URL:
```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```
*(Defaults to http://localhost:8000 if not set)*

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server
```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## How it Works
1. **Session management**: Upon first visit, a unique `session_id` is generated and saved to `localStorage`.
2. **API Flow**: Every message sent by the user is bundled with this `session_id` and sent to the backend `/agent/handle` endpoint.
3. **Response Handling**: The frontend parses the `action` field returned by the backend:
   - `qa`: Renders the answer + citations.
   - `ticket`: Renders a ticket confirmation block.
   - `qa_and_ticket`: Renders both documentation and ticket info.
   - `clarify`: Renders a prompt for more information.
4. **History Persistence**: Chat history is kept in `sessionStorage` for the duration of the browser session.
