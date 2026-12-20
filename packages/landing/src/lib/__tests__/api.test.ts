import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchActiveCall,
  fetchBootstrap,
  fetchMessages,
  getApiBase,
  getWsUrl,
  postMessage,
} from '@/lib/api';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('getApiBase / getWsUrl', () => {
  it('returns null without configuration outside development', () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', '');
    // NODE_ENV is 'test' under vitest — no implicit backend.
    expect(getApiBase()).toBeNull();
    expect(getWsUrl('u-me')).toBeNull();
  });

  it('honours NEXT_PUBLIC_CHAT_API_URL', () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'https://chat.example.com/');
    expect(getApiBase()).toBe('https://chat.example.com');
    expect(getWsUrl('u me')).toBe(
      'wss://chat.example.com/api/ws?userId=u%20me'
    );
  });
});

const stubFetch = (body: unknown, ok = true, status = 200) => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('api client', () => {
  it('fetchBootstrap hits /api/bootstrap', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    const fetchMock = stubFetch({ users: [], channels: [], dms: [] });
    const result = await fetchBootstrap();
    expect(result.users).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/bootstrap',
      expect.objectContaining({
        headers: { 'content-type': 'application/json' },
      })
    );
  });

  it('fetchMessages builds query params', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    const fetchMock = stubFetch([]);
    await fetchMessages('c-general', { limit: 50, before: 123 });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://localhost:8080/api/conversations/c-general/messages?limit=50&before=123'
    );
    await fetchMessages('c-random');
    expect(fetchMock.mock.calls[1][0]).toBe(
      'http://localhost:8080/api/conversations/c-random/messages'
    );
  });

  it('postMessage sends JSON body', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    const fetchMock = stubFetch({ id: 'm-1' });
    const result = await postMessage('c-general', {
      authorId: 'u-me',
      text: 'hi',
    });
    expect(result.id).toBe('m-1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'http://localhost:8080/api/conversations/c-general/messages'
    );
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ authorId: 'u-me', text: 'hi' });
  });

  it('fetchActiveCall returns the snapshot or null', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    stubFetch({ callId: 'call-1' });
    await expect(fetchActiveCall('c-general')).resolves.toEqual({
      callId: 'call-1',
    });
    stubFetch(null);
    await expect(fetchActiveCall('c-general')).resolves.toBeNull();
  });

  it('surfaces the server error shape', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    stubFetch({ error: 'conversation not found: nope' }, false, 404);
    await expect(fetchMessages('nope')).rejects.toThrow(
      'conversation not found: nope'
    );
  });

  it('falls back to the status code when the error body is empty', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('no body')),
      })
    );
    await expect(fetchBootstrap()).rejects.toThrow('request failed: 500');
  });

  it('rejects when no backend is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', '');
    await expect(fetchBootstrap()).rejects.toThrow('not configured');
  });
});
