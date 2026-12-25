import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SnakeApp from "./SnakeApp";

describe("SnakeApp touch controls", () => {
  beforeEach(() => {
    // jsdom has no canvas backend; drawing is skipped safely when getContext returns null.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  it("starts and steers the game when the board is swiped", () => {
    render(<SnakeApp />);
    const board = screen.getByRole("img", { name: /Snake board\. Ready to play/ });

    fireEvent.pointerDown(board, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 100,
      clientY: 100,
      button: 0,
    });
    fireEvent.pointerMove(board, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 100,
      clientY: 60,
    });
    fireEvent.pointerUp(board, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 100,
      clientY: 60,
    });

    const playingBoard = screen.getByRole("img", { name: /Snake board\. Playing/ });
    expect(playingBoard).toHaveAccessibleName(/Direction: up/);
  });

  it("ignores small touch jitter", () => {
    render(<SnakeApp />);
    const board = screen.getByRole("img", { name: /Snake board\. Ready to play/ });

    fireEvent.pointerDown(board, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 50,
      clientY: 50,
      button: 0,
    });
    fireEvent.pointerUp(board, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 54,
      clientY: 52,
    });

    expect(screen.getByRole("img", { name: /Snake board\. Ready to play/ })).toBeInTheDocument();
  });
});
