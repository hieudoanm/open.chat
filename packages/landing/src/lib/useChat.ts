'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchBootstrap,
  fetchMessages,
  getApiBase,
  postMessage,
} from '@/lib/api';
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
  /** True once the backend workspace has loaded (false = seed/offline). */
  online: boolean;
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

/**
 * Chat state seeded from static data, upgraded to the Rust backend when one
 * is reachable. `sendMessage` posts to the API when online (replacing the
 * optimistic local echo with the server copy) and falls back to local-only
 * appends when offline or when the request fails.
 */
export const useChat = (): ChatState => {
  const [activeId, setActiveId] = useState(DEFAULT_CONVERSATION_ID);
  const [users, setUsers] = useState<User[]>(USERS);
  const [channels, setChannels] = useState<Channel[]>(CHANNELS);
  const [dms, setDms] = useState<DirectMessage[]>(DMS);
  const [online, setOnline] = useState(false);
  const [messages, setMessages] =
    useState<Record<string, Message[]>>(seedMessageMap);

  // Load the backend workspace once on mount; keep seed data on any failure.
  useEffect(() => {
    if (!getApiBase() || typeof window === 'undefined') return;
    let cancelled = false;
    (async () => {
      try {
        const bootstrap = await fetchBootstrap();
        const conversationIds = [
          ...bootstrap.channels.map((c) => c.id),
          ...bootstrap.dms.map((d) => d.id),
        ];
        const loaded = await Promise.all(
          conversationIds.map(async (id) => {
            try {
              return [id, await fetchMessages(id, { limit: 200 })] as const;
            } catch {
              return [id, [] as Message[]] as const;
            }
          })
        );
        if (cancelled) return;
        setUsers(bootstrap.users);
        setChannels(bootstrap.channels);
        setDms(bootstrap.dms);
        setMessages(
          Object.fromEntries(
            loaded.map(([id, list]) => [id, sortMessages(list)])
          )
        );
        setOnline(true);
      } catch {
        // Backend unreachable — stay on seed data.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setActive = useCallback((id: string) => setActiveId(id), []);

  const sendMessage = useCallback(
    (conversationId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const local: Message = {
        id: `m-local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conversationId,
        authorId: ME_ID,
        text: trimmed,
        ts: Date.now(),
      };
      const append = (message: Message) =>
        setMessages((current) => ({
          ...current,
          [conversationId]: sortMessages([
            ...(current[conversationId] ?? []),
            message,
          ]),
        }));

      if (!online) {
        append(local);
        return;
      }

      // Optimistic echo; swapped for the server copy on success, kept on
      // failure so the message is never lost.
      append(local);
      void postMessage(conversationId, { authorId: ME_ID, text: trimmed })
        .then((server) => {
          setMessages((current) => {
            const list = (current[conversationId] ?? []).filter(
              (m) => m.id !== local.id
            );
            return {
              ...current,
              [conversationId]: sortMessages([...list, server]),
            };
          });
        })
        .catch(() => {});
    },
    [online]
  );

  return useMemo(
    () => ({
      users,
      channels,
      dms,
      meId: ME_ID,
      activeId,
      messages,
      online,
      setActive,
      sendMessage,
    }),
    [users, channels, dms, activeId, messages, online, setActive, sendMessage]
  );
};
