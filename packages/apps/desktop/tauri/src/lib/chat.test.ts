import { describe, expect, it } from "vitest";

import {
  channelTitle,
  formatDay,
  isWorkspaceData,
  replyCount,
  threadMessages,
  topLevelMessages,
  createMessage,
  normalizeChannelName,
  searchMessages,
  toggleReaction,
  unreadCount,
} from "./chat";
import { createSeedWorkspace } from "./seed";

describe("chat helpers", () => {
  it("normalizes channel names", () => {
    expect(normalizeChannelName(" Product Updates!! ")).toBe("product-updates");
    expect(normalizeChannelName("design_system")).toBe("design-system");
    expect(normalizeChannelName("---")).toBe("");
  });

  it("adds and removes reactions for the current member", () => {
    const message = createMessage("c-general", "u-lin", "hello");
    const reacted = toggleReaction([message], message.id, "👍", "u-you");
    expect(reacted[0].reactions).toEqual([
      { emoji: "👍", memberIds: ["u-you"] },
    ]);
    const removed = toggleReaction(reacted, message.id, "👍", "u-you");
    expect(removed[0].reactions).toEqual([]);
  });

  it("counts only unread top-level messages from other members", () => {
    const data = createSeedWorkspace();
    data.messages = [
      createMessage("c-general", "u-lin", "unread"),
      createMessage("c-general", "u-you", "own message"),
      {
        ...createMessage("c-general", "u-lin", "thread reply"),
        parentId: "parent",
      },
    ];
    data.readAt = { "c-general": new Date(0).toISOString() };
    expect(unreadCount(data, "c-general")).toBe(1);
  });

  it("searches message bodies in reverse chronological order", () => {
    const data = createSeedWorkspace();
    const results = searchMessages(data, "workspace");
    expect(results.length).toBeGreaterThan(0);
    expect(
      results.every((message) =>
        message.body.toLowerCase().includes("workspace"),
      ),
    ).toBe(true);
  });

  it("uses the other member for direct-message titles", () => {
    const data = createSeedWorkspace();
    const dm = data.channels.find((channel) => channel.id === "dm-lin");
    expect(channelTitle(dm, data.members, data.currentUserId)).toBe("Lin Chen");
  });
  it("formats days and validates workspace shapes", () => {
    expect(formatDay(new Date().toISOString())).toBe("Today");
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(formatDay(yesterday.toISOString())).toBe("Yesterday");
    expect(formatDay("2020-01-06T12:00:00.000Z")).toContain("January");

    expect(isWorkspaceData(null)).toBe(false);
    expect(isWorkspaceData({})).toBe(false);
    expect(isWorkspaceData(createSeedWorkspace())).toBe(true);
  });

  it("splits top-level messages and thread replies", () => {
    const data = createSeedWorkspace();
    const topLevel = topLevelMessages(data.messages, "c-general");
    const replies = threadMessages(data.messages, "m-3");
    expect(topLevel.every((message) => !message.parentId)).toBe(true);
    expect(replies).toHaveLength(2);
    expect(replyCount(data.messages, "m-3")).toBe(2);
  });

  it("handles empty searches and channel title fallbacks", () => {
    const data = createSeedWorkspace();
    expect(searchMessages(data, "   ")).toEqual([]);
    expect(channelTitle(undefined, data.members, data.currentUserId)).toBe(
      "Unknown channel",
    );
    const lonelyDm = {
      ...data.channels.find((channel) => channel.id === "dm-lin")!,
      memberIds: [data.currentUserId],
    };
    expect(channelTitle(lonelyDm, data.members, data.currentUserId)).toBe(
      "lin",
    );
  });

  it("adds another member to an existing reaction", () => {
    const message = createMessage("c-general", "u-lin", "hello");
    const first = toggleReaction([message], message.id, "👍", "u-you");
    const second = toggleReaction(first, message.id, "👍", "u-lin");
    expect(second[0].reactions[0].memberIds).toEqual(["u-you", "u-lin"]);
    expect(toggleReaction(first, "missing", "👍", "u-lin")).toEqual(first);
  });
});
