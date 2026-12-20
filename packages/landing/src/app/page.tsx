import type { Metadata } from 'next';
import ChatApp from '@/components/chat/ChatApp';

export const metadata: Metadata = {
  description:
    'Open Chat workspace — channels, direct messages, and a keyboard-first composer. A clean-room team chat that runs entirely in your browser.',
  alternates: { canonical: '/' },
};

export default function Home() {
  return <ChatApp />;
}
