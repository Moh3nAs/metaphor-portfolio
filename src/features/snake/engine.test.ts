import { describe, expect, it } from "vitest";
import {
  MAX_PENDING_DIRECTIONS,
  POINTS_PER_FOOD,
  SNAKE_COLS,
  SNAKE_ROWS,
  createRunningGame,
  createSnakeGame,
  getTickIntervalMs,
  pauseIfRunning,
  setDirection,
  stepSnake,
  togglePause,
  type Direction,
  type Point,
  type SnakeState,
} from "@/features/snake/engine";

function freshGame(seed = 1234): SnakeState {
  return createRunningGame(seed, 10, 10);
}

/** Moves the food to a chosen square so a test can control eating. */
function withFood(state: SnakeState, food: Point | null): SnakeState {
  return { ...state, food };
}

describe("Snake engine", () => {
  it("creates an idle starting board and a running variant", () => {
    const idle = createSnakeGame(42, 12, 10);
    expect(idle.status).toBe("idle");
    expect(idle.cols).toBe(12);
    expect(idle.rows).toBe(10);
    expect(idle.snake).toHaveLength(3);
    expect(idle.direction).toBe("right");
    expect(idle.score).toBe(0);
    expect(idle.food).not.toBeNull();
    expect(idle.snake.some((p) => p.x === idle.food?.x && p.y === idle.food?.y)).toBe(false);

    const running = createRunningGame(42);
    expect(running.status).toBe("running");
    expect(running.cols).toBe(SNAKE_COLS);
    expect(running.rows).toBe(SNAKE_ROWS);
  });

  it("is deterministic for a given seed", () => {
    const a = createRunningGame(2024);
    const b = createRunningGame(2024);
    expect(a).toEqual(b);
  });

  it("speeds up with food but never below the minimum interval", () => {
    expect(getTickIntervalMs(0)).toBeGreaterThan(getTickIntervalMs(5));
    expect(getTickIntervalMs(5)).toBeGreaterThan(getTickIntervalMs(10));
    expect(getTickIntervalMs(1000)).toBe(70);
    expect(getTickIntervalMs(-5)).toBe(getTickIntervalMs(0));
  });

  it("queues valid direction changes and rejects reversals or repeats", () => {
    const game = freshGame();
    expect(setDirection(game, "right")).toBe(game);
    expect(setDirection(game, "left")).toBe(game);
    const up = setDirection(game, "up");
    expect(up.pendingDirections).toEqual(["up"]);
    expect(setDirection(up, "up")).toBe(up);
    expect(setDirection(up, "down")).toBe(up);
    const upLeft = setDirection(up, "left");
    expect(upLeft.pendingDirections).toEqual(["up", "left"]);
    expect(setDirection(upLeft, "down")).toBe(upLeft);
    expect(upLeft.pendingDirections).toHaveLength(MAX_PENDING_DIRECTIONS);
  });

  it("only steers while running", () => {
    const paused = togglePause(freshGame());
    expect(paused.status).toBe("paused");
    expect(setDirection(paused, "up")).toBe(paused);
    expect(stepSnake(paused)).toBe(paused);
  });

  it("toggles pause and pauses only running games", () => {
    const game = freshGame();
    expect(togglePause(game).status).toBe("paused");
    expect(togglePause(togglePause(game)).status).toBe("running");
    expect(pauseIfRunning(game).status).toBe("paused");
    const idle = createSnakeGame(1);
    expect(togglePause(idle)).toBe(idle);
    expect(pauseIfRunning(idle)).toBe(idle);
  });

  it("moves forward each tick without changing length", () => {
    const game = withFood(freshGame(), { x: 0, y: 0 });
    const head = game.snake[0];
    const next = stepSnake(game);
    expect(next.snake).toHaveLength(3);
    expect(next.snake[0]).toEqual({ x: (head?.x ?? 0) + 1, y: head?.y });
    expect(next.ate).toBe(false);
    expect(next.status).toBe("running");
  });

  it("applies one queued direction per tick", () => {
    let game = withFood(freshGame(), { x: 0, y: 0 });
    game = setDirection(game, "up");
    game = setDirection(game, "left");
    const head = game.snake[0];
    const first = stepSnake(game);
    expect(first.direction).toBe("up");
    expect(first.snake[0]).toEqual({ x: head?.x, y: (head?.y ?? 0) - 1 });
    expect(first.pendingDirections).toEqual(["left"]);
    const second = stepSnake(first);
    expect(second.direction).toBe("left");
    expect(second.snake[0]).toEqual({ x: (head?.x ?? 0) - 1, y: (head?.y ?? 0) - 1 });
  });

  it("eats food, grows, scores and relocates the apple", () => {
    const base = withFood(freshGame(), { x: 0, y: 0 });
    const head = base.snake[0];
    if (!head) throw new Error("Missing snake head");
    const game = withFood(base, { x: head.x + 1, y: head.y });
    const next = stepSnake(game);
    expect(next.ate).toBe(true);
    expect(next.snake).toHaveLength(4);
    expect(next.score).toBe(POINTS_PER_FOOD);
    expect(next.foodEaten).toBe(1);
    expect(next.food).not.toBeNull();
    expect(next.food?.x).not.toBe(head.x + 1);
    expect(next.status).toBe("running");
    expect(next.snake.some((p) => p.x === next.food?.x && p.y === next.food?.y)).toBe(false);
  });

  it("ends the game when hitting a wall", () => {
    const game = freshGame();
    const head = game.snake[0];
    if (!head) throw new Error("Missing snake head");
    const atWall: SnakeState = {
      ...withFood(game, { x: 0, y: 0 }),
      snake: [
        { x: game.cols - 1, y: head.y },
        { x: game.cols - 2, y: head.y },
        { x: game.cols - 3, y: head.y },
      ],
      direction: "right",
    };
    const next = stepSnake(atWall);
    expect(next.status).toBe("over");
    expect(next.ate).toBe(false);
    expect(stepSnake(next)).toBe(next);
  });

  it("ends the game when biting its own body", () => {
    const base = freshGame();
    const game: SnakeState = {
      ...withFood(base, { x: 0, y: 0 }),
      snake: [
        { x: 2, y: 2 },
        { x: 3, y: 2 },
        { x: 4, y: 2 },
        { x: 4, y: 3 },
        { x: 3, y: 3 },
      ],
      direction: "left",
    };
    // Turning up is valid; the neck check uses the queue. Build a direct collision instead.
    const colliding: SnakeState = {
      ...game,
      snake: [
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
      ],
      direction: "down",
    };
    expect(stepSnake(colliding).status).toBe("over");
  });

  it("wins when the snake fills the whole board", () => {
    const base = freshGame();
    const game: SnakeState = {
      ...base,
      cols: 3,
      rows: 2,
      snake: [
        { x: 1, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
        { x: 2, y: 1 },
      ],
      direction: "right",
      pendingDirections: [],
      food: { x: 2, y: 0 },
    };
    const next = stepSnake(game);
    expect(next.ate).toBe(true);
    expect(next.status).toBe("won");
    expect(next.food).toBeNull();
    expect(next.snake).toHaveLength(6);
  });

  it("allows moving into the tail cell as it vacates", () => {
    const base = withFood(freshGame(), { x: 0, y: 0 });
    const game: SnakeState = {
      ...base,
      snake: [
        { x: 1, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
      ],
      direction: "down",
    };
    const next = stepSnake(game);
    expect(next.status).toBe("running");
    expect(next.snake[0]).toEqual({ x: 1, y: 1 });
  });

  it("supports every direction with the matching delta", () => {
    const directions: Direction[] = ["up", "down", "left", "right"];
    for (const direction of directions) {
      const base = freshGame();
      const game: SnakeState = {
        ...base,
        cols: 20,
        rows: 20,
        snake: [
          { x: 10, y: 10 },
          { x: 10, y: 11 },
        ],
        direction,
        pendingDirections: [],
        food: { x: 0, y: 0 },
      };
      const head = stepSnake(game).snake[0];
      expect(head).not.toBeNull();
      if (direction === "up") expect(head).toEqual({ x: 10, y: 9 });
      if (direction === "down") expect(head).toEqual({ x: 10, y: 11 });
      if (direction === "left") expect(head).toEqual({ x: 9, y: 10 });
      if (direction === "right") expect(head).toEqual({ x: 11, y: 10 });
    }
  });
});
