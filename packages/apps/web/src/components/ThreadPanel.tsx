"use client";

import { PiX } from "react-icons/pi";

import { formatTime, threadMessages } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";
import Composer from "./Composer";
import { Avatar } from "./ui";

export default function ThreadPanel({ chat }: { chat: ChatState }) {
  const parent = chat.data.messages.find(
    (message) => message.id === chat.activeThreadId,
  );
  if (!parent) return null;
  const replies = threadMessages(chat.data.messages, parent.id);
  const parentAuthor = chat.data.members.find(
    (member) => member.id === parent.authorId,
  );

  return (
    <aside className="border-base-content/10 bg-base-100 fixed inset-y-0 right-0 z-40 flex w-full max-w-md shrink-0 flex-col border-l shadow-2xl lg:static lg:z-auto lg:w-96 lg:shadow-none">
      <div className="border-base-content/10 flex h-14 shrink-0 items-center justify-between border-b px-4">
        <div>
          <h2 className="font-bold">Thread</h2>
          <p className="text-base-content/50 text-xs">
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </p>
        </div>
        <button
          className="btn btn-sm btn-ghost btn-square"
          aria-label="Close thread"
          onClick={chat.closeThread}
        >
          <PiX />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <article className="border-base-content/10 mb-4 flex gap-3 border-b pb-4">
          <Avatar member={parentAuthor} size="size-9" presence={false} />
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold">
                {parentAuthor?.name ?? "Unknown"}
              </span>
              <span className="text-base-content/45 text-xs">
                {formatTime(parent.createdAt)}
              </span>
            </div>
            <p className="message-body text-sm leading-6 break-words whitespace-pre-wrap">
              {parent.body}
            </p>
          </div>
        </article>
        <div className="space-y-4">
          {replies.map((reply) => {
            const author = chat.data.members.find(
              (member) => member.id === reply.authorId,
            );
            return (
              <article key={reply.id} className="flex gap-3">
                <Avatar member={author} size="size-8" presence={false} />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold">
                      {author?.name ?? "Unknown"}
                    </span>
                    <span className="text-base-content/45 text-xs">
                      {formatTime(reply.createdAt)}
                    </span>
                  </div>
                  <p className="message-body text-sm leading-6 break-words whitespace-pre-wrap">
                    {reply.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <Composer key={parent.id} chat={chat} parentId={parent.id} compact />
    </aside>
  );
}
