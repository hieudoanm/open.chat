import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ChatApp from "./ChatApp";

async function renderChatApp() {
  render(<ChatApp />);
  await screen.findByRole("heading", { name: "#general" });
}

async function openSettings() {
  fireEvent.click(screen.getByRole("button", { name: "Workspace settings" }));
  return await screen.findByRole("dialog", { name: "Workspace settings" });
}

describe("workspace settings", () => {
  it("updates the profile, changes theme, exports data, and restores JSON", async () => {
    await renderChatApp();
    const dialog = await openSettings();

    fireEvent.change(within(dialog).getByLabelText("Display name"), {
      target: { value: "Test Owner" },
    });
    fireEvent.change(within(dialog).getByLabelText("Status"), {
      target: { value: "Testing locally" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save profile" }),
    );
    expect(screen.getAllByText("Test Owner").length).toBeGreaterThan(0);
    expect(screen.getByText("Testing locally")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /Dark/ }));
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe("openchat-dark"),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: /Light/ }));
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe("openchat-light"),
    );

    const createObjectURL = vi.fn(() => "blob:openchat");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectURL,
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Export JSON/ }),
    );
    expect(createObjectURL).toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:openchat");

    const pasted = within(dialog).getByPlaceholderText(
      "Paste exported workspace JSON here",
    );
    fireEvent.change(pasted, { target: { value: "not-json" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Restore pasted JSON" }),
    );
    expect(document.querySelector(".alert-error")?.textContent).toBeTruthy();

    await waitFor(() =>
      expect(window.localStorage.getItem("openchat.workspace.v1")).toBeTruthy(),
    );
    const exported = window.localStorage.getItem("openchat.workspace.v1");
    fireEvent.change(pasted, { target: { value: exported } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Restore pasted JSON" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Workspace settings" }),
      ).toBeNull(),
    );
  });

  it("imports a workspace JSON file", async () => {
    await renderChatApp();
    await openSettings();
    await waitFor(() =>
      expect(window.localStorage.getItem("openchat.workspace.v1")).toBeTruthy(),
    );
    const exported = window.localStorage.getItem("openchat.workspace.v1");
    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File([exported ?? ""], "workspace.json", {
      type: "application/json",
    });
    fireEvent.change(input as HTMLInputElement, { target: { files: [file] } });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Workspace settings" }),
      ).toBeNull(),
    );
  });

  it("requires confirmation before resetting the demo workspace", async () => {
    await renderChatApp();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    let dialog = await openSettings();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Reset demo workspace" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Workspace settings" }),
    ).toBeTruthy();

    confirm.mockReturnValue(true);
    dialog = screen.getByRole("dialog", { name: "Workspace settings" });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Reset demo workspace" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Workspace settings" }),
      ).toBeNull(),
    );
    expect(
      screen.getAllByText(/self-hosted workspace pilot/).length,
    ).toBeGreaterThan(0);
  });
});
