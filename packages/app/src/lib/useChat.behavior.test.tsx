import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useChat } from "./useChat";

async function renderChat() {
  const hook = renderHook(() => useChat());
  await waitFor(() => expect(hook.result.current.hydrated).toBe(true));
  return hook;
}

describe("useChat workspace behavior", () => {
  it("validates channel creation and duplicate names", async () => {
    const { result } = await renderChat();
    expect(() =>
      result.current.createChannel({
        name: "!!!",
        topic: "",
        isPrivate: false,
      }),
    ).toThrow("at least one letter or number");
    expect(() =>
      result.current.createChannel({
        name: "general",
        topic: "",
        isPrivate: false,
      }),
    ).toThrow("#general already exists");
  });

  it("creates unique handles for duplicate teammates", async () => {
    const { result } = await renderChat();
    let first = "";
    let second = "";
    act(() => {
      first = result.current.addMember("Lin Chen", "Designer");
    });
    act(() => {
      second = result.current.addMember("Lin Chen", "Designer");
    });
    const handles = result.current.data.members
      .filter((member) => [first, second].includes(member.id))
      .map((member) => member.handle);
    expect(handles).toEqual(["lin-chen", "lin-chen-2"]);
    expect(() => result.current.addMember(" ", "")).toThrow(
      "A teammate name is required",
    );
  });

  it("reuses existing direct messages and creates missing ones", async () => {
    const { result } = await renderChat();
    let existing = "";
    act(() => {
      existing = result.current.startDirectMessage("u-lin");
    });
    expect(existing).toBe("dm-lin");
    expect(result.current.activeChannelId).toBe("dm-lin");

    let memberId = "";
    act(() => {
      memberId = result.current.addMember("Grace Hopper", "Compiler engineer");
    });
    let created = "";
    act(() => {
      created = result.current.startDirectMessage(memberId);
    });
    expect(created).not.toBe("dm-lin");
    expect(result.current.activeChannelId).toBe(created);
    expect(
      result.current.data.channels.find((channel) => channel.id === created)
        ?.name,
    ).toBe("grace-hopper");
  });

  it("edits, pins, saves, and deletes messages", async () => {
    const { result } = await renderChat();

    act(() => result.current.editMessage("m-3", "   "));
    expect(
      result.current.data.messages.find((message) => message.id === "m-3")
        ?.editedAt,
    ).toBeUndefined();

    act(() => result.current.editMessage("m-3", "Updated local-first plan"));
    expect(
      result.current.data.messages.find((message) => message.id === "m-3")
        ?.editedAt,
    ).toBeTruthy();

    act(() => result.current.togglePin("m-2"));
    expect(
      result.current.data.messages.find((message) => message.id === "m-2")
        ?.pinned,
    ).toBe(true);

    act(() => result.current.toggleSave("m-2"));
    expect(
      result.current.data.messages.find((message) => message.id === "m-2")
        ?.saved,
    ).toBe(true);
    act(() => result.current.toggleSave("m-2"));
    expect(
      result.current.data.messages.find((message) => message.id === "m-2")
        ?.saved,
    ).toBe(false);

    act(() => {
      result.current.openThread("m-3");
      result.current.deleteMessage("m-3");
    });
    expect(
      result.current.data.messages.some(
        (message) => message.id === "m-3" || message.parentId === "m-3",
      ),
    ).toBe(false);
    expect(result.current.activeThreadId).toBeNull();
  });

  it("updates the current user profile with fallbacks", async () => {
    const { result } = await renderChat();
    act(() => result.current.updateProfile("OpenChat Admin", "Available"));
    let currentUser = result.current.data.members.find(
      (member) => member.id === result.current.data.currentUserId,
    );
    expect(currentUser?.name).toBe("OpenChat Admin");
    expect(currentUser?.status).toBe("Available");

    act(() => result.current.updateProfile(" ", "  "));
    currentUser = result.current.data.members.find(
      (member) => member.id === result.current.data.currentUserId,
    );
    expect(currentUser?.name).toBe("OpenChat Admin");
    expect(currentUser?.status).toBe("");
  });

  it("removes malformed stored workspaces during hydration", async () => {
    window.localStorage.setItem("openchat.workspace.v1", "not-json");
    const { result } = await renderChat();
    expect(window.localStorage.getItem("openchat.workspace.v1")).not.toBe(
      "not-json",
    );
    expect(result.current.data.channels.length).toBeGreaterThan(0);
  });

  it("syncs valid storage events and ignores malformed ones", async () => {
    const { result } = await renderChat();
    const workspace = JSON.parse(result.current.exportWorkspace()) as {
      messages: unknown[];
    };
    workspace.messages = [];
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "openchat.workspace.v1",
          newValue: JSON.stringify(workspace),
        }),
      );
    });
    expect(result.current.data.messages).toEqual([]);

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "openchat.workspace.v1",
          newValue: "not-json",
        }),
      );
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other-key",
          newValue: JSON.stringify(workspace),
        }),
      );
    });
    expect(result.current.data.messages).toEqual([]);
  });
});
