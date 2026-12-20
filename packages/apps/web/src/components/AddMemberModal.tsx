"use client";

import { useState } from "react";

import type { ChatState } from "@/lib/useChat";
import { Modal } from "./ui";

export default function AddMemberModal({
  chat,
  onClose,
}: {
  chat: ChatState;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    try {
      const memberId = chat.addMember(name, title);
      chat.startDirectMessage(memberId);
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to add teammate",
      );
    }
  };

  return (
    <Modal title="Add a teammate" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="text-base-content/60 text-sm">
          Add a local teammate to this self-hosted demo workspace. They become
          available for direct messages immediately.
        </p>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Full name</span>
          <input
            className="input input-bordered w-full"
            placeholder="Ada Lovelace"
            value={name}
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Role or title</span>
          <input
            className="input input-bordered w-full"
            placeholder="Infrastructure engineer"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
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
            Add teammate
          </button>
        </div>
      </form>
    </Modal>
  );
}
