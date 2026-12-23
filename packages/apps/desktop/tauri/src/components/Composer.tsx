"use client";

import { useRef, useState } from "react";
import {
  PiCode,
  PiLink,
  PiPaperPlaneTilt,
  PiSmiley,
  PiTextB,
  PiTextItalic,
} from "react-icons/pi";

import { channelTitle } from "@/lib/chat";
import type { ChatState } from "@/lib/useChat";

export default function Composer({
  chat,
  parentId,
  compact = false,
}: {
  chat: ChatState;
  parentId?: string;
  compact?: boolean;
}) {
  const [body, setBody] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const title = channelTitle(
    chat.activeChannel,
    chat.data.members,
    chat.data.currentUserId,
  );

  const send = () => {
    if (!body.trim()) return;
    chat.sendMessage(body, parentId);
    setBody("");
    areaRef.current?.focus();
  };

  const surround = (before: string, after = before) => {
    const area = areaRef.current;
    if (!area) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selected = body.slice(start, end) || "text";
    const next = `${body.slice(0, start)}${before}${selected}${after}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  };

  return (
    <div className={compact ? "p-3 pt-2" : "p-4 pt-2"}>
      <div className="composer-shell border-base-content/20 bg-base-100 relative rounded-xl border shadow-sm">
        <textarea
          ref={areaRef}
          className="textarea min-h-11 max-h-44 w-full resize-none border-0 bg-transparent px-3 py-2.5 text-sm outline-none focus:shadow-none"
          placeholder={parentId ? "Reply in thread" : `Message ${title}`}
          value={body}
          rows={compact ? 2 : 1}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />

        {emojiOpen ? (
          <div className="border-base-content/10 bg-base-100 absolute bottom-12 left-2 z-20 grid w-64 grid-cols-8 gap-1 rounded-xl border p-2 shadow-xl">
            {[
              "😀",
              "😂",
              "🙂",
              "😍",
              "🤔",
              "👍",
              "👏",
              "🙏",
              "🚀",
              "✨",
              "✅",
              "🎉",
              "🔥",
              "💯",
              "❤️",
              "👀",
            ].map((emoji) => (
              <button
                key={emoji}
                className="btn btn-sm btn-ghost btn-square"
                aria-label={`Insert ${emoji}`}
                onClick={() => {
                  setBody((value) => `${value}${emoji}`);
                  setEmojiOpen(false);
                  areaRef.current?.focus();
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between px-2 pb-2">
          <div className="flex items-center gap-0.5">
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Bold"
              onClick={() => surround("*")}
            >
              <PiTextB />
            </button>
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Italic"
              onClick={() => surround("_")}
            >
              <PiTextItalic />
            </button>
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Code"
              onClick={() => surround("`")}
            >
              <PiCode />
            </button>
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Insert link"
              onClick={() => surround("[", "](https://)")}
            >
              <PiLink />
            </button>
            <button
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Insert emoji"
              onClick={() => setEmojiOpen((open) => !open)}
            >
              <PiSmiley />
            </button>
          </div>
          <button
            className="btn btn-sm btn-primary btn-square"
            aria-label="Send message"
            disabled={!body.trim()}
            onClick={send}
          >
            <PiPaperPlaneTilt className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
