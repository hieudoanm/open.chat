import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CallPanel from '@/components/chat/CallPanel';
import { USERS } from '@/data/workspace';
import type { CallState } from '@/lib/useCall';

const baseCall = (overrides: Partial<CallState> = {}): CallState => ({
  available: true,
  call: null,
  incoming: null,
  localStream: null,
  remoteStreams: {},
  muted: false,
  videoEnabled: true,
  startCall: vi.fn(),
  joinCall: vi.fn(),
  dismissIncoming: vi.fn(),
  leaveCall: vi.fn(),
  toggleMute: vi.fn(),
  toggleVideo: vi.fn(),
  ...overrides,
});

afterEach(cleanup);

describe('CallPanel', () => {
  it('renders nothing when idle', () => {
    const { container } = render(
      <CallPanel
        call={baseCall()}
        users={USERS}
        meId="u-me"
        conversationId="c-general"
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('shows the incoming prompt only for the active conversation', () => {
    const call = baseCall({
      incoming: { callId: 'call-1', by: 'u-ana', conversationId: 'c-general' },
    });
    const { rerender } = render(
      <CallPanel
        call={call}
        users={USERS}
        meId="u-me"
        conversationId="c-general"
      />
    );
    expect(screen.getByText(/Ana Souza started a call/)).toBeTruthy();

    rerender(
      <CallPanel
        call={call}
        users={USERS}
        meId="u-me"
        conversationId="c-random"
      />
    );
    expect(screen.queryByText(/started a call/)).toBeNull();
  });

  it('join and dismiss buttons fire callbacks', () => {
    const call = baseCall({
      incoming: { callId: 'call-1', by: 'u-ana', conversationId: 'c-general' },
    });
    render(
      <CallPanel
        call={call}
        users={USERS}
        meId="u-me"
        conversationId="c-general"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Join call' }));
    expect(call.joinCall).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss call' }));
    expect(call.dismissIncoming).toHaveBeenCalled();
  });

  it('renders the in-call grid with controls', () => {
    const call = baseCall({
      call: {
        callId: 'call-1',
        conversationId: 'c-general',
        participants: ['u-me', 'u-ana', 'u-ben'],
      },
      remoteStreams: {},
    });
    render(
      <CallPanel
        call={call}
        users={USERS}
        meId="u-me"
        conversationId="c-general"
      />
    );
    expect(screen.getByText(/Huddle · 3 participants/)).toBeTruthy();
    expect(screen.getByText('Ana Souza')).toBeTruthy();
    expect(screen.getByText('Ben Okafor')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(call.toggleMute).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Turn camera off' }));
    expect(call.toggleVideo).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Leave call' }));
    expect(call.leaveCall).toHaveBeenCalled();
  });

  it('shows muted/camera-off button states', () => {
    const call = baseCall({
      call: {
        callId: 'call-1',
        conversationId: 'c-general',
        participants: ['u-me'],
      },
      muted: true,
      videoEnabled: false,
    });
    render(
      <CallPanel
        call={call}
        users={USERS}
        meId="u-me"
        conversationId="c-general"
      />
    );
    expect(screen.getByRole('button', { name: 'Unmute' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Turn camera on' })).toBeTruthy();
    expect(screen.getByText(/Huddle · 1 participant$/)).toBeTruthy();
  });
});
