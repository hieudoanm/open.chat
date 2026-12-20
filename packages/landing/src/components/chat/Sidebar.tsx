'use client';

import type { FC } from 'react';
import { PiHash, PiLock, PiMagnifyingGlass, PiPlus } from 'react-icons/pi';
import Avatar from '@/components/chat/Avatar';
import {
  WORKSPACE_NAME,
  channelById,
  dmById,
  userById,
} from '@/data/workspace';
import type { ChatState } from '@/lib/useChat';

interface SidebarProps {
  state: ChatState;
}

const Sidebar: FC<SidebarProps> = ({ state }) => {
  const me = userById(state.meId);
  const activeChannel = channelById(state.activeId);
  const activeDm = activeChannel ? undefined : dmById(state.activeId);
  const activeTitle = activeChannel
    ? `#${activeChannel.name}`
    : activeDm
      ? userById(activeDm.userId).name
      : state.activeId;

  return (
    <aside className="bg-base-200 border-base-300 flex w-64 shrink-0 flex-col border-r">
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="bg-primary text-primary-content flex h-8 w-8 items-center justify-center rounded-lg text-sm font-black">
          OC
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{WORKSPACE_NAME}</p>
          <p className="text-base-content/50 truncate text-xs">{activeTitle}</p>
        </div>
      </div>

      <div className="px-3 pb-2">
        <label className="input input-sm flex items-center gap-2">
          <PiMagnifyingGlass className="text-base-content/40" />
          <input
            type="search"
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="grow"
          />
        </label>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <p className="text-base-content/50 px-2 pt-2 pb-1 text-xs font-bold tracking-wide uppercase">
          Channels
        </p>
        <ul className="space-y-0.5">
          {state.channels.map((channel) => {
            const Icon = channel.isPrivate ? PiLock : PiHash;
            const active = state.activeId === channel.id;
            return (
              <li key={channel.id}>
                <button
                  type="button"
                  onClick={() => state.setActive(channel.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                    active
                      ? 'bg-base-100 font-semibold shadow-sm'
                      : 'hover:bg-base-100/60'
                  }`}>
                  <Icon className="text-base-content/50 h-4 w-4 shrink-0" />
                  <span className="truncate">{channel.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="text-base-content/50 hover:text-base-content mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm">
          <PiPlus className="h-4 w-4" /> Add channel
        </button>

        <p className="text-base-content/50 px-2 pt-4 pb-1 text-xs font-bold tracking-wide uppercase">
          Direct messages
        </p>
        <ul className="space-y-0.5">
          {state.dms.map((dm) => {
            const user = userById(dm.userId);
            const active = state.activeId === dm.id;
            return (
              <li key={dm.id}>
                <button
                  type="button"
                  onClick={() => state.setActive(dm.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                    active
                      ? 'bg-base-100 font-semibold shadow-sm'
                      : 'hover:bg-base-100/60'
                  }`}>
                  <Avatar user={user} size="sm" />
                  <span className="truncate">{user.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-base-300 flex items-center gap-2 border-t px-3 py-2.5">
        <Avatar user={me} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{me.name}</p>
          <p className="text-base-content/50 truncate text-xs">@{me.handle}</p>
        </div>
        <span className="status status-success status-xs" />
      </div>
    </aside>
  );
};

export default Sidebar;
