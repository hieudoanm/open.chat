export interface User {
  id: string;
  name: string;
  handle: string;
  color: string;
}

export interface Channel {
  id: string;
  name: string;
  topic: string;
  isPrivate: boolean;
}

export interface DirectMessage {
  id: string;
  userId: string;
}

export interface Message {
  id: string;
  conversationId: string;
  authorId: string;
  text: string;
  ts: number;
}

export type ConversationKind = 'channel' | 'dm';

export interface ConversationRef {
  id: string;
  kind: ConversationKind;
}
