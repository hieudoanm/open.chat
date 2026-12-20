"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PiHash, PiMagnifyingGlass, PiUser } from "react-icons/pi";

import { channelTitle, formatTime, searchMessages } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";
import { Avatar } from "./ui";

export default function CommandPalette({
  chat,
  onClose,
}: {
  chat: ChatState;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const normalized = query.trim().toLowerCase();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const channels = useMemo(
    () =>
      chat.data.channels
        .filter((channel) => channel.kind === "channel")
        .filter(
          (channel) =>
            !normalized ||
            channel.name.toLowerCase().includes(normalized) ||
            channel.topic.toLowerCase().includes(normalized),
        )
        .slice(0, 6),
    [chat.data.channels, normalized],
  );
  const members = useMemo(
    () =>
      chat.data.members
        .filter((member) => member.id !== chat.data.currentUserId)
        .filter(
          (member) =>
            !normalized ||
            member.name.toLowerCase().includes(normalized) ||
            member.handle.toLowerCase().includes(normalized),
        )
        .slice(0, 5),
    [chat.data.members, chat.data.currentUserId, normalized],
  );
  const messages = useMemo(
    () => searchMessages(chat.data, query),
    [chat.data, query],
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <button
        className="fixed inset-0 cursor-default"
        aria-label="Close search"
        onClick={onClose}
      />
      <div className="card bg-base-100 relative mx-auto mt-24 max-w-2xl shadow-2xl">
        <div className="border-base-content/10 flex items-center gap-3 border-b px-4">
          <PiMagnifyingGlass className="text-base-content/40 size-5" />
          <input
            ref={inputRef}
            className="h-13 min-w-0 flex-1 bg-transparent outline-none"
            placeholder="Search messages, channels and people"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <kbd className="kbd kbd-sm">esc</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {channels.length > 0 ? (
            <div className="px-2 py-2 text-xs font-semibold tracking-wide uppercase opacity-55">
              Channels
            </div>
          ) : null}
          {channels.map((channel) => (
            <button
              key={channel.id}
              className="hover:bg-base-200 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left"
              onClick={() => {
                chat.selectChannel(channel.id);
                onClose();
              }}
            >
              <PiHash className="text-base-content/45" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {channel.name}
                </span>
                <span className="text-base-content/50 block truncate text-xs">
                  {channel.topic}
                </span>
              </span>
            </button>
          ))}
          {members.length > 0 ? (
            <div className="px-2 py-2 text-xs font-semibold tracking-wide uppercase opacity-55">
              People
            </div>
          ) : null}
          {members.map((member) => (
            <button
              key={member.id}
              className="hover:bg-base-200 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left"
              onClick={() => {
                chat.startDirectMessage(member.id);
                onClose();
              }}
            >
              <Avatar member={member} size="size-7" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {member.name}
                </span>
                <span className="text-base-content/50 block truncate text-xs">
                  @{member.handle}
                </span>
              </span>
            </button>
          ))}
          {messages.length > 0 ? (
            <div className="px-2 py-2 text-xs font-semibold tracking-wide uppercase opacity-55">
              Messages
            </div>
          ) : null}
          {messages.map((message) => {
            const channel = chat.data.channels.find(
              (item) => item.id === message.channelId,
            );
            return (
              <button
                key={message.id}
                className="hover:bg-base-200 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left"
                onClick={() => {
                  chat.selectChannel(message.channelId);
                  if (message.parentId) chat.openThread(message.parentId);
                  onClose();
                }}
              >
                <PiUser className="text-base-content/45 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{message.body}</span>
                  <span className="text-base-content/50 block truncate text-xs">
                    {channelTitle(
                      channel,
                      chat.data.members,
                      chat.data.currentUserId,
                    )}{" "}
                    · {formatTime(message.createdAt)}
                  </span>
                </span>
              </button>
            );
          })}
          {normalized &&
          channels.length + members.length + messages.length === 0 ? (
            <div className="p-8 text-center text-sm opacity-55">
              No results for “{query}”.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
