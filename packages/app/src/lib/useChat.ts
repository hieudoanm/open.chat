"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  createMessage,
  isWorkspaceData,
  makeId,
  normalizeChannelName,
  toggleReaction as toggleReactionInList,
  topLevelMessages,
} from "./chat";
import { createSeedWorkspace } from "./seed";
import type { Channel, ChannelInput, Member, WorkspaceData } from "./types";

const STORAGE_KEY = "openchat.workspace.v1";

export interface ChatState {
  hydrated: boolean;
  data: WorkspaceData;
  activeChannelId: string;
  activeChannel: Channel | undefined;
  activeThreadId: string | null;
  selectChannel: (channelId: string) => void;
  openThread: (messageId: string) => void;
  closeThread: () => void;
  sendMessage: (body: string, parentId?: string) => void;
  editMessage: (messageId: string, body: string) => void;
  deleteMessage: (messageId: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  togglePin: (messageId: string) => void;
  toggleSave: (messageId: string) => void;
  createChannel: (input: ChannelInput) => string;
  startDirectMessage: (memberId: string) => string;
  addMember: (name: string, title: string) => string;
  updateProfile: (name: string, status: string) => void;
  exportWorkspace: () => string;
  importWorkspace: (json: string) => void;
  resetWorkspace: () => void;
}

function firstChannel(data: WorkspaceData): string {
  return (
    data.channels.find((channel) => channel.kind === "channel")?.id ??
    data.channels[0]?.id ??
    ""
  );
}

function parseWorkspace(json: string): WorkspaceData {
  const value: unknown = JSON.parse(json);
  if (!isWorkspaceData(value)) {
    throw new Error("This file is not a valid OpenChat workspace export.");
  }
  return value;
}

export function useChat(): ChatState {
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<WorkspaceData>(() => createSeedWorkspace());
  const [activeChannelId, setActiveChannelId] = useState("c-general");
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const workspace = parseWorkspace(stored);
          setData(workspace);
          setActiveChannelId((current) =>
            workspace.channels.some((channel) => channel.id === current)
              ? current
              : firstChannel(workspace),
          );
        } catch {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, hydrated]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        setData(parseWorkspace(event.newValue));
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const activeChannel = useMemo(
    () => data.channels.find((channel) => channel.id === activeChannelId),
    [activeChannelId, data.channels],
  );

  const selectChannel = useCallback((channelId: string) => {
    setActiveChannelId(channelId);
    setActiveThreadId(null);
    setData((current) => {
      const latest = topLevelMessages(current.messages, channelId).at(-1);
      if (!latest) return current;
      return {
        ...current,
        readAt: { ...current.readAt, [channelId]: latest.createdAt },
      };
    });
  }, []);

  const sendMessage = useCallback(
    (body: string, parentId?: string) => {
      const trimmed = body.trim();
      if (!trimmed || !activeChannelId) return;
      const message = createMessage(
        activeChannelId,
        data.currentUserId,
        trimmed,
        parentId,
      );
      setData((current) => ({
        ...current,
        messages: [...current.messages, message],
      }));
    },
    [activeChannelId, data.currentUserId],
  );

  const editMessage = useCallback((messageId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setData((current) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === messageId
          ? { ...message, body: trimmed, editedAt: new Date().toISOString() }
          : message,
      ),
    }));
  }, []);

  const deleteMessage = useCallback((messageId: string) => {
    setData((current) => ({
      ...current,
      messages: current.messages.filter(
        (message) => message.id !== messageId && message.parentId !== messageId,
      ),
    }));
    setActiveThreadId((current) => (current === messageId ? null : current));
  }, []);

  const toggleReaction = useCallback((messageId: string, emoji: string) => {
    setData((current) => ({
      ...current,
      messages: toggleReactionInList(
        current.messages,
        messageId,
        emoji,
        current.currentUserId,
      ),
    }));
  }, []);

  const togglePin = useCallback((messageId: string) => {
    setData((current) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === messageId
          ? { ...message, pinned: !message.pinned }
          : message,
      ),
    }));
  }, []);

  const toggleSave = useCallback((messageId: string) => {
    setData((current) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === messageId
          ? { ...message, saved: !message.saved }
          : message,
      ),
    }));
  }, []);

  const createChannel = useCallback(
    (input: ChannelInput) => {
      const name = normalizeChannelName(input.name);
      if (!name)
        throw new Error("Channel names need at least one letter or number.");
      if (
        data.channels.some(
          (channel) => channel.kind === "channel" && channel.name === name,
        )
      ) {
        throw new Error(`#${name} already exists.`);
      }
      const channel: Channel = {
        id: makeId("channel"),
        kind: "channel",
        name,
        topic: input.topic.trim(),
        description: "",
        memberIds: [data.currentUserId],
        isPrivate: input.isPrivate,
        createdAt: new Date().toISOString(),
      };
      setData((current) => ({
        ...current,
        channels: [...current.channels, channel],
      }));
      setActiveChannelId(channel.id);
      setActiveThreadId(null);
      return channel.id;
    },
    [data.channels, data.currentUserId],
  );

  const startDirectMessage = useCallback(
    (memberId: string) => {
      const existing = data.channels.find(
        (channel) =>
          channel.kind === "dm" &&
          channel.memberIds.length === 2 &&
          channel.memberIds.includes(data.currentUserId) &&
          channel.memberIds.includes(memberId),
      );
      if (existing) {
        selectChannel(existing.id);
        return existing.id;
      }
      const member = data.members.find((item) => item.id === memberId);
      const channel: Channel = {
        id: makeId("dm"),
        kind: "dm",
        name: member?.handle ?? "direct-message",
        topic: "",
        description: "",
        memberIds: [data.currentUserId, memberId],
        isPrivate: true,
        createdAt: new Date().toISOString(),
      };
      setData((current) => ({
        ...current,
        channels: [...current.channels, channel],
      }));
      setActiveChannelId(channel.id);
      setActiveThreadId(null);
      return channel.id;
    },
    [data.channels, data.currentUserId, data.members, selectChannel],
  );

  const addMember = useCallback(
    (name: string, title: string) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("A teammate name is required.");
      const baseHandle = normalizeChannelName(trimmed) || "member";
      let handle = baseHandle;
      let suffix = 2;
      while (data.members.some((member) => member.handle === handle)) {
        handle = `${baseHandle}-${suffix}`;
        suffix += 1;
      }
      const palette = [
        "#1264a3",
        "#4a154b",
        "#007a5a",
        "#e01e5a",
        "#e8912d",
        "#611f69",
      ];
      const member: Member = {
        id: makeId("user"),
        name: trimmed,
        handle,
        title: title.trim(),
        color: palette[data.members.length % palette.length],
        presence: "offline",
        status: title.trim() || "New to OpenChat",
      };
      setData((current) => ({
        ...current,
        members: [...current.members, member],
      }));
      return member.id;
    },
    [data.members],
  );

  const updateProfile = useCallback((name: string, status: string) => {
    setData((current) => ({
      ...current,
      members: current.members.map((member) =>
        member.id === current.currentUserId
          ? {
              ...member,
              name: name.trim() || member.name,
              status: status.trim(),
            }
          : member,
      ),
    }));
  }, []);

  const exportWorkspace = useCallback(
    () => JSON.stringify(data, null, 2),
    [data],
  );

  const importWorkspace = useCallback((json: string) => {
    const workspace = parseWorkspace(json);
    setData(workspace);
    setActiveChannelId(firstChannel(workspace));
    setActiveThreadId(null);
  }, []);

  const resetWorkspace = useCallback(() => {
    const workspace = createSeedWorkspace();
    setData(workspace);
    setActiveChannelId(firstChannel(workspace));
    setActiveThreadId(null);
  }, []);

  return {
    hydrated,
    data,
    activeChannelId,
    activeChannel,
    activeThreadId,
    selectChannel,
    openThread: setActiveThreadId,
    closeThread: () => setActiveThreadId(null),
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    toggleSave,
    createChannel,
    startDirectMessage,
    addMember,
    updateProfile,
    exportWorkspace,
    importWorkspace,
    resetWorkspace,
  };
}
