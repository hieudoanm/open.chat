import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ChatApp from "./ChatApp";

function composer(): HTMLTextAreaElement {
  return screen.getByPlaceholderText("Message #general") as HTMLTextAreaElement;
}

async function renderChatApp() {
  render(<ChatApp />);
  await screen.findByRole("heading", { name: "#general" });
}

describe("ChatApp advanced interactions", () => {
  it("formats composer text, inserts emoji, and sends with the button", async () => {
    await renderChatApp();
    const input = composer();

    fireEvent.change(input, { target: { value: "hello" } });
    input.setSelectionRange(0, 5);
    fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(input.value).toBe("*hello*");

    fireEvent.change(input, { target: { value: "site" } });
    input.setSelectionRange(0, 4);
    fireEvent.click(screen.getByRole("button", { name: "Insert link" }));
    expect(input.value).toBe("[site](https://)");

    fireEvent.change(input, { target: { value: "italic" } });
    input.setSelectionRange(0, 6);
    fireEvent.click(screen.getByRole("button", { name: "Italic" }));
    expect(input.value).toBe("_italic_");

    fireEvent.change(input, { target: { value: "code" } });
    input.setSelectionRange(0, 4);
    fireEvent.click(screen.getByRole("button", { name: "Code" }));
    expect(input.value).toBe("`code`");

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert 🚀" }));
    expect(input.value).toContain("🚀");

    fireEvent.change(input, { target: { value: "Formatting complete" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(screen.getByText("Formatting complete")).toBeTruthy();
    expect(input.value).toBe("");
  });

  it("renders inline markdown, edits a message, and deletes it", async () => {
    await renderChatApp();
    const input = composer();
    fireEvent.change(input, {
      target: {
        value: "*bold* _italic_ `code` [Open](https://example.com)",
      },
    });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("italic").tagName).toBe("EM");
    expect(screen.getByText("code").tagName).toBe("CODE");
    expect(
      screen.getByRole("link", { name: "Open" }).getAttribute("href"),
    ).toBe("https://example.com");

    const article = screen.getByText("bold").closest("article");
    expect(article).not.toBeNull();
    fireEvent.click(
      within(article as HTMLElement).getByRole("button", {
        name: "Edit message",
      }),
    );
    const editArea = within(article as HTMLElement).getByRole("textbox");
    fireEvent.change(editArea, { target: { value: "Updated message" } });
    fireEvent.click(
      within(article as HTMLElement).getByRole("button", {
        name: "Save",
      }),
    );
    expect(screen.getByText("Updated message")).toBeTruthy();
    expect(screen.getByText("(edited)")).toBeTruthy();

    const updatedArticle = screen
      .getByText("Updated message")
      .closest("article") as HTMLElement;
    fireEvent.click(
      within(updatedArticle).getByRole("button", { name: "Delete message" }),
    );
    expect(screen.queryByText("Updated message")).toBeNull();
  });

  it("cancelling and escape both leave edit mode without saving", async () => {
    await renderChatApp();
    const original = screen.getByText(/Agreed. I am going to keep/);
    const article = original.closest("article") as HTMLElement;

    fireEvent.click(
      within(article).getByRole("button", { name: "Edit message" }),
    );
    fireEvent.change(within(article).getByRole("textbox"), {
      target: { value: "Saved with enter" },
    });
    fireEvent.keyDown(within(article).getByRole("textbox"), { key: "Enter" });
    expect(screen.getByText("Saved with enter")).toBeTruthy();

    fireEvent.click(
      within(article).getByRole("button", { name: "Edit message" }),
    );
    fireEvent.keyDown(within(article).getByRole("textbox"), {
      key: "Escape",
    });
    expect(screen.getByText("Saved with enter")).toBeTruthy();

    fireEvent.click(
      within(article).getByRole("button", { name: "Edit message" }),
    );
    fireEvent.change(within(article).getByRole("textbox"), {
      target: { value: "This draft is discarded" },
    });
    fireEvent.click(within(article).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Saved with enter")).toBeTruthy();
    expect(screen.queryByText("This draft is discarded")).toBeNull();
  });

  it("toggles existing reactions and pins another message", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "🚀 3" }));
    expect(screen.getByRole("button", { name: "🚀 2" })).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Pin message" })[0]);
    expect(screen.getAllByText("pinned").length).toBeGreaterThan(1);
  });

  it("uses the command palette for messages, channels, empty results, and escape", async () => {
    await renderChatApp();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const search = await screen.findByPlaceholderText(
      "Search messages, channels and people",
    );
    fireEvent.change(search, { target: { value: "export/import" } });
    let dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByText(/Can we make export\/import obvious/),
    );
    expect(await screen.findByRole("heading", { name: "Thread" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const searchAgain = await screen.findByPlaceholderText(
      "Search messages, channels and people",
    );
    fireEvent.change(searchAgain, { target: { value: "engineering" } });
    dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByText("engineering"));
    expect(
      await screen.findByRole("heading", { name: "#engineering" }),
    ).toBeTruthy();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const emptySearch = await screen.findByPlaceholderText(
      "Search messages, channels and people",
    );
    fireEvent.change(emptySearch, { target: { value: "no such result" } });
    expect(screen.getByText(/No results for/)).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("navigates from activity entries to threads and regular messages", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "Activity" }));
    let dialog = screen.getByRole("dialog", { name: "Recent activity" });
    fireEvent.click(
      within(dialog).getByText(/Can we make export\/import obvious/),
    );
    expect(await screen.findByRole("heading", { name: "Thread" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Activity" }));
    dialog = screen.getByRole("dialog", { name: "Recent activity" });
    fireEvent.click(within(dialog).getByText(/Morning everyone/));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Recent activity" }),
      ).toBeNull(),
    );
    expect(screen.queryByRole("heading", { name: "Thread" })).toBeNull();
  });

  it("opens and closes a thread from message hover actions", async () => {
    await renderChatApp();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Reply in thread" })[0],
    );
    expect(await screen.findByRole("heading", { name: "Thread" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close thread" }));
    expect(screen.queryByRole("heading", { name: "Thread" })).toBeNull();
  });

  it("uses activity rail shortcuts and mobile navigation controls", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "Direct messages" }));
    expect(screen.getByRole("heading", { name: "Lin Chen" })).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Home" })[0]);
    expect(screen.getByRole("heading", { name: "#general" })).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Home" })[1]);
    const directMessages = screen.getByRole("navigation", {
      name: "Direct messages",
    });
    fireEvent.click(
      within(directMessages).getByRole("button", { name: /Sofia Rivera/ }),
    );
    expect(screen.getByRole("heading", { name: "Sofia Rivera" })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Home" })[1]);

    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Close navigation overlay" }),
    );
    expect(
      screen.queryByRole("button", { name: "Close navigation overlay" }),
    ).toBeNull();
  });

  it("shows duplicate channel errors and creates private channels", async () => {
    await renderChatApp();
    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));
    let dialog = screen.getByRole("dialog", { name: "Create a channel" });
    fireEvent.change(within(dialog).getByPlaceholderText("product-updates"), {
      target: { value: "general" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create channel" }),
    );
    expect(within(dialog).getByText("#general already exists.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));
    dialog = screen.getByRole("dialog", { name: "Create a channel" });
    fireEvent.change(within(dialog).getByPlaceholderText("product-updates"), {
      target: { value: "Private Crew" },
    });
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create channel" }),
    );
    expect(
      await screen.findByRole("heading", { name: "#private-crew" }),
    ).toBeTruthy();
    expect(screen.getByText("private")).toBeTruthy();
  });
});
