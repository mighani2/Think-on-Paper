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

// Billing
export async function getUsage(): Promise<{ used: number; limit: number; tier: string }> {
  return request('/billing/usage');
}

export async function createCheckoutSession(): Promise<{ url: string }> {
  return request('/billing/checkout', { method: 'POST' });
}

export async function createPortalSession(): Promise<{ url: string }> {
  return request('/billing/portal', { method: 'POST' });
}

// Telemetry (fire-and-forget)
export function logTelemetryEvent(
  eventType: string,
  sessionId: string,
  metadata: Record<string, unknown> = {}
): void {
  const token = getToken();
  fetch(`${API_BASE}/telemetry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ eventType, sessionId, metadata }),
  }).catch(() => { /* fire-and-forget */ });
}

// Advisors
import type { Advisor } from '../types/advisor';

export async function fetchAdvisors(): Promise<Advisor[]> {
  const data = await request<{ advisors: Advisor[] }>('/ai/advisors');
  return data.advisors;
}

// Scan suggestion type
export interface ScanSuggestion {
  source: string;
  target: string;
  label: string;
  rationale: string;
}

/**
 * Stream an AI ask request via SSE. Returns an AbortController for cancellation.
 * Uses fetch (not the request helper) since we need streaming access.
 */
export function streamAsk(
  graph: { nodes: unknown[]; edges: unknown[] },
  advisorId: string,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void
): AbortController {
  const controller = new AbortController();
  const token = getToken();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/ai/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ graph, advisorId }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        onError(body.error || `Request failed: ${res.status}`);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') {
            onDone();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              onError(parsed.error.message || 'Unknown error');
              return;
            }
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) onChunk(content);
          } catch {
            /* skip malformed SSE lines */
          }
        }
      }
      onDone();
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;
      onError((err as Error).message || 'Network error');
    }
  })();

  return controller;
}

/**
 * Request ghost edge scan suggestions. Non-streaming — collects full JSON response.
 * Returns AbortController for cancellation.
 */
export function streamScan(
  graph: { nodes: unknown[]; edges: unknown[] },
  advisorId: string,
  onSuccess: (suggestions: ScanSuggestion[]) => void,
  onError: (error: string) => void,
  sessionId?: string
): AbortController {
  const controller = new AbortController();
  const token = getToken();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/ai/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ graph, advisorId, ...(sessionId ? { sessionId } : {}) }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        onError(body.error || `Request failed: ${res.status}`);
        return;
      }

      const data = await res.json();
      onSuccess(data.suggestions || []);
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;
      onError((err as Error).message || 'Network error');
    }
  })();

  return controller;
}

// Text-to-Graph types
export interface TextToGraphNode {
  id: string;
  label: string;
  notes?: string;
  color?: string;
  groupId?: string;
}

export interface TextToGraphEdge {
  source: string;
  target: string;
  label: string;
  direction?: 'forward' | 'reverse' | 'both';
}

export interface TextToGraphGroup {
  id: string;
  label: string;
  color?: string;
}

export interface TextToGraphResponse {
  graph: {
    nodes: TextToGraphNode[];
    edges: TextToGraphEdge[];
    groups?: TextToGraphGroup[];
  };
}

/**
 * Request text-to-graph extraction. Non-streaming — returns full JSON.
 * Returns AbortController for cancellation.
 */
export function requestTextToGraph(
  text: string,
  complexity: number,
  onSuccess: (response: TextToGraphResponse) => void,
  onError: (error: string) => void,
  sessionId?: string,
): AbortController {
  const controller = new AbortController();
  const token = getToken();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/ai/text-to-graph`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text, complexity, ...(sessionId ? { sessionId } : {}) }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        onError(body.error || `Request failed: ${res.status}`);
        return;
      }

      const data = await res.json();
      if (data.error) {
        onError(data.error);
        return;
      }
      onSuccess(data as TextToGraphResponse);
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;
      onError((err as Error).message || 'Network error');
    }
  })();

  return controller;
}

/**
 * Stream a provocation question via SSE. Identical pattern to streamAsk.
 * Returns AbortController for cancellation.
 */
export function streamProvoke(
  graph: { nodes: unknown[]; edges: unknown[] },
  advisorId: string,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void
): AbortController {
  const controller = new AbortController();
  const token = getToken();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/ai/provoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ graph, advisorId }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        onError(body.error || `Request failed: ${res.status}`);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') {
            onDone();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              onError(parsed.error.message || 'Unknown error');
              return;
            }
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) onChunk(content);
          } catch {
            /* skip malformed SSE lines */
          }
        }
      }
      onDone();
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;
      onError((err as Error).message || 'Network error');
    }
  })();

  return controller;
}
