"use client";

import {
  PiCaretDown,
  PiGear,
  PiHash,
  PiHouse,
  PiLock,
  PiPlus,
  PiX,
} from "react-icons/pi";

import { unreadCount } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";
import { Avatar, cx } from "./ui";

export default function Sidebar({
  chat,
  mobileOpen,
  onCloseMobile,
  onCreateChannel,
  onAddMember,
  onOpenSettings,
}: {
  chat: ChatState;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onCreateChannel: () => void;
  onAddMember: () => void;
  onOpenSettings: () => void;
}) {
  const channels = chat.data.channels.filter(
    (channel) => channel.kind === "channel",
  );
  const currentUser = chat.data.members.find(
    (member) => member.id === chat.data.currentUserId,
  );
  const otherMembers = chat.data.members.filter(
    (member) => member.id !== chat.data.currentUserId,
  );

  return (
    <aside
      className={cx(
        "fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col bg-[#3f0e40] text-white transition-transform md:static md:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <button
          className="flex items-center gap-2 text-lg font-bold tracking-tight"
          onClick={onOpenSettings}
        >
          OpenChat <PiCaretDown className="size-4 opacity-70" />
        </button>
        <div className="flex items-center gap-1">
          <button
            className="btn btn-xs btn-circle border-white/15 bg-white/10 text-white hover:bg-white/20"
            aria-label="Workspace settings"
            onClick={onOpenSettings}
          >
            <PiGear className="size-4" />
          </button>
          <button
            className="btn btn-xs btn-circle btn-ghost text-white md:hidden"
            aria-label="Close navigation"
            onClick={onCloseMobile}
          >
            <PiX className="size-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <button
          className="mb-4 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-white/82 hover:bg-white/8"
          onClick={() => {
            const first = chat.data.channels.find(
              (channel) => channel.kind === "channel",
            );
            if (first) chat.selectChannel(first.id);
            onCloseMobile();
          }}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-white/10">
            <PiHouse />
          </span>
          Home
        </button>

        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-semibold tracking-wide text-white/58 uppercase">
            Channels
          </span>
          <button
            className="btn btn-xs btn-circle btn-ghost text-white/70 hover:bg-white/10"
            aria-label="Create channel"
            onClick={onCreateChannel}
          >
            <PiPlus />
          </button>
        </div>
        <nav className="space-y-0.5" aria-label="Channels">
          {channels.map((channel) => {
            const unread = unreadCount(chat.data, channel.id);
            const active = channel.id === chat.activeChannelId;
            return (
              <button
                key={channel.id}
                className={cx(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition",
                  active
                    ? "bg-[#1164a3] font-semibold text-white"
                    : "text-white/72 hover:bg-white/8 hover:text-white",
                )}
                onClick={() => {
                  chat.selectChannel(channel.id);
                  onCloseMobile();
                }}
              >
                {channel.isPrivate ? (
                  <PiLock className="size-4 shrink-0" />
                ) : (
                  <PiHash className="size-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate">{channel.name}</span>
                {unread > 0 && !active ? (
                  <span className="badge badge-sm border-none bg-[#e01e5a] text-white">
                    {unread}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="mt-6 mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-semibold tracking-wide text-white/58 uppercase">
            Direct messages
          </span>
          <button
            className="btn btn-xs btn-circle btn-ghost text-white/70 hover:bg-white/10"
            aria-label="Add teammate"
            onClick={onAddMember}
          >
            <PiPlus />
          </button>
        </div>
        <nav className="space-y-0.5" aria-label="Direct messages">
          {otherMembers.map((member) => {
            const dm = chat.data.channels.find(
              (channel) =>
                channel.kind === "dm" &&
                channel.memberIds.includes(member.id) &&
                channel.memberIds.includes(chat.data.currentUserId),
            );
            const active = dm?.id === chat.activeChannelId;
            const unread = dm ? unreadCount(chat.data, dm.id) : 0;
            return (
              <button
                key={member.id}
                className={cx(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition",
                  active
                    ? "bg-[#1164a3] font-semibold text-white"
                    : "text-white/72 hover:bg-white/8 hover:text-white",
                )}
                onClick={() => {
                  chat.startDirectMessage(member.id);
                  onCloseMobile();
                }}
              >
                <Avatar member={member} size="size-6" />
                <span className="min-w-0 flex-1 truncate">{member.name}</span>
                {unread > 0 && !active ? (
                  <span className="badge badge-sm border-none bg-[#e01e5a] text-white">
                    {unread}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-black/15 p-2">
          <Avatar member={currentUser} size="size-9" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">
              {currentUser?.name ?? "You"}
            </div>
            <div className="truncate text-xs text-white/55">
              {currentUser?.status || "Set a status"}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
