import type { Channel, DirectMessage, Message, User } from '@/lib/types';

export const ME_ID = 'u-me';
export const WORKSPACE_NAME = 'OpenChat HQ';

export const USERS: User[] = [
  { id: ME_ID, name: 'You', handle: 'you', color: '#4f46e5' },
  { id: 'u-ana', name: 'Ana Souza', handle: 'ana', color: '#0d9488' },
  { id: 'u-ben', name: 'Ben Okafor', handle: 'ben', color: '#b45309' },
  { id: 'u-chi', name: 'Chi Nguyen', handle: 'chi', color: '#be185d' },
  { id: 'u-dev', name: 'Dev Patel', handle: 'dev', color: '#0369a1' },
];

export const CHANNELS: Channel[] = [
  {
    id: 'c-general',
    name: 'general',
    topic: 'Company-wide announcements and watercooler chat',
    isPrivate: false,
  },
  {
    id: 'c-random',
    name: 'random',
    topic: 'Off-topic, pets, and hot takes',
    isPrivate: false,
  },
  {
    id: 'c-engineering',
    name: 'engineering',
    topic: 'Builds, reviews, and incident chatter',
    isPrivate: false,
  },
  {
    id: 'c-design',
    name: 'design',
    topic: 'Mockups, critiques, and design-system work',
    isPrivate: false,
  },
  {
    id: 'c-leads',
    name: 'leads-private',
    topic: 'Private channel for team leads',
    isPrivate: true,
  },
];

export const DMS: DirectMessage[] = [
  { id: 'dm-ana', userId: 'u-ana' },
  { id: 'dm-ben', userId: 'u-ben' },
  { id: 'dm-dev', userId: 'u-dev' },
];

const DAY = 86_400_000;
const HOUR = 3_600_000;
// Fixed base keeps seed timestamps deterministic across SSR and client renders.
const BASE_TS = Date.UTC(2026, 11, 20, 12, 0, 0);

const at = (offsetMs: number): number => BASE_TS - offsetMs;

export const SEED_MESSAGES: Message[] = [
  {
    id: 'm-1',
    conversationId: 'c-general',
    authorId: 'u-ana',
    text: 'Morning all — deploy freeze is lifted, ship whenever ready.',
    ts: at(2 * DAY + 4 * HOUR),
  },
  {
    id: 'm-2',
    conversationId: 'c-general',
    authorId: 'u-ben',
    text: 'Thanks! I will tag the release once CI is green.',
    ts: at(2 * DAY + 3.8 * HOUR),
  },
  {
    id: 'm-3',
    conversationId: 'c-general',
    authorId: 'u-chi',
    text: 'Reminder: design crit for the new onboarding flow is at 3pm.',
    ts: at(1 * DAY + 5 * HOUR),
  },
  {
    id: 'm-4',
    conversationId: 'c-general',
    authorId: 'u-dev',
    text: 'Can we get a decision on the dark-mode palette this week?',
    ts: at(1 * DAY + 4.5 * HOUR),
  },
  {
    id: 'm-5',
    conversationId: 'c-general',
    authorId: 'u-ana',
    text: 'Yes — I will write up the tokens tonight.',
    ts: at(1 * DAY + 4 * HOUR),
  },
  {
    id: 'm-6',
    conversationId: 'c-random',
    authorId: 'u-ben',
    text: 'My cat walked across the keyboard and submitted a PR. It was just "asdf" but still.',
    ts: at(1 * DAY + 2 * HOUR),
  },
  {
    id: 'm-7',
    conversationId: 'c-random',
    authorId: 'u-chi',
    text: 'Did it pass review?',
    ts: at(1 * DAY + 1.9 * HOUR),
  },
  {
    id: 'm-8',
    conversationId: 'c-random',
    authorId: 'u-ben',
    text: 'Approve with comments.',
    ts: at(1 * DAY + 1.8 * HOUR),
  },
  {
    id: 'm-9',
    conversationId: 'c-engineering',
    authorId: 'u-dev',
    text: 'The flaky test in notifications is fixed — it was a race on the timer mock.',
    ts: at(20 * HOUR),
  },
  {
    id: 'm-10',
    conversationId: 'c-engineering',
    authorId: 'u-ana',
    text: 'Nice. Let us bump the coverage gate back to 80% then.',
    ts: at(19 * HOUR),
  },
  {
    id: 'm-11',
    conversationId: 'c-engineering',
    authorId: 'u-dev',
    text: 'Already done in the same PR.',
    ts: at(18.5 * HOUR),
  },
  {
    id: 'm-12',
    conversationId: 'c-design',
    authorId: 'u-chi',
    text: 'New icon set explorations are in the shared folder — feedback welcome.',
    ts: at(6 * HOUR),
  },
  {
    id: 'm-13',
    conversationId: 'c-design',
    authorId: 'u-me',
    text: 'The rounded variant reads much better at 16px.',
    ts: at(5 * HOUR),
  },
  {
    id: 'm-14',
    conversationId: 'c-leads',
    authorId: 'u-ana',
    text: 'Heads up: hiring loop for the platform role moves to next week.',
    ts: at(8 * HOUR),
  },
  {
    id: 'm-15',
    conversationId: 'dm-ana',
    authorId: 'u-ana',
    text: 'Did you see the roadmap doc? Left comments on the Q1 section.',
    ts: at(3 * HOUR),
  },
  {
    id: 'm-16',
    conversationId: 'dm-ana',
    authorId: 'u-me',
    text: 'Just finished — the infra bets look solid.',
    ts: at(2.5 * HOUR),
  },
  {
    id: 'm-17',
    conversationId: 'dm-ben',
    authorId: 'u-ben',
    text: 'Release checklist is ready for review whenever you are free.',
    ts: at(7 * HOUR),
  },
  {
    id: 'm-18',
    conversationId: 'dm-dev',
    authorId: 'u-dev',
    text: 'Pair on the websocket reconnect logic after standup?',
    ts: at(1 * HOUR),
  },
];

export const DEFAULT_CONVERSATION_ID = 'c-general';

export const userById = (id: string): User =>
  USERS.find((user) => user.id === id) ?? USERS[0];

export const channelById = (id: string): Channel | undefined =>
  CHANNELS.find((channel) => channel.id === id);

export const dmById = (id: string): DirectMessage | undefined =>
  DMS.find((dm) => dm.id === id);

export const conversationTitle = (id: string): string => {
  const channel = channelById(id);
  if (channel)
    return channel.isPrivate ? `🔒 ${channel.name}` : `#${channel.name}`;
  const dm = dmById(id);
  if (dm) return userById(dm.userId).name;
  return id;
};
