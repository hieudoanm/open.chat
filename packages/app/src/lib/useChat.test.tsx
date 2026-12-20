import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useChat } from "./useChat";

describe("useChat persistence", () => {
  it("persists sent messages in local storage", async () => {
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => result.current.sendMessage("Persist this message"));

    await waitFor(() => {
      expect(window.localStorage.getItem("openchat.workspace.v1")).toContain(
        "Persist this message",
      );
    });
  });

  it("hydrates a stored workspace", async () => {
    const first = renderHook(() => useChat());
    await waitFor(() => expect(first.result.current.hydrated).toBe(true));
    act(() => first.result.current.sendMessage("Restored after reload"));
    await waitFor(() => {
      expect(window.localStorage.getItem("openchat.workspace.v1")).toContain(
        "Restored after reload",
      );
    });
    first.unmount();

    const second = renderHook(() => useChat());
    await waitFor(() =>
      expect(
        second.result.current.data.messages.some(
          (message) => message.body === "Restored after reload",
        ),
      ).toBe(true),
    );
    second.unmount();
  });

  it("round-trips exported workspace JSON", async () => {
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    act(() => result.current.sendMessage("Export round trip"));
    const exported = result.current.exportWorkspace();

    act(() => result.current.resetWorkspace());
    expect(
      result.current.data.messages.some(
        (message) => message.body === "Export round trip",
      ),
    ).toBe(false);

    act(() => result.current.importWorkspace(exported));
    expect(
      result.current.data.messages.some(
        (message) => message.body === "Export round trip",
      ),
    ).toBe(true);
  });

  it("rejects malformed workspace imports", async () => {
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    expect(() => result.current.importWorkspace('{"bad":true}')).toThrow(
      "valid OpenChat workspace export",
    );
  });
});
