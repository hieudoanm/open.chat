import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Message } from '@/lib/types';
import { useChat } from '@/lib/useChat';

const fetchBootstrap = vi.fn();
const fetchMessages = vi.fn();
const postMessage = vi.fn();

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getApiBase: () => 'http://localhost:8080',
    fetchBootstrap: (...args: unknown[]) => fetchBootstrap(...args),
    fetchMessages: (...args: unknown[]) => fetchMessages(...args),
    postMessage: (...args: unknown[]) => postMessage(...args),
  };
});

const backendMessage = (id: string, text: string): Message => ({
  id,
  conversationId: 'c-general',
  authorId: 'u-ana',
  text,
  ts: 1_800_000_000_000,
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useChat backend integration', () => {
  it('loads the backend workspace when reachable', async () => {
    fetchBootstrap.mockResolvedValue({
      users: [
        { id: 'u-me', name: 'You', handle: 'you', color: '#fff' },
        { id: 'u-x', name: 'New Person', handle: 'x', color: '#000' },
      ],
      channels: [
        {
          id: 'c-general',
          name: 'general',
          topic: 'Backend topic',
          isPrivate: false,
        },
      ],
      dms: [],
    });
    fetchMessages.mockImplementation((id: string) =>
      Promise.resolve(
        id === 'c-general' ? [backendMessage('m-b1', 'from api')] : []
      )
    );

    const { result } = renderHook(() => useChat());
    // Seed data renders immediately.
    expect(result.current.online).toBe(false);
    expect(result.current.users).toHaveLength(5);

    await waitFor(() => expect(result.current.online).toBe(true));
    expect(result.current.users.map((u) => u.id)).toEqual(['u-me', 'u-x']);
    expect(result.current.messages['c-general']).toEqual([
      backendMessage('m-b1', 'from api'),
    ]);
  });

  it('keeps seed data when the backend is unreachable', async () => {
    fetchBootstrap.mockRejectedValue(new Error('connection refused'));
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(fetchBootstrap).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.online).toBe(false);
    expect(result.current.users).toHaveLength(5);
  });

  it('posts messages to the API when online and swaps the echo', async () => {
    fetchBootstrap.mockResolvedValue({ users: [], channels: [], dms: [] });
    fetchMessages.mockResolvedValue([]);
    postMessage.mockResolvedValue(backendMessage('m-server', 'server copy'));

    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.online).toBe(true));

    act(() => {
      result.current.sendMessage('c-general', 'hello api');
    });
    expect(postMessage).toHaveBeenCalledWith('c-general', {
      authorId: 'u-me',
      text: 'hello api',
    });
    // Optimistic local echo appears first.
    expect(
      result.current.messages['c-general'].some((m) => m.text === 'hello api')
    ).toBe(true);

    await waitFor(() => {
      const list = result.current.messages['c-general'];
      expect(list.filter((m) => m.text === 'hello api')).toHaveLength(0);
      expect(list.some((m) => m.id === 'm-server')).toBe(true);
    });
  });

  it('keeps the local echo when posting fails', async () => {
    fetchBootstrap.mockResolvedValue({ users: [], channels: [], dms: [] });
    fetchMessages.mockResolvedValue([]);
    postMessage.mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.online).toBe(true));

    act(() => {
      result.current.sendMessage('c-general', 'still here');
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      result.current.messages['c-general'].some((m) => m.text === 'still here')
    ).toBe(true);
  });
  it('uses an empty message list when one conversation fetch fails', async () => {
    fetchBootstrap.mockResolvedValue({
      users: [],
      channels: [
        {
          id: 'c-general',
          name: 'general',
          topic: 'Backend topic',
          isPrivate: false,
        },
      ],
      dms: [],
    });
    fetchMessages.mockRejectedValue(new Error('message fetch failed'));

    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.online).toBe(true));
    expect(result.current.messages['c-general']).toEqual([]);
  });
});
