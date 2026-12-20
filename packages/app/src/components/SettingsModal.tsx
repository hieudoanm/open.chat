"use client";

import { useRef, useState } from "react";
import {
  PiDownloadSimple,
  PiMoon,
  PiSun,
  PiUploadSimple,
} from "react-icons/pi";

import type { ChatState } from "@/lib/useChat";
import { Modal } from "./ui";

export default function SettingsModal({
  chat,
  theme,
  onThemeChange,
  onClose,
}: {
  chat: ChatState;
  theme: "light" | "dark";
  onThemeChange: (theme: "light" | "dark") => void;
  onClose: () => void;
}) {
  const user = chat.data.members.find(
    (member) => member.id === chat.data.currentUserId,
  );
  const [name, setName] = useState(user?.name ?? "You");
  const [status, setStatus] = useState(user?.status ?? "");
  const [importText, setImportText] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([chat.exportWorkspace()], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `openchat-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const restore = (json: string) => {
    try {
      chat.importWorkspace(json);
      setError("");
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to import workspace",
      );
    }
  };

  return (
    <Modal title="Workspace settings" onClose={onClose} wide>
      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h3 className="mb-3 font-semibold">Profile</h3>
          <label className="form-control mb-3">
            <span className="label-text mb-1 text-sm">Display name</span>
            <input
              className="input input-bordered"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="form-control mb-3">
            <span className="label-text mb-1 text-sm">Status</span>
            <input
              className="input input-bordered"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            />
          </label>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => chat.updateProfile(name, status)}
          >
            Save profile
          </button>

          <h3 className="mt-7 mb-3 font-semibold">Appearance</h3>
          <div className="join">
            <button
              className={`btn join-item btn-sm ${theme === "light" ? "btn-primary" : "btn-outline"}`}
              onClick={() => onThemeChange("light")}
            >
              <PiSun /> Light
            </button>
            <button
              className={`btn join-item btn-sm ${theme === "dark" ? "btn-primary" : "btn-outline"}`}
              onClick={() => onThemeChange("dark")}
            >
              <PiMoon /> Dark
            </button>
          </div>
        </section>

        <section>
          <h3 className="mb-3 font-semibold">Self-hosted data</h3>
          <p className="text-base-content/60 mb-3 text-sm">
            Export a complete JSON backup, restore it on another installation,
            or reset this browser workspace back to the demo seed.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-sm btn-outline" onClick={download}>
              <PiDownloadSimple /> Export JSON
            </button>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => fileRef.current?.click()}
            >
              <PiUploadSimple /> Import file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) restore(await file.text());
                event.target.value = "";
              }}
            />
          </div>
          <textarea
            className="textarea textarea-bordered mt-3 h-28 w-full font-mono text-xs"
            placeholder="Paste exported workspace JSON here"
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              className="btn btn-sm btn-outline"
              disabled={!importText.trim()}
              onClick={() => restore(importText)}
            >
              Restore pasted JSON
            </button>
          </div>
          {error ? (
            <div className="alert alert-error mt-3 text-sm">{error}</div>
          ) : null}
          <div className="border-error/25 mt-5 rounded-lg border p-3">
            <h4 className="text-error text-sm font-semibold">Danger zone</h4>
            <button
              className="btn btn-sm btn-error btn-outline mt-2"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset this workspace and replace all local messages with demo data?",
                  )
                ) {
                  chat.resetWorkspace();
                  onClose();
                }
              }}
            >
              Reset demo workspace
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}
