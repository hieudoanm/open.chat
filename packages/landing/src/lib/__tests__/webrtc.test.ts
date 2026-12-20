import { describe, expect, it, vi } from 'vitest';
import { MeshManager } from '@/lib/webrtc';

class FakePeerConnection {
  static instances: FakePeerConnection[] = [];
  localDescription: RTCSessionDescriptionInit | null = null;
  remoteDescription: RTCSessionDescriptionInit | null = null;
  iceCandidates: RTCIceCandidateInit[] = [];
  tracks: MediaStreamTrack[] = [];
  closed = false;
  onicecandidate: ((event: RTCPeerConnectionIceEvent) => void) | null = null;
  ontrack: ((event: RTCTrackEvent) => void) | null = null;

  constructor(public userId: string) {
    FakePeerConnection.instances.push(this);
  }

  addTrack(track: MediaStreamTrack) {
    this.tracks.push(track);
    return {} as RTCRtpSender;
  }

  async createOffer() {
    return {
      type: 'offer',
      sdp: `offer-for-${this.userId}`,
    } as RTCSessionDescriptionInit;
  }

  async createAnswer() {
    return {
      type: 'answer',
      sdp: `answer-for-${this.userId}`,
    } as RTCSessionDescriptionInit;
  }

  async setLocalDescription(description: RTCSessionDescriptionInit) {
    this.localDescription = description;
  }

  async setRemoteDescription(description: RTCSessionDescriptionInit) {
    this.remoteDescription = description;
  }

  async addIceCandidate(candidate: RTCIceCandidateInit) {
    this.iceCandidates.push(candidate);
  }

  close() {
    this.closed = true;
  }
}

const fakeTrack = { kind: 'audio', enabled: true } as MediaStreamTrack;
const fakeStream = {
  getTracks: () => [fakeTrack],
} as unknown as MediaStream;

const setup = () => {
  FakePeerConnection.instances = [];
  const sendSignal = vi.fn();
  const onRemoteStream = vi.fn();
  const mesh = new MeshManager(
    sendSignal,
    () => fakeStream,
    onRemoteStream,
    (userId) => new FakePeerConnection(userId) as unknown as RTCPeerConnection
  );
  return { mesh, sendSignal, onRemoteStream };
};

describe('MeshManager', () => {
  it('offerTo creates a peer, adds local tracks, sends an offer', async () => {
    const { mesh, sendSignal } = setup();
    await mesh.offerTo('u-ana');
    const peer = FakePeerConnection.instances[0];
    expect(peer.userId).toBe('u-ana');
    expect(peer.tracks).toEqual([fakeTrack]);
    expect(sendSignal).toHaveBeenCalledWith('u-ana', 'offer', {
      sdp: 'offer-for-u-ana',
    });
  });

  it('reuses the peer for repeated offers', async () => {
    const { mesh } = setup();
    await mesh.offerTo('u-ana');
    await mesh.offerTo('u-ana');
    expect(FakePeerConnection.instances).toHaveLength(1);
  });

  it('answers an inbound offer', async () => {
    const { mesh, sendSignal } = setup();
    await mesh.handleSignal('u-ana', 'offer', { sdp: 'remote-offer' });
    const peer = FakePeerConnection.instances[0];
    expect(peer.remoteDescription).toEqual({
      type: 'offer',
      sdp: 'remote-offer',
    });
    expect(sendSignal).toHaveBeenCalledWith('u-ana', 'answer', {
      sdp: 'answer-for-u-ana',
    });
  });

  it('applies an inbound answer without replying', async () => {
    const { mesh, sendSignal } = setup();
    await mesh.handleSignal('u-ana', 'answer', { sdp: 'remote-answer' });
    const peer = FakePeerConnection.instances[0];
    expect(peer.remoteDescription?.type).toBe('answer');
    expect(sendSignal).not.toHaveBeenCalled();
  });

  it('queues ICE candidates until the remote description exists', async () => {
    const { mesh } = setup();
    const candidate = { candidate: 'c1', sdpMid: '0', sdpMLineIndex: 0 };
    await mesh.handleSignal('u-ana', 'ice', candidate);
    // No peer exists yet — the candidate is queued, not dropped.
    expect(FakePeerConnection.instances).toHaveLength(0);

    await mesh.handleSignal('u-ana', 'offer', { sdp: 'remote-offer' });
    const peer = FakePeerConnection.instances[0];
    expect(peer.iceCandidates).toEqual([candidate]);
  });

  it('forwards local ICE candidates over the signaling channel', async () => {
    const { mesh, sendSignal } = setup();
    await mesh.offerTo('u-ana');
    const peer = FakePeerConnection.instances[0];
    peer.onicecandidate?.({
      candidate: {
        candidate: 'host-candidate',
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    } as RTCPeerConnectionIceEvent);
    expect(sendSignal).toHaveBeenCalledWith('u-ana', 'ice', {
      candidate: 'host-candidate',
      sdpMid: '0',
      sdpMLineIndex: 0,
    });
    // Null candidate (end-of-candidates) is not forwarded.
    peer.onicecandidate?.({ candidate: null } as RTCPeerConnectionIceEvent);
    expect(sendSignal).toHaveBeenCalledTimes(2); // offer + one ice
  });

  it('reports remote tracks via onRemoteStream', async () => {
    const { mesh, onRemoteStream } = setup();
    await mesh.offerTo('u-ana');
    const peer = FakePeerConnection.instances[0];
    const stream = { id: 'remote' } as MediaStream;
    peer.ontrack?.({
      streams: [stream],
      track: fakeTrack,
    } as unknown as RTCTrackEvent);
    expect(onRemoteStream).toHaveBeenCalledWith('u-ana', stream);
  });

  it('remove() closes the peer and clears the remote stream', async () => {
    const { mesh, onRemoteStream } = setup();
    await mesh.offerTo('u-ana');
    mesh.remove('u-ana');
    expect(FakePeerConnection.instances[0].closed).toBe(true);
    expect(onRemoteStream).toHaveBeenCalledWith('u-ana', null);
  });

  it('closeAll() tears down every peer', async () => {
    const { mesh } = setup();
    await mesh.offerTo('u-ana');
    await mesh.offerTo('u-ben');
    mesh.closeAll();
    expect(FakePeerConnection.instances.every((p) => p.closed)).toBe(true);
  });

  it('applies ICE directly once the remote description exists', async () => {
    const { mesh } = setup();
    await mesh.handleSignal('u-ana', 'offer', { sdp: 'remote-offer' });
    const peer = FakePeerConnection.instances[0];
    const candidate = { candidate: 'c2', sdpMid: '1', sdpMLineIndex: 1 };
    await mesh.handleSignal('u-ana', 'ice', candidate);
    expect(peer.iceCandidates).toEqual([candidate]);
  });

  it('handles sparse ICE payloads with null defaults', async () => {
    const { mesh } = setup();
    await mesh.handleSignal('u-ana', 'offer', { sdp: 'remote-offer' });
    await mesh.handleSignal('u-ana', 'ice', {});
    const peer = FakePeerConnection.instances[0];
    expect(peer.iceCandidates[0].candidate).toBe('');
    expect(peer.iceCandidates[0].sdpMid).toBeNull();
  });

  it('remove() on an unknown user is a no-op', () => {
    const { mesh, onRemoteStream } = setup();
    mesh.remove('ghost');
    expect(onRemoteStream).toHaveBeenCalledWith('ghost', null);
  });

  it('closeAll() on an empty mesh is safe', () => {
    const { mesh } = setup();
    mesh.closeAll();
  });

  it('works without a local stream (receive-only)', async () => {
    FakePeerConnection.instances = [];
    const sendSignal = vi.fn();
    const mesh = new MeshManager(
      sendSignal,
      () => null,
      vi.fn(),
      (userId) => new FakePeerConnection(userId) as unknown as RTCPeerConnection
    );
    await mesh.offerTo('u-ana');
    expect(FakePeerConnection.instances[0].tracks).toHaveLength(0);
  });
});
