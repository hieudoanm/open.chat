"use client";

import {
  PiBookmarkSimple,
  PiList,
  PiMagnifyingGlass,
  PiPushPin,
  PiUsers,
} from "react-icons/pi";

import { channelTitle } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";

export default function ChannelHeader({
  chat,
  onOpenNavigation,
  onOpenPalette,
  onOpenSaved,
}: {
  chat: ChatState;
  onOpenNavigation: () => void;
  onOpenPalette: () => void;
  onOpenSaved: () => void;
}) {
  const channel = chat.activeChannel;
  const pinned = chat.data.messages.filter(
    (message) => message.channelId === chat.activeChannelId && message.pinned,
  ).length;

  if (!channel) return null;

  return (
    <header className="border-base-content/10 bg-base-100 flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <button
        className="btn btn-sm btn-ghost btn-square md:hidden"
        aria-label="Open navigation"
        onClick={onOpenNavigation}
      >
        <PiList />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-base font-bold">
            {channelTitle(channel, chat.data.members, chat.data.currentUserId)}
          </h1>
          {channel.isPrivate ? (
            <span className="badge badge-xs badge-neutral">private</span>
          ) : null}
        </div>
        {channel.topic ? (
          <p className="text-base-content/55 truncate text-xs">
            {channel.topic}
          </p>
        ) : null}
      </div>
      <div className="text-base-content/55 hidden items-center gap-1 text-sm lg:flex">
        <PiUsers /> {channel.memberIds.length}
      </div>
      <div className="text-base-content/55 hidden items-center gap-1 text-sm lg:flex">
        <PiPushPin /> {pinned}
      </div>
      <button
        className="input input-sm hidden w-64 items-center gap-2 text-left sm:flex"
        onClick={onOpenPalette}
      >
        <PiMagnifyingGlass className="text-base-content/45" />
        <span className="text-base-content/45 flex-1 text-sm">
          Search workspace
        </span>
        <kbd className="kbd kbd-sm">⌘K</kbd>
      </button>
      <button
        className="btn btn-sm btn-ghost btn-square sm:hidden"
        aria-label="Search workspace"
        onClick={onOpenPalette}
      >
        <PiMagnifyingGlass />
      </button>
      <button
        className="btn btn-sm btn-ghost btn-square"
        aria-label="Saved items"
        onClick={onOpenSaved}
      >
        <PiBookmarkSimple />
      </button>
    </header>
  );
}
