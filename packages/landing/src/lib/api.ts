import type { Channel, DirectMessage, Message, User } from '@/lib/types';

export interface Bootstrap {
  users: User[];
  channels: Channel[];
  dms: DirectMessage[];
}

export interface NewMessage {
  authorId: string;
  text: string;
}

export type SignalKind = 'offer' | 'answer' | 'ice';

export interface ActiveCall {
  callId: string;
  conversationId: string;
  hostId: string;
  participants: string[];
  createdTs: number;
}

/**
 * Backend base URL. `NEXT_PUBLIC_CHAT_API_URL` wins; in development we default
 * to the Rust server on :8080; otherwise the app runs backend-less (the
 * static Pages deployment) and every call returns `null`/rejects so callers
 * can fall back to seed data.
 */
export const getApiBase = (): string | null => {
  const configured = process.env.NEXT_PUBLIC_CHAT_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  return process.env.NODE_ENV === 'development'
    ? 'http://localhost:8080'
    : null;
};

export const getWsUrl = (userId: string): string | null => {
  const base = getApiBase();
  if (!base) return null;
  const wsBase = base.replace(/^http/, 'ws');
  return `${wsBase}/api/ws?userId=${encodeURIComponent(userId)}`;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getApiBase();
  if (!base) throw new Error('chat backend is not configured');
  const response = await fetch(`${base}/api${path}`, {
    headers: { 'content-type': 'application/json' },
    ...init,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? `request failed: ${response.status}`);
  }
  return (await response.json()) as T;
}

export const fetchBootstrap = (): Promise<Bootstrap> =>
  request<Bootstrap>('/bootstrap');

export const fetchMessages = (
  conversationId: string,
  options: { limit?: number; before?: number } = {}
): Promise<Message[]> => {
  const params = new URLSearchParams();
  if (options.limit) params.set('limit', String(options.limit));
  if (options.before !== undefined)
    params.set('before', String(options.before));
  const query = params.size ? `?${params}` : '';
  return request<Message[]>(
    `/conversations/${conversationId}/messages${query}`
  );
};

export const postMessage = (
  conversationId: string,
  body: NewMessage
): Promise<Message> =>
  request<Message>(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const fetchActiveCall = (
  conversationId: string
): Promise<ActiveCall | null> =>
  request<ActiveCall | null>(`/conversations/${conversationId}/call`);
