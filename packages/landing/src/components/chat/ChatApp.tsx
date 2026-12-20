'use client';

import type { FC } from 'react';
import Composer from '@/components/chat/Composer';
import MessageList from '@/components/chat/MessageList';
import Sidebar from '@/components/chat/Sidebar';
import { useChat } from '@/lib/useChat';

const ChatApp: FC = () => {
  const state = useChat();

  return (
    <div className="bg-base-100 flex h-dvh overflow-hidden">
      <Sidebar state={state} />
      <main className="flex min-w-0 flex-1 flex-col">
        <MessageList state={state} />
        <Composer state={state} />
      </main>
    </div>
  );
};

export default ChatApp;
