'use client';

import type { FC } from 'react';
import CallPanel from '@/components/chat/CallPanel';
import Composer from '@/components/chat/Composer';
import MessageList from '@/components/chat/MessageList';
import Sidebar from '@/components/chat/Sidebar';
import { useCall } from '@/lib/useCall';
import { useChat } from '@/lib/useChat';

const ChatApp: FC = () => {
  const state = useChat();
  const call = useCall(state.activeId);

  return (
    <div className="bg-base-100 relative flex h-dvh overflow-hidden">
      <Sidebar state={state} />
      <main className="flex min-w-0 flex-1 flex-col">
        <MessageList state={state} call={call} />
        <Composer state={state} />
      </main>
      <CallPanel
        call={call}
        users={state.users}
        meId={state.meId}
        conversationId={state.activeId}
      />
    </div>
  );
};

export default ChatApp;
