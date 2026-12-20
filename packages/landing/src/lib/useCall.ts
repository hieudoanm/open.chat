'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ME_ID } from '@/data/workspace';
import { getApiBase, getWsUrl } from '@/lib/api';
import { SignalingClient, type ServerMessage } from '@/lib/signaling';
import { MeshManager, type SignalPayload } from '@/lib/webrtc';

export interface ActiveCallInfo {
  callId: string;
  conversationId: string;
  participants: string[];
}

export interface IncomingCall {
  callId: string;
  by: string;
  conversationId: string;
}

export interface CallState {
  /** True when a backend is configured (signaling can connect). */
  available: boolean;
  /** Call I am currently in, if any. */
  call: ActiveCallInfo | null;
  /** Call someone else started in the active conversation. */
  incoming: IncomingCall | null;
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  muted: boolean;
  videoEnabled: boolean;
  startCall: () => Promise<void>;
  joinCall: () => Promise<void>;
  dismissIncoming: () => void;
  leaveCall: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
}

interface PendingAction {
  action: 'start' | 'join';
  conversationId: string;
}

const acquireMedia = async (): Promise<MediaStream | null> => {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
  } catch {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return null;
    }
  }
};

const stopStream = (stream: MediaStream | null) => {
  stream?.getTracks().forEach((track) => track.stop());
};

/**
 * Call state for the active conversation: signaling socket lifecycle,
 * call roster, local/remote media, and mesh peer connections. Everything is
 * inert when no backend is configured.
 */
export const useCall = (conversationId: string): CallState => {
  const [call, setCall] = useState<ActiveCallInfo | null>(null);
  const [incoming, setIncoming] = useState<IncomingCall | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<
    Record<string, MediaStream>
  >({});
  const [muted, setMuted] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const clientRef = useRef<SignalingClient | null>(null);
  const meshRef = useRef<MeshManager | null>(null);
  const callRef = useRef<ActiveCallInfo | null>(null);
  const incomingRef = useRef<IncomingCall | null>(null);
  const conversationRef = useRef(conversationId);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingRef = useRef<PendingAction | null>(null);

  // Mirror state into refs for the socket/message handlers (refs may not be
  // written during render).
  useEffect(() => {
    conversationRef.current = conversationId;
    callRef.current = call;
    incomingRef.current = incoming;
    localStreamRef.current = localStream;
  });

  const ensureMesh = useCallback(() => {
    const client = clientRef.current;
    if (!client || meshRef.current) return;
    meshRef.current = new MeshManager(
      (to, kind, payload) => {
        const current = callRef.current;
        if (current) client.signal(current.callId, kind, payload, to);
      },
      () => localStreamRef.current,
      (userId, stream) => {
        setRemoteStreams((prev) => {
          const next = { ...prev };
          if (stream) next[userId] = stream;
          else delete next[userId];
          return next;
        });
      }
    );
  }, []);

  const teardownCall = useCallback(() => {
    meshRef.current?.closeAll();
    meshRef.current = null;
    stopStream(localStreamRef.current);
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
    setCall(null);
    callRef.current = null;
    pendingRef.current = null;
    setMuted(false);
    setVideoEnabled(true);
  }, []);

  const handleServerMessage = useCallback(
    (message: ServerMessage) => {
      switch (message.type) {
        case 'callStarted': {
          const pending = pendingRef.current;
          if (
            message.by === ME_ID &&
            pending?.action === 'start' &&
            pending.conversationId === message.conversationId
          ) {
            const info = {
              callId: message.callId,
              conversationId: message.conversationId,
              participants: [ME_ID],
            };
            callRef.current = info;
            setCall(info);
            pendingRef.current = null;
            ensureMesh();
          } else if (
            message.by !== ME_ID &&
            message.conversationId === conversationRef.current &&
            !callRef.current
          ) {
            setIncoming({
              callId: message.callId,
              by: message.by,
              conversationId: message.conversationId,
            });
          }
          break;
        }
        case 'callJoined': {
          const current = callRef.current;
          if (message.userId === ME_ID) {
            const conversation =
              current?.callId === message.callId
                ? current.conversationId
                : (pendingRef.current?.conversationId ??
                  incomingRef.current?.conversationId ??
                  conversationRef.current);
            const info = {
              callId: message.callId,
              conversationId: conversation,
              participants: message.participants,
            };
            callRef.current = info;
            setCall(info);
            pendingRef.current = null;
            ensureMesh();
          } else if (current?.callId === message.callId) {
            const info = { ...current, participants: message.participants };
            callRef.current = info;
            setCall(info);
            void meshRef.current?.offerTo(message.userId).catch(() => {});
          }
          break;
        }
        case 'callLeft': {
          const current = callRef.current;
          if (current?.callId === message.callId) {
            const info = {
              ...current,
              participants: current.participants.filter(
                (id) => id !== message.userId
              ),
            };
            callRef.current = info;
            setCall(info);
            meshRef.current?.remove(message.userId);
          }
          break;
        }
        case 'callEnded': {
          if (callRef.current?.callId === message.callId) teardownCall();
          if (incomingRef.current?.callId === message.callId) {
            setIncoming(null);
          }
          break;
        }
        case 'signal': {
          if (callRef.current?.callId === message.callId) {
            void meshRef.current
              ?.handleSignal(
                message.from,
                message.kind,
                message.payload as SignalPayload
              )
              .catch(() => {});
          }
          break;
        }
        default:
          break;
      }
    },
    [ensureMesh, teardownCall]
  );

  // Connect the signaling socket once (when a backend exists) and keep the
  // conversation subscription in sync.
  useEffect(() => {
    if (!getApiBase() || !getWsUrl(ME_ID)) return;
    const client = new SignalingClient(ME_ID);
    clientRef.current = client;
    const unsubscribe = client.onMessage(handleServerMessage);
    client.connect();
    return () => {
      unsubscribe();
      client.close();
      clientRef.current = null;
    };
  }, [handleServerMessage]);

  useEffect(() => {
    const client = clientRef.current;
    if (!client?.connected) return;
    client.join(conversationId);
    return () => client.leave(conversationId);
  }, [conversationId]);

  // Full teardown on unmount.
  useEffect(
    () => () => {
      meshRef.current?.closeAll();
      stopStream(localStreamRef.current);
    },
    []
  );

  const startCall = useCallback(async () => {
    const client = clientRef.current;
    if (!client?.connected || callRef.current) return;
    const stream = await acquireMedia();
    localStreamRef.current = stream;
    setLocalStream(stream);
    pendingRef.current = { action: 'start', conversationId };
    client.callStart(conversationId);
  }, [conversationId]);

  const joinCall = useCallback(async () => {
    const client = clientRef.current;
    const target = incomingRef.current;
    if (!client?.connected || !target || callRef.current) return;
    const stream = await acquireMedia();
    localStreamRef.current = stream;
    setLocalStream(stream);
    pendingRef.current = {
      action: 'join',
      conversationId: target.conversationId,
    };
    client.callJoin(target.callId);
  }, []);

  const dismissIncoming = useCallback(() => setIncoming(null), []);

  const leaveCall = useCallback(() => {
    const current = callRef.current;
    if (current) clientRef.current?.callLeave(current.callId);
    teardownCall();
  }, [teardownCall]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    for (const track of stream.getAudioTracks()) track.enabled = !track.enabled;
    setMuted((value) => !value);
  }, []);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const tracks = stream.getVideoTracks();
    if (tracks.length === 0) return;
    for (const track of tracks) track.enabled = !track.enabled;
    setVideoEnabled((value) => !value);
  }, []);

  return {
    available: Boolean(getApiBase() && getWsUrl(ME_ID)),
    call,
    incoming,
    localStream,
    remoteStreams,
    muted,
    videoEnabled,
    startCall,
    joinCall,
    dismissIncoming,
    leaveCall,
    toggleMute,
    toggleVideo,
  };
};
