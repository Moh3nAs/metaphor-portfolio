import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotepadApp from "@/apps/notepad/NotepadApp";
import {
  NOTEPAD_STORAGE_FULL_ERROR,
  loadNotepadNotes,
} from "@/features/notepad/storage";
import { useClippyStore } from "@/stores/clippyStore";
import { useNotepadStore } from "@/stores/notepadStore";

const { mockRuntime } = vi.hoisted(() => ({
  mockRuntime: {
    mode: "desktop" as const,
    windowId: "notepad",
    currentPath: "/notepad",
    navigate: vi.fn(),
    openApp: vi.fn(),
    goBack: vi.fn(),
    goForward: vi.fn(),
    refresh: vi.fn(),
    reset: vi.fn(),
  },
}));

vi.mock("@/os/runtime/AppRuntimeContext", () => ({
  useAppRuntime: () => mockRuntime,
}));

vi.mock("@/os/sound/soundManager", () => ({
  playSystemSound: vi.fn(),
}));

function resetState(): void {
  window.localStorage.clear();
  mockRuntime.currentPath = "/notepad";
  mockRuntime.navigate.mockReset();
  useNotepadStore.setState({ notes: [] });
  useClippyStore.setState({
    enabled: true,
    bubble: null,
    recentIds: [],
    lastDismissedAt: null,
  });
}

function seedNote(name: string, text: string): string {
  const result = useNotepadStore.getState().saveNote({ name, text });
  if (!result.ok) throw new Error(result.error);
  return result.note.id;
}

describe("NotepadApp", () => {
  beforeEach(resetState);

  it("opens as a blank plain note without loading a previous draft", () => {
    seedNote("Saved elsewhere", "kept on the desktop");
    render(<NotepadApp />);
    expect(screen.getByLabelText("Note text")).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent("New note");
    expect(screen.getByRole("button", { name: "Saved elsewhere" })).toBeInTheDocument();
  });

  it("asks for a name on Save and stores the note on the desktop", async () => {
    const user = userEvent.setup();
    render(<NotepadApp />);
    await user.type(screen.getByLabelText("Note text"), "Follow up with the team");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("dialog", { name: "Save note on desktop" })).toBeInTheDocument();
    const nameInput = screen.getByLabelText("Note name");
    await user.clear(nameInput);
    await user.type(nameInput, "Interview notes");
    await user.click(screen.getByRole("button", { name: "Save to desktop" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Save note on desktop" })).toBeNull(),
    );
    expect(loadNotepadNotes()).toEqual([
      expect.objectContaining({ name: "Interview notes", text: "Follow up with the team" }),
    ]);
    expect(screen.getByRole("button", { name: "Interview notes" })).toBeInTheDocument();
    expect(mockRuntime.navigate).toHaveBeenCalledWith(
      expect.stringMatching(/^\/notepad\?note=/),
      { replace: true },
    );
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("rejects a duplicate note name inside the dialog", async () => {
    seedNote("Interview notes", "existing");
    const user = userEvent.setup();
    render(<NotepadApp />);
    await user.type(screen.getByLabelText("Note text"), "new text");
    await user.click(screen.getByRole("button", { name: "Save" }));
    const nameInput = screen.getByLabelText("Note name");
    await user.clear(nameInput);
    await user.type(nameInput, "interview notes");
    await user.click(screen.getByRole("button", { name: "Save to desktop" }));

    expect(screen.getByRole("dialog", { name: "Save note on desktop" })).toBeInTheDocument();
    expect(screen.getByText(/already have a note named/i)).toBeInTheDocument();
    expect(loadNotepadNotes()).toHaveLength(1);
  });

  it("opens a saved note from its route and updates it with Ctrl+S", () => {
    const id = seedNote("Ideas", "first draft");
    mockRuntime.currentPath = `/notepad?note=${id}`;
    render(<NotepadApp />);

    const editor = screen.getByLabelText("Note text");
    expect(editor).toHaveValue("first draft");
    fireEvent.change(editor, { target: { value: "second draft" } });
    fireEvent.keyDown(editor, { key: "s", ctrlKey: true });

    expect(loadNotepadNotes()[0]?.text).toBe("second draft");
    expect(loadNotepadNotes()).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("warns through Clippy and refuses to save when three notes already exist", async () => {
    seedNote("One", "1");
    seedNote("Two", "2");
    seedNote("Three", "3");
    const user = userEvent.setup();
    render(<NotepadApp />);

    await waitFor(() =>
      expect(useClippyStore.getState().bubble?.messageId).toBe("notepad-storage-full"),
    );
    expect(useClippyStore.getState().bubble?.text).toMatch(/3 notes/i);

    await user.type(screen.getByLabelText("Note text"), "overflow");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.queryByRole("dialog", { name: "Save note on desktop" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(NOTEPAD_STORAGE_FULL_ERROR);
    expect(loadNotepadNotes()).toHaveLength(3);
  });

  it("respects the Clippy disabled setting for the storage-full reminder", async () => {
    seedNote("One", "1");
    seedNote("Two", "2");
    seedNote("Three", "3");
    useClippyStore.setState({ enabled: false, bubble: null });
    render(<NotepadApp />);
    await waitFor(() => expect(screen.getByLabelText("Note text")).toBeInTheDocument());
    expect(useClippyStore.getState().bubble).toBeNull();
  });

  it("deletes a saved note after confirmation so the slot is free again", async () => {
    const id = seedNote("Temporary", "hello");
    mockRuntime.currentPath = `/notepad?note=${id}`;
    const user = userEvent.setup();
    render(<NotepadApp />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("dialog", { name: "Delete note" })).toHaveTextContent(
      /Delete “Temporary”/,
    );
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    expect(loadNotepadNotes()).toEqual([]);
    expect(screen.queryByRole("button", { name: /Temporary/ })).toBeNull();
  });

  it("asks before discarding unsaved changes when starting a new note", async () => {
    const user = userEvent.setup();
    render(<NotepadApp />);
    await user.type(screen.getByLabelText("Note text"), "unsaved draft");
    await user.click(screen.getByRole("button", { name: "New note" }));

    expect(screen.getByRole("dialog", { name: "Discard changes?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(screen.getByLabelText("Note text")).toHaveValue("");
    expect(loadNotepadNotes()).toEqual([]);
  });
});
