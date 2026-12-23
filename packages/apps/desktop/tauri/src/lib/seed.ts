import type { Channel, Member, Message, WorkspaceData } from "./types";

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

const members: Member[] = [
  {
    id: "u-you",
    name: "You",
    handle: "you",
    title: "Workspace owner",
    color: "#1264a3",
    presence: "online",
    status: "Building OpenChat",
  },
  {
    id: "u-lin",
    name: "Lin Chen",
    handle: "lin",
    title: "Product designer",
    color: "#4a154b",
    presence: "online",
    status: "In design review",
  },
  {
    id: "u-priya",
    name: "Priya Shah",
    handle: "priya",
    title: "Engineering lead",
    color: "#007a5a",
    presence: "online",
    status: "Deploying",
  },
  {
    id: "u-marcus",
    name: "Marcus Webb",
    handle: "marcus",
    title: "Product manager",
    color: "#e01e5a",
    presence: "away",
    status: "Back at 2 PM",
  },
  {
    id: "u-sofia",
    name: "Sofia Rivera",
    handle: "sofia",
    title: "Customer success",
    color: "#e8912d",
    presence: "offline",
    status: "Offline",
  },
];

const channels: Channel[] = [
  {
    id: "c-general",
    kind: "channel",
    name: "general",
    topic: "Company-wide announcements and weekly priorities",
    description: "The front door for everyone in the workspace.",
    memberIds: members.map((member) => member.id),
    isPrivate: false,
    createdAt: minutesAgo(30_000),
  },
  {
    id: "c-engineering",
    kind: "channel",
    name: "engineering",
    topic: "Shipping realtime chat without operational complexity",
    description:
      "Architecture, implementation details and release coordination.",
    memberIds: ["u-you", "u-priya", "u-lin"],
    isPrivate: false,
    createdAt: minutesAgo(29_000),
  },
  {
    id: "c-design",
    kind: "channel",
    name: "design",
    topic: "Making dense collaboration feel calm",
    description: "Interface explorations, copy and product polish.",
    memberIds: ["u-you", "u-lin", "u-marcus"],
    isPrivate: false,
    createdAt: minutesAgo(28_000),
  },
  {
    id: "c-random",
    kind: "channel",
    name: "random",
    topic: "Coffee, photos and everything else",
    description: "Non-work conversation.",
    memberIds: members.map((member) => member.id),
    isPrivate: false,
    createdAt: minutesAgo(27_000),
  },
  {
    id: "dm-lin",
    kind: "dm",
    name: "lin",
    topic: "",
    description: "",
    memberIds: ["u-you", "u-lin"],
    isPrivate: true,
    createdAt: minutesAgo(20_000),
  },
  {
    id: "dm-priya",
    kind: "dm",
    name: "priya",
    topic: "",
    description: "",
    memberIds: ["u-you", "u-priya"],
    isPrivate: true,
    createdAt: minutesAgo(19_000),
  },
];

function message(
  id: string,
  channelId: string,
  authorId: string,
  body: string,
  minutes: number,
  extra: Partial<Message> = {},
): Message {
  return {
    id,
    channelId,
    authorId,
    body,
    createdAt: minutesAgo(minutes),
    pinned: false,
    saved: false,
    reactions: [],
    ...extra,
  };
}

const messages: Message[] = [
  message(
    "m-1",
    "c-general",
    "u-marcus",
    "Morning everyone. The self-hosted workspace pilot starts today — please add migration feedback in threads.",
    212,
    {
      pinned: true,
      reactions: [
        { emoji: "🚀", memberIds: ["u-lin", "u-priya", "u-you"] },
        { emoji: "👀", memberIds: ["u-sofia"] },
      ],
    },
  ),
  message(
    "m-2",
    "c-general",
    "u-lin",
    "I posted the empty-state illustrations. The goal is friendly, but still dense enough for power users.",
    184,
    { reactions: [{ emoji: "✨", memberIds: ["u-marcus"] }] },
  ),
  message(
    "m-3",
    "c-general",
    "u-you",
    "Agreed. I am going to keep the first release local-first so admins can evaluate it before wiring an external database.",
    172,
  ),
  message(
    "m-4",
    "c-general",
    "u-priya",
    "Can we make export/import obvious? Self-hosting users always ask about backups first.",
    151,
    { parentId: "m-3" },
  ),
  message(
    "m-5",
    "c-general",
    "u-you",
    "Yes — JSON export and restore are in workspace settings.",
    146,
    { parentId: "m-3" },
  ),
  message(
    "m-6",
    "c-engineering",
    "u-priya",
    "Realtime notes: presence should be small metadata, not part of every message payload.",
    118,
    { pinned: true },
  ),
  message(
    "m-7",
    "c-engineering",
    "u-you",
    "I split channel state from message state. That also makes localStorage sync across tabs inexpensive.",
    96,
  ),
  message(
    "m-8",
    "c-engineering",
    "u-priya",
    "Nice. Keep the API boundary clean so SQLite/Postgres can replace browser persistence later.",
    88,
    { reactions: [{ emoji: "💯", memberIds: ["u-you"] }] },
  ),
  message(
    "m-9",
    "c-design",
    "u-lin",
    "Slack density works because messages are quiet and actions appear only on hover. I preserved that pattern here.",
    74,
  ),
  message(
    "m-10",
    "c-design",
    "u-marcus",
    "The aubergine sidebar is instantly recognizable. Can we keep the content area neutral?",
    61,
  ),
  message(
    "m-11",
    "dm-lin",
    "u-lin",
    "Quick thought: thread replies should use the same composer, just with context. Feels much less modal.",
    42,
  ),
  message(
    "m-12",
    "dm-lin",
    "u-you",
    "Exactly what I implemented. Keyboard shortcut is command/control + K for search too.",
    34,
  ),
  message(
    "m-13",
    "dm-priya",
    "u-priya",
    "I can review the persistence layer after lunch. Add a few tests around reactions and unread counts.",
    24,
  ),
];

export function createSeedWorkspace(): WorkspaceData {
  return {
    currentUserId: "u-you",
    members: members.map((member) => ({ ...member })),
    channels: channels.map((channel) => ({
      ...channel,
      memberIds: [...channel.memberIds],
    })),
    messages: messages.map((item) => ({
      ...item,
      reactions: item.reactions.map((reaction) => ({
        ...reaction,
        memberIds: [...reaction.memberIds],
      })),
    })),
    readAt: {
      "c-general": minutesAgo(1),
      "c-engineering": minutesAgo(0),
      "c-design": minutesAgo(0),
      "c-random": minutesAgo(0),
      "dm-lin": minutesAgo(0),
      "dm-priya": minutesAgo(0),
    },
  };
}
