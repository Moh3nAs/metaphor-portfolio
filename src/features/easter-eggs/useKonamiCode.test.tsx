import { fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KONAMI_SEQUENCE } from "@/content/easter-eggs/registry";
import { useKonamiCode } from "@/features/easter-eggs/useKonamiCode";

function press(key: string, options: KeyboardEventInit = {}, target: Element | Window = window): void {
  fireEvent.keyDown(target, { key, ...options });
}

describe("useKonamiCode", () => {
  it("fires once when the full sequence is entered", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    for (const key of KONAMI_SEQUENCE) press(key);
    expect(onUnlock).toHaveBeenCalledTimes(1);

    // A second complete sequence fires again.
    for (const key of KONAMI_SEQUENCE) press(key);
    expect(onUnlock).toHaveBeenCalledTimes(2);
  });

  it("accepts uppercase letters case-insensitively", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    const upper = KONAMI_SEQUENCE.map((key) => (key.length === 1 ? key.toUpperCase() : key));
    for (const key of upper) press(key);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("resets progress after a wrong key and still recognises a restarted sequence", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    const [first, second] = KONAMI_SEQUENCE;
    if (!first || !second) throw new Error("Expected a Konami sequence");
    press(first);
    press("q");
    press(first);
    press(second);
    for (const key of KONAMI_SEQUENCE.slice(2)) press(key);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("counts a wrong key before the sequence and still recognises the next complete match", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    press("q");
    for (const key of KONAMI_SEQUENCE) press(key);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("ignores keys pressed inside editable controls", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    const input = document.createElement("input");
    document.body.appendChild(input);
    for (const key of KONAMI_SEQUENCE) press(key, {}, input);
    expect(onUnlock).not.toHaveBeenCalled();
    input.remove();
  });

  it("ignores modified key presses", () => {
    const onUnlock = vi.fn();
    renderHook(() => useKonamiCode(onUnlock));
    for (const key of KONAMI_SEQUENCE) press(key, { ctrlKey: true });
    for (const key of KONAMI_SEQUENCE) press(key, { altKey: true });
    expect(onUnlock).not.toHaveBeenCalled();
  });

  it("stops listening after unmount", () => {
    const onUnlock = vi.fn();
    const { unmount } = renderHook(() => useKonamiCode(onUnlock));
    unmount();
    for (const key of KONAMI_SEQUENCE) press(key);
    expect(onUnlock).not.toHaveBeenCalled();
  });
});
