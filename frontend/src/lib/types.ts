export type ActionType = 'qa' | 'ticket' | 'qa_and_ticket' | 'clarify';
export type IntentType = 'question' | 'issue' | 'unknown' | 'hybrid';

export interface TicketResult {
  ticket_id: string;
  status: string;
  priority: string;
}

export interface QAResult {
  query: string;
  answer: string;
  supporting_chunks: {
    text: string;
    score: number;
    metadata?: any;
  }[];
}

export interface AgentResponseData {
  intent: IntentType;
  action: ActionType;
  message: string;
  session_id: string;
  data?: {
    qa_result?: QAResult;
    ticket_result?: TicketResult;
  };
}

export interface APIResponse<T> {
  status: 'success' | 'error';
  message: string;
  data: T;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: 'qa' | 'ticket' | 'clarify' | 'qa_and_ticket';
  data?: AgentResponseData;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  created_at: number;
  updated_at: number;
}
export interface Ticket {
  id: number;
  user_query: string;
  user_email: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

export interface AutomationLog {
  id: number;
  event_type: string;
  issue: string;
  user_email?: string;
  priority: string;
  target: string;
  status: string;
  response_code?: number;
  error_message?: string;
  created_at: string;
}

export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  high_priority_alerts: number;
  automation_failures: number;
  health_status: 'Healthy' | 'Warning' | 'Critical';
  last_updated: string;
}
