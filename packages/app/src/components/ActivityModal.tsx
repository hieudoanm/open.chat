"use client";

import { PiClockCounterClockwise } from "react-icons/pi";

import { channelTitle, formatTime, sortMessages } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";
import { Modal } from "./ui";

export default function ActivityModal({
  chat,
  onClose,
}: {
  chat: ChatState;
  onClose: () => void;
}) {
  const activity = sortMessages(chat.data.messages).reverse().slice(0, 20);

  return (
    <Modal title="Recent activity" onClose={onClose} wide>
      {activity.length === 0 ? (
        <div className="grid place-items-center px-6 py-12 text-center">
          <PiClockCounterClockwise className="text-base-content/30 mb-3 size-9" />
          <h3 className="font-semibold">No activity yet</h3>
          <p className="text-base-content/55 mt-1 max-w-sm text-sm">
            Messages and thread replies across the workspace will appear here.
          </p>
        </div>
      ) : (
        <div className="max-h-[55vh] space-y-2 overflow-y-auto">
          {activity.map((message) => {
            const author = chat.data.members.find(
              (member) => member.id === message.authorId,
            );
            const channel = chat.data.channels.find(
              (item) => item.id === message.channelId,
            );
            return (
              <button
                key={message.id}
                className="border-base-content/10 hover:bg-base-200 block w-full rounded-xl border p-3 text-left"
                onClick={() => {
                  chat.selectChannel(message.channelId);
                  if (message.parentId) chat.openThread(message.parentId);
                  onClose();
                }}
              >
                <span className="mb-1 flex items-center gap-2 text-xs">
                  <span className="font-semibold">
                    {author?.name ?? "Unknown"}
                  </span>
                  <span className="text-base-content/45">
                    {message.parentId ? "replied in" : "posted in"}{" "}
                    {channelTitle(
                      channel,
                      chat.data.members,
                      chat.data.currentUserId,
                    )}{" "}
                    · {formatTime(message.createdAt)}
                  </span>
                </span>
                <span className="line-clamp-2 text-sm leading-6">
                  {message.body}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
