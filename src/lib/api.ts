const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

// Auth
export interface User {
  id: string;
  email: string;
  name: string | null;
}

interface AuthResponse {
  user: User;
  token: string;
}

export async function register(email: string, password: string, name?: string): Promise<AuthResponse> {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getMe(): Promise<{ user: User }> {
  return request('/auth/me');
}

// Sessions
export interface SessionMeta {
  id: string;
  title: string;
  theme: string;
  createdAt: string;
  updatedAt: string;
}

export interface SessionData {
  id: string;
  title: string;
  nodes: unknown[];
  edges: unknown[];
  theme: string;
  viewport: { x: number; y: number; zoom: number };
  edgeCounter: number;
  showOrder: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function listSessions(): Promise<{ sessions: SessionMeta[] }> {
  return request('/sessions');
}

export async function createSession(title?: string): Promise<{ session: SessionData }> {
  return request('/sessions', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function getSession(id: string): Promise<{ session: SessionData }> {
  return request(`/sessions/${id}`);
}

export async function updateSession(
  id: string,
  data: Partial<{
    title: string;
    nodes: unknown[];
    edges: unknown[];
    theme: string;
    viewport: { x: number; y: number; zoom: number };
    edgeCounter: number;
    showOrder: boolean;
  }>
): Promise<{ session: SessionData }> {
  return request(`/sessions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSession(id: string): Promise<{ success: boolean }> {
  return request(`/sessions/${id}`, { method: 'DELETE' });
}
