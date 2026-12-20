"use client";

import { useEffect, useState } from "react";
import {
  PiBell,
  PiBookmarkSimple,
  PiChatTeardropText,
  PiHouse,
} from "react-icons/pi";

import { useChat } from "@/lib/useChat";
import ActivityModal from "./ActivityModal";
import AddMemberModal from "./AddMemberModal";
import ChannelHeader from "./ChannelHeader";
import CommandPalette from "./CommandPalette";
import Composer from "./Composer";
import CreateChannelModal from "./CreateChannelModal";
import MessageList from "./MessageList";
import SavedMessagesModal from "./SavedMessagesModal";
import SettingsModal from "./SettingsModal";
import Sidebar from "./Sidebar";
import ThreadPanel from "./ThreadPanel";
import { cx } from "./ui";

function ActivityRail({
  onHome,
  onDirectMessages,
  onActivity,
  onSaved,
}: {
  onHome: () => void;
  onDirectMessages: () => void;
  onActivity: () => void;
  onSaved: () => void;
}) {
  const items = [
    { label: "Home", icon: PiHouse, action: onHome, active: true },
    {
      label: "Direct messages",
      icon: PiChatTeardropText,
      action: onDirectMessages,
      active: false,
    },
    { label: "Activity", icon: PiBell, action: onActivity, active: false },
    { label: "Saved", icon: PiBookmarkSimple, action: onSaved, active: false },
  ];
  return (
    <nav className="hidden w-16 shrink-0 flex-col items-center gap-1 bg-[#350d36] py-3 text-white sm:flex">
      <div className="mb-4 grid size-10 place-items-center rounded-xl bg-white text-lg font-black text-[#4a154b]">
        oc
      </div>
      {items.map((item) => (
        <button
          key={item.label}
          aria-label={item.label}
          className={cx(
            "grid size-10 place-items-center rounded-xl transition",
            item.active
              ? "bg-white/18 text-white"
              : "text-white/55 hover:bg-white/10 hover:text-white",
          )}
          onClick={item.action}
        >
          <item.icon className="size-5" />
        </button>
      ))}
    </nav>
  );
}

export default function ChatApp() {
  const chat = useChat();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [channelModalOpen, setChannelModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem("openchat.theme") === "dark"
      ? "dark"
      : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = `openchat-${theme}`;
    window.localStorage.setItem("openchat.theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!chat.hydrated) {
    return (
      <main className="bg-base-100 grid h-dvh place-items-center">
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-[#4a154b] text-xl font-black text-white">
            oc
          </div>
          <span className="loading loading-spinner loading-md text-primary" />
          <p className="text-base-content/55 text-sm">
            Loading your workspace…
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="bg-base-100 flex h-dvh overflow-hidden">
      <ActivityRail
        onHome={() => {
          const first = chat.data.channels.find(
            (channel) => channel.kind === "channel",
          );
          if (first) chat.selectChannel(first.id);
        }}
        onDirectMessages={() => {
          const member = chat.data.members.find(
            (item) => item.id !== chat.data.currentUserId,
          );
          if (member) chat.startDirectMessage(member.id);
        }}
        onActivity={() => setActivityOpen(true)}
        onSaved={() => setSavedOpen(true)}
      />
      <Sidebar
        chat={chat}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onCreateChannel={() => setChannelModalOpen(true)}
        onAddMember={() => setMemberModalOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      {mobileNavOpen ? (
        <button
          className="fixed inset-0 z-30 bg-black/35 md:hidden"
          aria-label="Close navigation overlay"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}
      <main className="flex min-w-0 flex-1 flex-col">
        <ChannelHeader
          chat={chat}
          onOpenNavigation={() => setMobileNavOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenSaved={() => setSavedOpen(true)}
        />
        <div className="flex min-h-0 flex-1">
          <section className="flex min-w-0 flex-1 flex-col">
            <MessageList chat={chat} />
            <Composer key={chat.activeChannelId} chat={chat} />
          </section>
          {chat.activeThreadId ? <ThreadPanel chat={chat} /> : null}
        </div>
      </main>
      {paletteOpen ? (
        <CommandPalette chat={chat} onClose={() => setPaletteOpen(false)} />
      ) : null}
      {channelModalOpen ? (
        <CreateChannelModal
          chat={chat}
          onClose={() => setChannelModalOpen(false)}
        />
      ) : null}
      {memberModalOpen ? (
        <AddMemberModal chat={chat} onClose={() => setMemberModalOpen(false)} />
      ) : null}
      {savedOpen ? (
        <SavedMessagesModal chat={chat} onClose={() => setSavedOpen(false)} />
      ) : null}
      {activityOpen ? (
        <ActivityModal chat={chat} onClose={() => setActivityOpen(false)} />
      ) : null}
      {settingsOpen ? (
        <SettingsModal
          chat={chat}
          theme={theme}
          onThemeChange={setTheme}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </div>
  );
}
