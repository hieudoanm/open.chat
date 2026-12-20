import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServerMessage } from '@/lib/signaling';
import { useCall } from '@/lib/useCall';

// -- mocks -----------------------------------------------------------------

interface FakeClient {
  userId: string;
  handlers: Set<(m: ServerMessage) => void>;
  sent: unknown[];
  connected: boolean;
  connect: () => void;
  close: () => void;
  send: (m: unknown) => void;
  join: (id: string) => void;
  leave: (id: string) => void;
  callStart: (id: string) => void;
  callJoin: (id: string) => void;
  callLeave: (id: string) => void;
  signal: (...args: unknown[]) => void;
  onMessage: (h: (m: ServerMessage) => void) => () => void;
  emit: (m: ServerMessage) => void;
}

const clients: FakeClient[] = [];

vi.mock('@/lib/signaling', () => ({
  SignalingClient: class {
    handlers = new Set<(m: ServerMessage) => void>();
    sent: unknown[] = [];
    connected = true;
    constructor(public userId: string) {
      clients.push(this as unknown as FakeClient);
    }
    connect() {}
    close() {}
    send(m: unknown) {
      this.sent.push(m);
    }
    join(id: string) {
      this.sent.push({ type: 'join', conversationId: id });
    }
    leave(id: string) {
      this.sent.push({ type: 'leave', conversationId: id });
    }
    callStart(id: string) {
      this.sent.push({ type: 'callStart', conversationId: id });
    }
    callJoin(id: string) {
      this.sent.push({ type: 'callJoin', callId: id });
    }
    callLeave(id: string) {
      this.sent.push({ type: 'callLeave', callId: id });
    }
    signal(...args: unknown[]) {
      this.sent.push({ type: 'signal', args });
    }
    onMessage(h: (m: ServerMessage) => void) {
      this.handlers.add(h);
      return () => this.handlers.delete(h);
    }
    emit(m: ServerMessage) {
      this.handlers.forEach((h) => h(m));
    }
  },
}));

const meshInstances: {
  offers: string[];
  removed: string[];
  closed: boolean;
  offerTo: (u: string) => Promise<void>;
  handleSignal: () => Promise<void>;
  remove: (u: string) => void;
  closeAll: () => void;
}[] = [];

vi.mock('@/lib/webrtc', () => ({
  MeshManager: class {
    offers: string[] = [];
    removed: string[] = [];
    closed = false;
    constructor(..._args: unknown[]) {
      meshInstances.push(this as never);
    }
    offerTo(u: string) {
      this.offers.push(u);
      return Promise.resolve();
    }
    handleSignal() {
      return Promise.resolve();
    }
    remove(u: string) {
      this.removed.push(u);
    }
    closeAll() {
      this.closed = true;
    }
  },
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getApiBase: () => 'http://localhost:8080',
    getWsUrl: () => 'ws://localhost:8080/api/ws?userId=u-me',
  };
});

// -- helpers ---------------------------------------------------------------

const fakeTrack = { kind: 'audio', enabled: true, stop: vi.fn() };
const fakeStream = {
  getTracks: () => [fakeTrack],
  getAudioTracks: () => [fakeTrack],
  getVideoTracks: () => [],
} as unknown as MediaStream;

const lastClient = () => clients[clients.length - 1];

beforeEach(() => {
  clients.length = 0;
  meshInstances.length = 0;
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    configurable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useCall', () => {
  it('is available when a backend is configured', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    expect(result.current.available).toBe(true);
    // Subscribes to the active conversation.
    expect(lastClient().sent).toContainEqual({
      type: 'join',
      conversationId: 'c-general',
    });
  });

  it('startCall → callStarted activates the call', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));

    await act(async () => {
      await result.current.startCall();
    });
    expect(lastClient().sent).toContainEqual({
      type: 'callStart',
      conversationId: 'c-general',
    });
    expect(result.current.localStream).toBe(fakeStream);

    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });
    expect(result.current.call).toEqual({
      callId: 'call-1',
      conversationId: 'c-general',
      participants: ['u-me'],
    });
    expect(meshInstances).toHaveLength(1);
  });

  it('surfaces an incoming call and joins it', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));

    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-9',
        conversationId: 'c-general',
        by: 'u-ana',
      });
    });
    expect(result.current.incoming).toEqual({
      callId: 'call-9',
      by: 'u-ana',
      conversationId: 'c-general',
    });

    await act(async () => {
      await result.current.joinCall();
    });
    expect(lastClient().sent).toContainEqual({
      type: 'callJoin',
      callId: 'call-9',
    });

    act(() => {
      lastClient().emit({
        type: 'callJoined',
        callId: 'call-9',
        userId: 'u-me',
        participants: ['u-ana', 'u-me'],
      });
    });
    expect(result.current.call?.callId).toBe('call-9');
    expect(result.current.call?.participants).toEqual(['u-ana', 'u-me']);
  });

  it('offers to participants who join an active call', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });

    act(() => {
      lastClient().emit({
        type: 'callJoined',
        callId: 'call-1',
        userId: 'u-ana',
        participants: ['u-ana', 'u-me'],
      });
    });
    expect(result.current.call?.participants).toContain('u-ana');
    expect(meshInstances[0].offers).toContain('u-ana');
  });

  it('leaveCall sends callLeave and tears down', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });
    act(() => result.current.leaveCall());
    expect(lastClient().sent).toContainEqual({
      type: 'callLeave',
      callId: 'call-1',
    });
    expect(result.current.call).toBeNull();
    expect(result.current.localStream).toBeNull();
  });

  it('callEnded clears local call state', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });
    expect(result.current.call).not.toBeNull();
    act(() => {
      lastClient().emit({ type: 'callEnded', callId: 'call-1' });
    });
    expect(result.current.call).toBeNull();
  });

  it('toggleMute flips audio track state', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => result.current.toggleMute());
    expect(result.current.muted).toBe(true);
    expect(fakeTrack.enabled).toBe(false);
    act(() => result.current.toggleMute());
    expect(result.current.muted).toBe(false);
  });

  it('toggleVideo is a no-op without video tracks', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => result.current.toggleVideo());
    expect(result.current.videoEnabled).toBe(true);
  });

  it('joinCall without an incoming call does nothing', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.joinCall();
    });
    expect(lastClient().sent).not.toContainEqual(
      expect.objectContaining({ type: 'callJoin' })
    );
  });

  it('dismissIncoming clears the prompt', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-2',
        conversationId: 'c-general',
        by: 'u-ben',
      });
    });
    expect(result.current.incoming).not.toBeNull();
    act(() => result.current.dismissIncoming());
    expect(result.current.incoming).toBeNull();
  });

  it('callLeft removes the participant and closes their peer', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });
    act(() => {
      lastClient().emit({
        type: 'callJoined',
        callId: 'call-1',
        userId: 'u-ana',
        participants: ['u-ana', 'u-me'],
      });
    });
    act(() => {
      lastClient().emit({
        type: 'callLeft',
        callId: 'call-1',
        userId: 'u-ana',
      });
    });
    expect(result.current.call?.participants).toEqual(['u-me']);
    expect(meshInstances[0].removed).toContain('u-ana');
  });

  it('ignores signals for calls I am not in', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    act(() => {
      lastClient().emit({
        type: 'signal',
        callId: 'other-call',
        from: 'u-ana',
        kind: 'offer',
        payload: {},
      });
    });
    expect(result.current.call).toBeNull();
    expect(meshInstances).toHaveLength(0);
  });

  it('ignores incoming calls from other conversations', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-x',
        conversationId: 'c-random',
        by: 'u-ana',
      });
    });
    expect(result.current.incoming).toBeNull();
  });

  it('startCall is a no-op while already in a call', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    await act(async () => {
      await result.current.startCall();
    });
    act(() => {
      lastClient().emit({
        type: 'callStarted',
        callId: 'call-1',
        conversationId: 'c-general',
        by: 'u-me',
      });
    });
    const before = lastClient().sent.length;
    await act(async () => {
      await result.current.startCall();
    });
    expect(lastClient().sent.length).toBe(before);
  });

  it('still starts the call when media is denied', async () => {
    const { result } = renderHook(() => useCall('c-general'));
    await waitFor(() => expect(clients).toHaveLength(1));
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(
      new Error('denied')
    );
    await act(async () => {
      await result.current.startCall();
    });
    expect(result.current.localStream).toBeNull();
    expect(lastClient().sent).toContainEqual({
      type: 'callStart',
      conversationId: 'c-general',
    });
  });

  it('resubscribes when the conversation changes', async () => {
    const { result, rerender } = renderHook(({ conv }) => useCall(conv), {
      initialProps: { conv: 'c-general' },
    });
    await waitFor(() => expect(clients).toHaveLength(1));
    rerender({ conv: 'c-random' });
    await waitFor(() => {
      const sent = lastClient().sent as {
        type: string;
        conversationId?: string;
      }[];
      expect(sent).toContainEqual({
        type: 'leave',
        conversationId: 'c-general',
      });
      expect(sent).toContainEqual({ type: 'join', conversationId: 'c-random' });
    });
  });
});
