import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartMenu, type StartMenuProps } from "@/components/taskbar/StartMenu";

const { openApp } = vi.hoisted(() => ({ openApp: vi.fn() }));

vi.mock("@/os/desktop/DesktopLauncherContext", () => ({
  useDesktopLauncher: () => ({ openApp }),
}));

function setup(overrides: Partial<StartMenuProps> = {}) {
  const props: StartMenuProps = {
    onClose: vi.fn(),
    onOpenSearch: vi.fn(),
    onRequestShutdown: vi.fn(),
    ...overrides,
  };
  const startButton = document.createElement("button");
  startButton.dataset.startButton = "true";
  document.body.appendChild(startButton);
  render(<StartMenu {...props} />);
  return { ...props, startButton };
}

describe("StartMenu", () => {
  beforeEach(() => {
    openApp.mockReset();
    document.querySelectorAll("[data-start-button]").forEach((node) => node.remove());
  });

  it("focuses the first item when opened", async () => {
    setup();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Programs/ })).toHaveFocus());
  });

  it("moves through the main menu with arrow, Home and End keys", async () => {
    const user = userEvent.setup();
    setup();
    const programs = screen.getByRole("menuitem", { name: /Programs/ });
    const games = screen.getByRole("menuitem", { name: /Games/ });
    const shutdown = screen.getByRole("menuitem", { name: /Shut Down/ });
    await waitFor(() => expect(programs).toHaveFocus());

    await user.keyboard("{ArrowDown}");
    expect(games).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(shutdown).toHaveFocus();
    await user.keyboard("{Home}");
    expect(programs).toHaveFocus();
    await user.keyboard("{End}");
    expect(shutdown).toHaveFocus();
  });

  it("opens a submenu with ArrowRight, focuses its first app and launches it with Enter", async () => {
    const user = userEvent.setup();
    const props = setup();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Programs/ })).toHaveFocus());

    await user.keyboard("{ArrowRight}");
    const submenu = screen.getByRole("menu", { name: "Programs" });
    expect(submenu).toBeInTheDocument();
    const projects = screen.getByRole("menuitem", { name: /^Projects/ });
    await waitFor(() => expect(projects).toHaveFocus());

    await user.keyboard("{ArrowDown}{Enter}");
    expect(openApp).toHaveBeenCalledWith("experience", "/experience");
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("returns from a submenu to its parent with ArrowLeft and closes with Escape", async () => {
    const user = userEvent.setup();
    const props = setup();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Programs/ })).toHaveFocus());
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(screen.getByRole("menu", { name: "Games" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /^Minesweeper/ })).toHaveFocus());

    await user.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.queryByRole("menu", { name: "Games" })).toBeNull());
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Games/ })).toHaveFocus());

    await user.keyboard("{Escape}");
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.startButton).toHaveFocus();
  });

  it("closes the submenu with Backspace and keeps focus on the parent", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Programs/ })).toHaveFocus());
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /^Notepad/ })).toHaveFocus());
    await user.keyboard("{Backspace}");
    await waitFor(() => expect(screen.queryByRole("menu", { name: "Accessories" })).toBeNull());
    expect(screen.getByRole("menuitem", { name: /Accessories/ })).toHaveFocus();
  });

  it("activates Help, Search and Shut Down", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole("menuitem", { name: /Help/ }));
    expect(openApp).toHaveBeenCalledWith("help", "/help");
    expect(props.onClose).toHaveBeenCalled();

    await user.click(screen.getByRole("menuitem", { name: /Search/ }));
    expect(props.onOpenSearch).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("menuitem", { name: /Shut Down/ }));
    expect(props.onRequestShutdown).toHaveBeenCalledTimes(1);
  });

  it("never lists the secret room in any submenu", async () => {
    const user = userEvent.setup();
    setup();
    for (const submenu of ["Programs", "Games", "Accessories", "Settings"]) {
      const button = screen.getByRole("menuitem", { name: new RegExp(submenu) });
      await user.click(button);
      const items = screen.getAllByRole("menuitem").map((item) => item.textContent ?? "");
      expect(items.some((label) => /secret/i.test(label))).toBe(false);
    }
  });
});
