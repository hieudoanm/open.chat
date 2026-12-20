export type Presence = "online" | "away" | "offline";

export interface Member {
  id: string;
  name: string;
  handle: string;
  title: string;
  color: string;
  presence: Presence;
  status: string;
}

export interface Channel {
  id: string;
  kind: "channel" | "dm";
  name: string;
  topic: string;
  description: string;
  memberIds: string[];
  isPrivate: boolean;
  createdAt: string;
}

export interface Reaction {
  emoji: string;
  memberIds: string[];
}

export interface Message {
  id: string;
  channelId: string;
  authorId: string;
  body: string;
  createdAt: string;
  editedAt?: string;
  parentId?: string;
  pinned: boolean;
  saved: boolean;
  reactions: Reaction[];
}

export interface WorkspaceData {
  currentUserId: string;
  members: Member[];
  channels: Channel[];
  messages: Message[];
  readAt: Record<string, string>;
}

export interface ChannelInput {
  name: string;
  topic: string;
  isPrivate: boolean;
}
