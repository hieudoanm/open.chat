"use client";

import { PiBookmarkSimple, PiX } from "react-icons/pi";

import { channelTitle, formatTime, sortMessages } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";
import { Modal } from "./ui";

export default function SavedMessagesModal({
  chat,
  onClose,
}: {
  chat: ChatState;
  onClose: () => void;
}) {
  const saved = sortMessages(
    chat.data.messages.filter((message) => message.saved),
  ).reverse();

  return (
    <Modal title="Saved items" onClose={onClose} wide>
      {saved.length === 0 ? (
        <div className="grid place-items-center px-6 py-12 text-center">
          <PiBookmarkSimple className="text-base-content/30 mb-3 size-9" />
          <h3 className="font-semibold">No saved messages yet</h3>
          <p className="text-base-content/55 mt-1 max-w-sm text-sm">
            Use the bookmark action on any message to keep it here for later.
          </p>
        </div>
      ) : (
        <div className="max-h-[55vh] space-y-2 overflow-y-auto">
          {saved.map((message) => {
            const author = chat.data.members.find(
              (member) => member.id === message.authorId,
            );
            const channel = chat.data.channels.find(
              (item) => item.id === message.channelId,
            );
            return (
              <div
                key={message.id}
                className="border-base-content/10 rounded-xl border p-3"
              >
                <div className="mb-1 flex items-center gap-2 text-xs">
                  <span className="font-semibold">
                    {author?.name ?? "Unknown"}
                  </span>
                  <span className="text-base-content/45">
                    {channelTitle(
                      channel,
                      chat.data.members,
                      chat.data.currentUserId,
                    )}{" "}
                    · {formatTime(message.createdAt)}
                  </span>
                  <div className="flex-1" />
                  <button
                    className="btn btn-xs btn-ghost btn-square"
                    aria-label="Remove saved message"
                    onClick={() => chat.toggleSave(message.id)}
                  >
                    <PiX />
                  </button>
                </div>
                <button
                  className="w-full text-left text-sm leading-6 hover:underline"
                  onClick={() => {
                    chat.selectChannel(message.channelId);
                    if (message.parentId) chat.openThread(message.parentId);
                    onClose();
                  }}
                >
                  {message.body}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
