import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchDialog, type SearchDialogProps } from "@/components/dialogs/SearchDialog";

const { openApp } = vi.hoisted(() => ({ openApp: vi.fn() }));

vi.mock("@/os/desktop/DesktopLauncherContext", () => ({
  useDesktopLauncher: () => ({ openApp }),
}));

function setup(overrides: Partial<SearchDialogProps> = {}) {
  const props: SearchDialogProps = { open: true, onClose: vi.fn(), ...overrides };
  render(<SearchDialog {...props} />);
  return props;
}

describe("SearchDialog", () => {
  beforeEach(() => {
    openApp.mockReset();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("renders nothing while closed", () => {
    setup({ open: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens focused on the input with quick links and no hidden apps in them", async () => {
    setup();
    const input = screen.getByRole("combobox", {
      name: /find applications, projects, experience or skills/i,
    });
    await waitFor(() => expect(input).toHaveFocus());
    expect(screen.getByText("Quick links")).toBeInTheDocument();
    const options = screen.getAllByRole("option").map((option) => option.textContent ?? "");
    expect(options.some((label) => /secret/i.test(label))).toBe(false);
    expect(options.length).toBeGreaterThan(0);
  });

  it("filters results, highlights with arrows and opens the highlighted result with Enter", async () => {
    const user = userEvent.setup();
    const props = setup();
    const input = screen.getByRole("combobox");
    await user.type(input, "project");
    expect(screen.getByRole("status")).toHaveTextContent(/result/);
    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThan(1);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", "search-option-0");

    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", "search-option-1");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getAllByRole("option").at(-1)).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Enter}");
    expect(openApp).toHaveBeenCalledTimes(1);
    expect(openApp.mock.calls[0]?.[1]).toEqual(expect.stringMatching(/^\//));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("shows a helpful empty state for queries with no matches", async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByRole("combobox"), "zzzzzz-no-such-term");
    expect(screen.getByText(/Nothing matched/)).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    await user.keyboard("{Enter}");
    expect(openApp).not.toHaveBeenCalled();
  });

  it("opens a clicked result and closes on Escape", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getAllByRole("option")[0] as HTMLElement);
    expect(openApp).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });
});
