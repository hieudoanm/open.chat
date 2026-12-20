import { getWsUrl, type SignalKind } from '@/lib/api';

export type ClientMessage =
  | { type: 'join'; conversationId: string }
  | { type: 'leave'; conversationId: string }
  | { type: 'callStart'; conversationId: string }
  | { type: 'callJoin'; callId: string }
  | { type: 'callLeave'; callId: string }
  | {
      type: 'signal';
      callId: string;
      to?: string;
      kind: SignalKind;
      payload: unknown;
    };

export type ServerMessage =
  | { type: 'error'; message: string }
  | { type: 'joined'; conversationId: string }
  | {
      type: 'callStarted';
      callId: string;
      conversationId: string;
      by: string;
    }
  | {
      type: 'callJoined';
      callId: string;
      userId: string;
      participants: string[];
    }
  | { type: 'callLeft'; callId: string; userId: string }
  | { type: 'callEnded'; callId: string }
  | {
      type: 'signal';
      callId: string;
      from: string;
      to?: string;
      kind: SignalKind;
      payload: unknown;
    };

export type MessageHandler = (message: ServerMessage) => void;

/** Thin wrapper around the `/api/ws` signaling socket. */
export class SignalingClient {
  private socket: WebSocket | null = null;
  private handlers = new Set<MessageHandler>();
  private readonly userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  get connected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  connect(): void {
    const url = getWsUrl(this.userId);
    if (!url || this.socket) return;
    const socket = new WebSocket(url);
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data as string) as ServerMessage;
        for (const handler of this.handlers) handler(message);
      } catch {
        // Ignore malformed frames.
      }
    };
    this.socket = socket;
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
  }

  send(message: ClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    }
  }

  join(conversationId: string): void {
    this.send({ type: 'join', conversationId });
  }

  leave(conversationId: string): void {
    this.send({ type: 'leave', conversationId });
  }

  callStart(conversationId: string): void {
    this.send({ type: 'callStart', conversationId });
  }

  callJoin(callId: string): void {
    this.send({ type: 'callJoin', callId });
  }

  callLeave(callId: string): void {
    this.send({ type: 'callLeave', callId });
  }

  signal(
    callId: string,
    kind: SignalKind,
    payload: unknown,
    to?: string
  ): void {
    this.send({ type: 'signal', callId, to, kind, payload });
  }

  onMessage(handler: MessageHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }
}
