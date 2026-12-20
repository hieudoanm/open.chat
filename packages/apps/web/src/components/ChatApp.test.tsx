import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ChatApp from "./ChatApp";

function composer(): HTMLTextAreaElement {
  return screen.getByPlaceholderText("Message #general") as HTMLTextAreaElement;
}

async function renderChatApp() {
  render(<ChatApp />);
  await screen.findByRole("heading", { name: "#general" });
}

describe("ChatApp", () => {
  it("renders the default channel with seeded messages", async () => {
    await renderChatApp();
    expect(screen.getByRole("heading", { name: "#general" })).toBeTruthy();
    expect(
      screen.getAllByText(/self-hosted workspace pilot/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Lin Chen").length).toBeGreaterThan(0);
  });

  it("sends a message with Enter", async () => {
    await renderChatApp();
    const input = composer();
    fireEvent.change(input, { target: { value: "Hello from a test" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("Hello from a test")).toBeTruthy();
    expect(input.value).toBe("");
  });

  it("keeps Shift+Enter available for multiline input", async () => {
    await renderChatApp();
    const input = composer();
    fireEvent.change(input, { target: { value: "draft" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(input.value).toBe("draft");
  });

  it("switches channels from the sidebar", async () => {
    await renderChatApp();
    const nav = screen.getByRole("navigation", { name: "Channels" });
    fireEvent.click(within(nav).getByRole("button", { name: /engineering/ }));
    expect(screen.getByRole("heading", { name: "#engineering" })).toBeTruthy();
    expect(screen.getAllByText(/Realtime notes/).length).toBeGreaterThan(0);
  });

  it("creates a new channel", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));
    fireEvent.change(screen.getByPlaceholderText("product-updates"), {
      target: { value: "Release Crew!" },
    });
    const dialog = screen.getByRole("dialog", { name: "Create a channel" });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create channel" }),
    );
    expect(screen.getByRole("heading", { name: "#release-crew" })).toBeTruthy();
    expect(screen.getByText("No messages yet")).toBeTruthy();
  });

  it("opens a thread and sends a reply", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByText("2 replies"));
    expect(screen.getByRole("heading", { name: "Thread" })).toBeTruthy();
    const reply = screen.getByPlaceholderText("Reply in thread");
    fireEvent.change(reply, { target: { value: "Thread reply from test" } });
    fireEvent.keyDown(reply, { key: "Enter" });
    expect(screen.getByText("Thread reply from test")).toBeTruthy();
  });

  it("adds a teammate and opens a direct message", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "Add teammate" }));
    const dialog = screen.getByRole("dialog", { name: "Add a teammate" });
    fireEvent.change(within(dialog).getByPlaceholderText("Ada Lovelace"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add teammate" }),
    );
    expect(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeTruthy();
    expect(screen.getByText("No messages yet")).toBeTruthy();
  });

  it("adds a reaction to a message", async () => {
    await renderChatApp();
    fireEvent.click(screen.getAllByRole("button", { name: "React 👍" })[0]);
    expect(screen.getByText("👍 1")).toBeTruthy();
  });

  it("saves a message for later", async () => {
    await renderChatApp();
    fireEvent.click(screen.getAllByRole("button", { name: "Save message" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Saved items" }));
    const dialog = screen.getByRole("dialog", { name: "Saved items" });
    fireEvent.click(within(dialog).getByText(/self-hosted workspace pilot/));
    expect(screen.queryByRole("dialog", { name: "Saved items" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Saved items" }));
    const reopened = screen.getByRole("dialog", { name: "Saved items" });
    fireEvent.click(
      within(reopened).getByRole("button", {
        name: "Remove saved message",
      }),
    );
    expect(within(reopened).getByText("No saved messages yet")).toBeTruthy();
  });

  it("finds people through the command palette", async () => {
    await renderChatApp();
    fireEvent.click(
      screen.getAllByRole("button", { name: /Search workspace/ })[0],
    );
    fireEvent.change(
      screen.getByPlaceholderText("Search messages, channels and people"),
      {
        target: { value: "Priya" },
      },
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByText("Priya Shah"));
    expect(screen.getByRole("heading", { name: "Priya Shah" })).toBeTruthy();
  });
});
