import type { Channel, Member, Message, WorkspaceData } from "./types";

export function makeId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDay(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function sameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

export function sortMessages(messages: Message[]): Message[] {
  return [...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function topLevelMessages(
  messages: Message[],
  channelId: string,
): Message[] {
  return sortMessages(
    messages.filter(
      (message) => message.channelId === channelId && !message.parentId,
    ),
  );
}

export function threadMessages(
  messages: Message[],
  parentId: string,
): Message[] {
  return sortMessages(
    messages.filter((message) => message.parentId === parentId),
  );
}

export function replyCount(messages: Message[], parentId: string): number {
  return messages.filter((message) => message.parentId === parentId).length;
}

export function unreadCount(data: WorkspaceData, channelId: string): number {
  const readAt = Date.parse(data.readAt[channelId] ?? "1970-01-01");
  return data.messages.filter(
    (message) =>
      message.channelId === channelId &&
      !message.parentId &&
      message.authorId !== data.currentUserId &&
      Date.parse(message.createdAt) > readAt,
  ).length;
}

export function toggleReaction(
  messages: Message[],
  messageId: string,
  emoji: string,
  memberId: string,
): Message[] {
  return messages.map((message) => {
    if (message.id !== messageId) return message;
    const existing = message.reactions.find(
      (reaction) => reaction.emoji === emoji,
    );
    if (!existing) {
      return {
        ...message,
        reactions: [...message.reactions, { emoji, memberIds: [memberId] }],
      };
    }
    const hasReacted = existing.memberIds.includes(memberId);
    const memberIds = hasReacted
      ? existing.memberIds.filter((id) => id !== memberId)
      : [...existing.memberIds, memberId];
    const reactions = message.reactions
      .map((reaction) =>
        reaction.emoji === emoji ? { ...reaction, memberIds } : reaction,
      )
      .filter((reaction) => reaction.memberIds.length > 0);
    return { ...message, reactions };
  });
}

export function createMessage(
  channelId: string,
  authorId: string,
  body: string,
  parentId?: string,
): Message {
  return {
    id: makeId("msg"),
    channelId,
    authorId,
    body: body.trim(),
    createdAt: new Date().toISOString(),
    parentId,
    pinned: false,
    saved: false,
    reactions: [],
  };
}

export function channelTitle(
  channel: Channel | undefined,
  members: Member[],
  currentUserId: string,
): string {
  if (!channel) return "Unknown channel";
  if (channel.kind === "channel") return `#${channel.name}`;
  const others = channel.memberIds
    .filter((id) => id !== currentUserId)
    .map((id) => members.find((member) => member.id === id)?.name)
    .filter(Boolean);
  return others.length > 0 ? others.join(", ") : channel.name;
}

export function searchMessages(data: WorkspaceData, query: string): Message[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  return sortMessages(data.messages)
    .reverse()
    .filter((message) => message.body.toLowerCase().includes(normalized))
    .slice(0, 12);
}

export function normalizeChannelName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isWorkspaceData(value: unknown): value is WorkspaceData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as WorkspaceData;
  return (
    typeof candidate.currentUserId === "string" &&
    Array.isArray(candidate.members) &&
    Array.isArray(candidate.channels) &&
    Array.isArray(candidate.messages) &&
    typeof candidate.readAt === "object"
  );
}
