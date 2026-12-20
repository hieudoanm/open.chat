'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  CHANNELS,
  DEFAULT_CONVERSATION_ID,
  DMS,
  ME_ID,
  SEED_MESSAGES,
  USERS,
} from '@/data/workspace';
import type { Channel, DirectMessage, Message, User } from '@/lib/types';

export interface ChatState {
  users: User[];
  channels: Channel[];
  dms: DirectMessage[];
  meId: string;
  activeId: string;
  messages: Record<string, Message[]>;
  setActive: (id: string) => void;
  sendMessage: (conversationId: string, text: string) => void;
}

const sortMessages = (messages: Message[]): Message[] =>
  [...messages].sort((a, b) => a.ts - b.ts);

const seedMessageMap = (): Record<string, Message[]> => {
  const map: Record<string, Message[]> = {};
  for (const message of SEED_MESSAGES) {
    (map[message.conversationId] ??= []).push(message);
  }
  for (const key of Object.keys(map)) {
    map[key] = sortMessages(map[key]);
  }
  return map;
};

export const useChat = (): ChatState => {
  const [activeId, setActiveId] = useState(DEFAULT_CONVERSATION_ID);
  const [messages, setMessages] =
    useState<Record<string, Message[]>>(seedMessageMap);

  const setActive = useCallback((id: string) => setActiveId(id), []);

  const sendMessage = useCallback((conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const message: Message = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      conversationId,
      authorId: ME_ID,
      text: trimmed,
      ts: Date.now(),
    };
    setMessages((current) => ({
      ...current,
      [conversationId]: sortMessages([
        ...(current[conversationId] ?? []),
        message,
      ]),
    }));
  }, []);

  return useMemo(
    () => ({
      users: USERS,
      channels: CHANNELS,
      dms: DMS,
      meId: ME_ID,
      activeId,
      messages,
      setActive,
      sendMessage,
    }),
    [activeId, messages, setActive, sendMessage]
  );
};
