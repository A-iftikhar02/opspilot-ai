import { AgentResponseData, APIResponse, Ticket, AutomationLog, DashboardSummary } from './types';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (typeof window !== 'undefined') {
    const storedUser = localStorage.getItem('opspilot_user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user.token) {
          headers['Authorization'] = `Bearer ${user.token}`;
        }
      } catch (e) {
        console.error("Auth header parse error", e);
      }
    }
  }
  
  return headers;
}

export async function handleAgentQuery(
  query: string,
  sessionId: string,
  userEmail?: string
): Promise<AgentResponseData> {
  const response = await fetch(`${BACKEND_URL}/api/v1/agent/handle`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      query,
      session_id: sessionId,
      user_email: userEmail,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to communicate with AI Agent');
  }

  const result: APIResponse<AgentResponseData> = await response.json();
  return result.data;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await fetch(`${BACKEND_URL}/api/v1/dashboard/summary`, {
    headers: getHeaders()
  });
  if (!response.ok) throw new Error('Failed to fetch dashboard summary');
  const result: APIResponse<DashboardSummary> = await response.json();
  return result.data;
}

export async function getTickets(status?: string, priority?: string): Promise<Ticket[]> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (priority) params.append('priority', priority);
  
  const response = await fetch(`${BACKEND_URL}/api/v1/tickets/?${params.toString()}`, {
    headers: getHeaders()
  });
  if (!response.ok) throw new Error('Failed to fetch tickets');
  const result: APIResponse<Ticket[]> = await response.json();
  return result.data;
}

export async function getAutomationLogs(status?: string, priority?: string): Promise<AutomationLog[]> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (priority) params.append('priority', priority);
  
  const response = await fetch(`${BACKEND_URL}/api/v1/automation-logs/?${params.toString()}`, {
    headers: getHeaders()
  });
  if (!response.ok) throw new Error('Failed to fetch automation logs');
  const result: APIResponse<AutomationLog[]> = await response.json();
  return result.data;
}
