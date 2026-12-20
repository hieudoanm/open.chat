'use client';

import { useEffect, useMemo, useRef, type FC } from 'react';
import { PiPhone } from 'react-icons/pi';
import Avatar from '@/components/chat/Avatar';
import { channelById, dmById, userById } from '@/data/workspace';
import { formatClock, formatDayLabel } from '@/lib/time';
import type { ChatState } from '@/lib/useChat';
import type { CallState } from '@/lib/useCall';
import type { Message } from '@/lib/types';

interface MessageListProps {
  state: ChatState;
  call?: CallState;
}

interface DayGroup {
  label: string;
  messages: Message[];
}

const groupByDay = (messages: Message[], now: number): DayGroup[] => {
  const groups: DayGroup[] = [];
  for (const message of messages) {
    const label = formatDayLabel(message.ts, now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.messages.push(message);
    } else {
      groups.push({ label, messages: [message] });
    }
  }
  return groups;
};

const conversationTopic = (state: ChatState): string | undefined => {
  const channel = channelById(state.activeId);
  if (channel) return channel.topic;
  const dm = dmById(state.activeId);
  return dm ? `Direct message with ${userById(dm.userId).name}` : undefined;
};

const MessageList: FC<MessageListProps> = ({ state, call }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messages = useMemo(
    () => state.messages[state.activeId] ?? [],
    [state.messages, state.activeId]
  );
  // Day labels are relative to the newest message so SSR and client renders agree.
  const latestTs = messages[messages.length - 1]?.ts ?? 0;
  const groups = useMemo(
    () => groupByDay(messages, latestTs),
    [messages, latestTs]
  );

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [state.activeId, messages.length]);

  const topic = conversationTopic(state);

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="border-base-300 flex items-baseline gap-3 border-b px-5 py-3">
        <h1 className="text-lg font-bold">
          {channelById(state.activeId)
            ? `#${channelById(state.activeId)?.name}`
            : dmById(state.activeId)
              ? userById(dmById(state.activeId)!.userId).name
              : state.activeId}
        </h1>
        {topic ? (
          <p className="text-base-content/50 truncate text-sm">{topic}</p>
        ) : null}
        {call?.available && !call.call ? (
          <button
            type="button"
            onClick={() => void call.startCall()}
            className="btn btn-ghost btn-sm ml-auto gap-1.5"
            aria-label="Start huddle">
            <PiPhone className="h-4 w-4" /> Huddle
          </button>
        ) : null}
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <div className="divider text-xs font-semibold">{group.label}</div>
            <ul className="space-y-3">
              {group.messages.map((message) => {
                const author = userById(message.authorId);
                return (
                  <li key={message.id} className="flex gap-3">
                    <Avatar user={author} />
                    <div className="min-w-0">
                      <p className="flex items-baseline gap-2">
                        <span className="text-sm font-bold">{author.name}</span>
                        <time
                          className="text-base-content/40 text-xs"
                          dateTime={new Date(message.ts).toISOString()}>
                          {formatClock(message.ts)}
                        </time>
                      </p>
                      <p className="text-sm whitespace-pre-wrap">
                        {message.text}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {messages.length === 0 ? (
          <p className="text-base-content/50 py-8 text-center text-sm">
            No messages yet — say hello.
          </p>
        ) : null}
      </div>
    </section>
  );
};

export default MessageList;
