import type { SignalKind } from '@/lib/api';

export interface SignalPayload {
  sdp?: string;
  candidate?: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
}

export type SendSignal = (
  to: string,
  kind: SignalKind,
  payload: SignalPayload
) => void;

export type RemoteStreamHandler = (
  userId: string,
  stream: MediaStream | null
) => void;

export type PeerFactory = (userId: string) => RTCPeerConnection;

const defaultPeerFactory: PeerFactory = () =>
  new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  });

/**
 * Mesh peer-connection manager. One RTCPeerConnection per remote
 * participant. Offer/answer glare cannot occur: only participants who were
 * already in the call when someone joins initiate offers (signaled by
 * `callJoined`); joiners only answer.
 */
export class MeshManager {
  private readonly peers = new Map<string, RTCPeerConnection>();
  private readonly pendingCandidates = new Map<string, RTCIceCandidateInit[]>();

  constructor(
    private readonly sendSignal: SendSignal,
    private readonly getLocalStream: () => MediaStream | null,
    private readonly onRemoteStream: RemoteStreamHandler,
    private readonly createPeer: PeerFactory = defaultPeerFactory
  ) {}

  private ensurePeer(userId: string): RTCPeerConnection {
    const existing = this.peers.get(userId);
    if (existing) return existing;

    const peer = this.createPeer(userId);
    const local = this.getLocalStream();
    if (local) {
      for (const track of local.getTracks()) {
        peer.addTrack(track, local);
      }
    }
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal(userId, 'ice', {
          candidate: event.candidate.candidate,
          sdpMid: event.candidate.sdpMid,
          sdpMLineIndex: event.candidate.sdpMLineIndex,
        });
      }
    };
    peer.ontrack = (event) => {
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.onRemoteStream(userId, stream);
    };
    this.peers.set(userId, peer);
    return peer;
  }

  /** Create an offer to a participant (caller must already be in the call). */
  async offerTo(userId: string): Promise<void> {
    const peer = this.ensurePeer(userId);
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    this.sendSignal(userId, 'offer', { sdp: offer.sdp });
  }

  /** Handle an inbound signal from `from`. */
  async handleSignal(
    from: string,
    kind: SignalKind,
    payload: SignalPayload
  ): Promise<void> {
    if (kind === 'ice') {
      const peer = this.peers.get(from);
      const candidate: RTCIceCandidateInit = {
        candidate: payload.candidate ?? '',
        sdpMid: payload.sdpMid ?? null,
        sdpMLineIndex: payload.sdpMLineIndex ?? null,
      };
      if (peer?.remoteDescription) {
        await peer.addIceCandidate(candidate).catch(() => {});
      } else {
        // Remote description not set yet — queue for later.
        const queue = this.pendingCandidates.get(from) ?? [];
        queue.push(candidate);
        this.pendingCandidates.set(from, queue);
      }
      return;
    }

    const peer = this.ensurePeer(from);
    const description: RTCSessionDescriptionInit = {
      type: kind,
      sdp: payload.sdp ?? '',
    };
    await peer.setRemoteDescription(description);
    for (const candidate of this.pendingCandidates.get(from) ?? []) {
      await peer.addIceCandidate(candidate).catch(() => {});
    }
    this.pendingCandidates.delete(from);

    if (kind === 'offer') {
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      this.sendSignal(from, 'answer', { sdp: answer.sdp });
    }
  }

  /** Tear down the peer for a participant who left. */
  remove(userId: string): void {
    this.peers.get(userId)?.close();
    this.peers.delete(userId);
    this.pendingCandidates.delete(userId);
    this.onRemoteStream(userId, null);
  }

  closeAll(): void {
    for (const peer of this.peers.values()) peer.close();
    this.peers.clear();
    this.pendingCandidates.clear();
  }
}
