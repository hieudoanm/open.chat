"use client";

import { useEffect, useRef, useState } from "react";
import {
  PiBookmarkSimple,
  PiChatTeardropText,
  PiCheck,
  PiPencilSimple,
  PiPushPin,
  PiTrash,
  PiX,
} from "react-icons/pi";

import {
  formatDay,
  formatTime,
  replyCount,
  sameDay,
  topLevelMessages,
} from "@/lib/chat";
import type { Message } from "@/lib/types";
import type { ChatState } from "@/lib/useChat";
import { Avatar, EmptyState, cx } from "./ui";

function InlineBody({ text }: { text: string }) {
  const tokenPattern =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*[^*]+\*|_[^_]+_|`[^`]+`)/g;
  return (
    <>
      {text.split(tokenPattern).map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`")) {
          return <code key={index}>{part.slice(1, -1)}</code>;
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return <strong key={index}>{part.slice(1, -1)}</strong>;
        }
        if (part.startsWith("_") && part.endsWith("_")) {
          return <em key={index}>{part.slice(1, -1)}</em>;
        }
        const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (link) {
          return (
            <a key={index} href={link[2]} target="_blank" rel="noreferrer">
              {link[1]}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function MessageRow({
  chat,
  message,
  compact,
}: {
  chat: ChatState;
  message: Message;
  compact: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);
  const author = chat.data.members.find(
    (member) => member.id === message.authorId,
  );
  const own = message.authorId === chat.data.currentUserId;
  const replies = replyCount(chat.data.messages, message.id);

  const save = () => {
    chat.editMessage(message.id, draft);
    setEditing(false);
  };

  return (
    <article
      className={cx(
        "group hover:bg-base-200/65 relative flex gap-3 px-4 py-1.5",
        compact ? "mt-0" : "mt-3",
      )}
    >
      <div className="w-9 shrink-0 pt-0.5">
        {!compact ? (
          <Avatar member={author} size="size-9" presence={false} />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        {!compact ? (
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold">
              {author?.name ?? "Unknown"}
            </span>
            <span className="text-base-content/45 text-xs">
              {formatTime(message.createdAt)}
            </span>
            {message.pinned ? (
              <span className="text-warning flex items-center gap-1 text-xs">
                <PiPushPin /> pinned
              </span>
            ) : null}
          </div>
        ) : null}
        {editing ? (
          <div className="mt-1">
            <textarea
              className="textarea textarea-bordered min-h-20 w-full text-sm"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  save();
                }
                if (event.key === "Escape") setEditing(false);
              }}
            />
            <div className="mt-2 flex gap-2">
              <button className="btn btn-xs btn-primary" onClick={save}>
                <PiCheck /> Save
              </button>
              <button
                className="btn btn-xs btn-ghost"
                onClick={() => setEditing(false)}
              >
                <PiX /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="message-body text-sm leading-6 break-words whitespace-pre-wrap">
            <InlineBody text={message.body} />
            {message.editedAt ? (
              <span className="text-base-content/40 ml-1 text-xs">
                (edited)
              </span>
            ) : null}
          </div>
        )}
        {message.reactions.length > 0 ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {message.reactions.map((reaction) => {
              const selected = reaction.memberIds.includes(
                chat.data.currentUserId,
              );
              return (
                <button
                  key={reaction.emoji}
                  className={cx(
                    "btn btn-xs h-7 rounded-full",
                    selected
                      ? "btn-info btn-outline bg-info/10"
                      : "btn-ghost bg-base-200",
                  )}
                  onClick={() =>
                    chat.toggleReaction(message.id, reaction.emoji)
                  }
                >
                  {reaction.emoji} {reaction.memberIds.length}
                </button>
              );
            })}
          </div>
        ) : null}
        {replies > 0 ? (
          <button
            className="text-accent mt-1 flex items-center gap-1 text-xs font-semibold hover:underline"
            onClick={() => chat.openThread(message.id)}
          >
            <PiChatTeardropText /> {replies}{" "}
            {replies === 1 ? "reply" : "replies"}
          </button>
        ) : null}
      </div>
      <div className="bg-base-100 border-base-content/10 absolute top-0 right-4 hidden -translate-y-1/2 items-center rounded-lg border shadow-sm group-hover:flex group-focus-within:flex">
        {["👍", "✅", "🚀"].map((emoji) => (
          <button
            key={emoji}
            className="btn btn-xs btn-ghost btn-square"
            aria-label={`React ${emoji}`}
            onClick={() => chat.toggleReaction(message.id, emoji)}
          >
            {emoji}
          </button>
        ))}
        <button
          className="btn btn-xs btn-ghost btn-square"
          aria-label="Reply in thread"
          onClick={() => chat.openThread(message.id)}
        >
          <PiChatTeardropText />
        </button>
        <button
          className="btn btn-xs btn-ghost btn-square"
          aria-label={message.pinned ? "Unpin message" : "Pin message"}
          onClick={() => chat.togglePin(message.id)}
        >
          <PiPushPin />
        </button>
        <button
          className="btn btn-xs btn-ghost btn-square"
          aria-label={
            message.saved ? "Remove from saved items" : "Save message"
          }
          onClick={() => chat.toggleSave(message.id)}
        >
          <PiBookmarkSimple />
        </button>
        {own ? (
          <>
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Edit message"
              onClick={() => {
                setDraft(message.body);
                setEditing(true);
              }}
            >
              <PiPencilSimple />
            </button>
            <button
              className="btn btn-xs btn-ghost btn-square text-error"
              aria-label="Delete message"
              onClick={() => chat.deleteMessage(message.id)}
            >
              <PiTrash />
            </button>
          </>
        ) : null}
      </div>
    </article>
  );
}

export default function MessageList({ chat }: { chat: ChatState }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messages = topLevelMessages(chat.data.messages, chat.activeChannelId);
  const pinned = messages.filter((message) => message.pinned);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [chat.activeChannelId, messages.length]);

  if (!chat.activeChannel) {
    return (
      <EmptyState
        title="No conversation selected"
        body="Choose a channel or direct message to start collaborating."
      />
    );
  }

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto pb-4">
      {pinned.length > 0 ? (
        <div className="border-warning/25 bg-warning/10 mx-4 mt-3 rounded-lg border px-3 py-2 text-sm">
          <span className="font-semibold">Pinned:</span> {pinned[0].body}
        </div>
      ) : null}
      {messages.length === 0 ? (
        <EmptyState
          title="No messages yet"
          body="Start the conversation with the first message below."
        />
      ) : (
        messages.map((message, index) => {
          const previous = messages[index - 1];
          const showDay =
            !previous || !sameDay(previous.createdAt, message.createdAt);
          const compact =
            !showDay &&
            previous?.authorId === message.authorId &&
            Date.parse(message.createdAt) - Date.parse(previous.createdAt) <
              300_000;
          return (
            <div key={message.id}>
              {showDay ? (
                <div className="mt-5 mb-1 flex items-center gap-4 px-4">
                  <div className="bg-base-content/10 h-px flex-1" />
                  <span className="text-xs font-bold">
                    {formatDay(message.createdAt)}
                  </span>
                  <div className="bg-base-content/10 h-px flex-1" />
                </div>
              ) : null}
              <MessageRow chat={chat} message={message} compact={compact} />
            </div>
          );
        })
      )}
    </div>
  );
}
