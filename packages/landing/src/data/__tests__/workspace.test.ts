import { describe, expect, it } from 'vitest';
import {
  CHANNELS,
  DEFAULT_CONVERSATION_ID,
  DMS,
  ME_ID,
  SEED_MESSAGES,
  USERS,
  conversationTitle,
} from '@/data/workspace';

describe('workspace seed data', () => {
  it('has unique user, channel, and DM ids', () => {
    const ids = [
      ...USERS.map((u) => u.id),
      ...CHANNELS.map((c) => c.id),
      ...DMS.map((d) => d.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes the current user', () => {
    expect(USERS.some((user) => user.id === ME_ID)).toBe(true);
  });

  it('keeps every message inside a known conversation', () => {
    const conversationIds = new Set([
      ...CHANNELS.map((c) => c.id),
      ...DMS.map((d) => d.id),
    ]);
    for (const message of SEED_MESSAGES) {
      expect(conversationIds.has(message.conversationId)).toBe(true);
    }
  });

  it('keeps every message author a known user', () => {
    const userIds = new Set(USERS.map((u) => u.id));
    for (const message of SEED_MESSAGES) {
      expect(userIds.has(message.authorId)).toBe(true);
    }
  });

  it('defaults to an existing channel', () => {
    expect(CHANNELS.some((c) => c.id === DEFAULT_CONVERSATION_ID)).toBe(true);
  });

  it('resolves conversation titles', () => {
    expect(conversationTitle('c-general')).toBe('#general');
    expect(conversationTitle('c-leads')).toContain('leads-private');
    expect(conversationTitle('dm-ana')).toBe('Ana Souza');
    expect(conversationTitle('missing')).toBe('missing');
  });

  it('falls back to the first user for unknown ids', async () => {
    const { userById } = await import('@/data/workspace');
    expect(userById('nobody').id).toBe('u-me');
    expect(userById('u-ana').name).toBe('Ana Souza');
  });
});
