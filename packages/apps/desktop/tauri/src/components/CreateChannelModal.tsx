"use client";

import { useState } from "react";

import type { ChatState } from "@/lib/useChat";
import { Modal } from "./ui";

export default function CreateChannelModal({
  chat,
  onClose,
}: {
  chat: ChatState;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState("");

  const submit = () => {
    try {
      chat.createChannel({ name, topic, isPrivate });
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to create channel",
      );
    }
  };

  return (
    <Modal title="Create a channel" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Name</span>
          <input
            className="input input-bordered w-full"
            placeholder="product-updates"
            value={name}
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
          <span className="label-text-alt text-base-content/50 mt-1">
            Lowercase letters, numbers, hyphens and underscores.
          </span>
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Topic</span>
          <input
            className="input input-bordered w-full"
            placeholder="What is this channel about?"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-base-content/10 p-3">
          <span>
            <span className="block text-sm font-semibold">Private channel</span>
            <span className="text-base-content/55 text-xs">
              Only invited members can see it.
            </span>
          </span>
          <input
            type="checkbox"
            className="toggle"
            checked={isPrivate}
            onChange={(event) => setIsPrivate(event.target.checked)}
          />
        </label>
        {error ? (
          <div className="alert alert-error text-sm">{error}</div>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!name.trim()}
          >
            Create channel
          </button>
        </div>
      </form>
    </Modal>
  );
}
