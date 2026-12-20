'use client';

import { useEffect, useRef, type FC } from 'react';
import {
  PiMicrophone,
  PiMicrophoneSlash,
  PiPhone,
  PiPhoneDisconnect,
  PiVideoCamera,
  PiVideoCameraSlash,
  PiX,
} from 'react-icons/pi';
import Avatar from '@/components/chat/Avatar';
import type { User } from '@/lib/types';
import type { CallState } from '@/lib/useCall';

interface CallPanelProps {
  call: CallState;
  users: User[];
  meId: string;
  /** Active conversation — incoming prompts only show for it. */
  conversationId: string;
}

const userById = (users: User[], id: string): User =>
  users.find((user) => user.id === id) ?? users[0];

const RemoteTile: FC<{ user: User; stream?: MediaStream }> = ({
  user,
  stream,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);
  return (
    <div className="bg-base-300 relative flex aspect-video items-center justify-center overflow-hidden rounded-lg">
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
      ) : (
        <Avatar user={user} size="md" />
      )}
      <span className="absolute bottom-1 left-2 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">
        {user.name}
      </span>
    </div>
  );
};

const LocalTile: FC<{ stream: MediaStream | null; me: User }> = ({
  stream,
  me,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.muted = true;
    }
  }, [stream]);
  return (
    <div className="bg-base-300 relative flex aspect-video items-center justify-center overflow-hidden rounded-lg">
      {stream?.getVideoTracks().length ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full -scale-x-100 object-cover"
        />
      ) : (
        <Avatar user={me} size="md" />
      )}
      <span className="absolute bottom-1 left-2 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">
        {me.name} (you)
      </span>
    </div>
  );
};

/** Floating call UI: incoming-call prompt or in-call grid + controls. */
const CallPanel: FC<CallPanelProps> = ({
  call,
  users,
  meId,
  conversationId,
}) => {
  const me = userById(users, meId);
  const inCall = call.call !== null;
  const incoming =
    !inCall && call.incoming && call.incoming.conversationId === conversationId
      ? call.incoming
      : null;
  if (!inCall && !incoming) return null;

  const participants = call.call?.participants ?? [];

  return (
    <div className="border-base-300 bg-base-200 absolute right-4 bottom-4 z-20 w-80 rounded-xl border shadow-xl">
      {incoming ? (
        <div className="flex items-center gap-3 p-4">
          <Avatar user={userById(users, incoming.by)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {userById(users, incoming.by).name} started a call
            </p>
            <p className="text-base-content/50 text-xs">Huddle</p>
          </div>
          <button
            type="button"
            onClick={() => void call.joinCall()}
            aria-label="Join call"
            className="btn btn-success btn-sm btn-circle">
            <PiPhone className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={call.dismissIncoming}
            aria-label="Dismiss call"
            className="btn btn-ghost btn-sm btn-circle">
            <PiX className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {inCall ? (
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">
              Huddle · {participants.length} participant
              {participants.length === 1 ? '' : 's'}
            </p>
            <span className="status status-success status-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <LocalTile stream={call.localStream} me={me} />
            {participants
              .filter((id) => id !== meId)
              .map((id) => (
                <RemoteTile
                  key={id}
                  user={userById(users, id)}
                  stream={call.remoteStreams[id]}
                />
              ))}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={call.toggleMute}
              aria-label={call.muted ? 'Unmute' : 'Mute'}
              aria-pressed={call.muted}
              className={`btn btn-sm btn-circle ${call.muted ? 'btn-error' : 'btn-ghost'}`}>
              {call.muted ? (
                <PiMicrophoneSlash className="h-4 w-4" />
              ) : (
                <PiMicrophone className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={call.toggleVideo}
              aria-label={
                call.videoEnabled ? 'Turn camera off' : 'Turn camera on'
              }
              aria-pressed={!call.videoEnabled}
              className={`btn btn-sm btn-circle ${call.videoEnabled ? 'btn-ghost' : 'btn-error'}`}>
              {call.videoEnabled ? (
                <PiVideoCamera className="h-4 w-4" />
              ) : (
                <PiVideoCameraSlash className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={call.leaveCall}
              aria-label="Leave call"
              className="btn btn-error btn-sm btn-circle">
              <PiPhoneDisconnect className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CallPanel;
