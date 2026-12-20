import { afterEach, describe, expect, it, vi } from 'vitest';
import { SignalingClient, type ServerMessage } from '@/lib/signaling';

class FakeWebSocket {
  static OPEN = 1;
  static instances: FakeWebSocket[] = [];
  readyState = FakeWebSocket.OPEN;
  sent: string[] = [];
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = 3;
  }

  emit(message: ServerMessage) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  FakeWebSocket.instances = [];
});

const setup = () => {
  vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', 'http://localhost:8080');
  vi.stubGlobal('WebSocket', FakeWebSocket);
  return new SignalingClient('u-me');
};

describe('SignalingClient', () => {
  it('connects to the ws url with the userId query', () => {
    const client = setup();
    client.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0].url).toBe(
      'ws://localhost:8080/api/ws?userId=u-me'
    );
    expect(client.connected).toBe(true);
  });

  it('does not connect twice or without a backend', () => {
    const client = setup();
    client.connect();
    client.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);

    vi.unstubAllEnvs();
    vi.stubEnv('NEXT_PUBLIC_CHAT_API_URL', '');
    const offline = new SignalingClient('u-me');
    offline.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(offline.connected).toBe(false);
  });

  it('sends typed client messages as JSON', () => {
    const client = setup();
    client.connect();
    const socket = FakeWebSocket.instances[0];
    client.join('c-general');
    client.callStart('c-general');
    client.signal('call-1', 'offer', { sdp: 'x' }, 'u-ana');
    client.callLeave('call-1');
    const sent = socket.sent.map((frame) => JSON.parse(frame));
    expect(sent).toEqual([
      { type: 'join', conversationId: 'c-general' },
      { type: 'callStart', conversationId: 'c-general' },
      {
        type: 'signal',
        callId: 'call-1',
        to: 'u-ana',
        kind: 'offer',
        payload: { sdp: 'x' },
      },
      { type: 'callLeave', callId: 'call-1' },
    ]);
  });

  it('drops sends while disconnected', () => {
    const client = setup();
    client.join('c-general'); // never connected
    client.connect();
    const socket = FakeWebSocket.instances[0];
    expect(socket.sent).toHaveLength(0);
  });

  it('dispatches server messages to handlers and unsubscribes', () => {
    const client = setup();
    client.connect();
    const socket = FakeWebSocket.instances[0];
    const seen: ServerMessage[] = [];
    const off = client.onMessage((m) => seen.push(m));
    socket.emit({ type: 'joined', conversationId: 'c-general' });
    socket.emit({ type: 'callEnded', callId: 'call-1' });
    expect(seen).toEqual([
      { type: 'joined', conversationId: 'c-general' },
      { type: 'callEnded', callId: 'call-1' },
    ]);
    off();
    socket.emit({ type: 'callEnded', callId: 'call-2' });
    expect(seen).toHaveLength(2);
  });

  it('ignores malformed frames', () => {
    const client = setup();
    client.connect();
    const socket = FakeWebSocket.instances[0];
    const handler = vi.fn();
    client.onMessage(handler);
    socket.onmessage?.({ data: 'not json' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('close() shuts the socket and clears state', () => {
    const client = setup();
    client.connect();
    const socket = FakeWebSocket.instances[0];
    client.close();
    expect(socket.readyState).toBe(3);
    expect(client.connected).toBe(false);
  });
});
