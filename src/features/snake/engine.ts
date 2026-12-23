export type Direction = "up" | "down" | "left" | "right";

export interface Point {
  x: number;
  y: number;
}

export type SnakeStatus = "idle" | "running" | "paused" | "over" | "won";

export interface SnakeState {
  cols: number;
  rows: number;
  /** Snake segments, head first. */
  snake: Point[];
  direction: Direction;
  /** Buffered turns so quick key presses are not lost between ticks. */
  pendingDirections: Direction[];
  food: Point | null;
  score: number;
  foodEaten: number;
  status: SnakeStatus;
  /** PRNG state used for deterministic food placement. */
  rngState: number;
  /** True when the most recent tick ate an apple. */
  ate: boolean;
}

export const SNAKE_COLS = 20;
export const SNAKE_ROWS = 20;
export const POINTS_PER_FOOD = 10;
export const MAX_PENDING_DIRECTIONS = 2;

const BASE_TICK_MS = 150;
const MIN_TICK_MS = 70;
const SPEEDUP_PER_FOOD_MS = 6;
const UINT32_MAX = 0xffffffff;

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Advances Mulberry32 by one step, returning a value in [0, 1) and the next state. */
function nextRandom(state: number): { value: number; next: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, next };
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function isOnSnake(point: Point, snake: readonly Point[]): boolean {
  return snake.some((segment) => samePoint(segment, point));
}

function pickFoodPoint(snake: readonly Point[], cols: number, rows: number, rngState: number): {
  food: Point | null;
  rngState: number;
} {
  const free: Point[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const point = { x, y };
      if (!isOnSnake(point, snake)) free.push(point);
    }
  }
  if (free.length === 0) return { food: null, rngState };
  const roll = nextRandom(rngState);
  const index = Math.min(free.length - 1, Math.floor(roll.value * free.length));
  return { food: free[index] ?? null, rngState: roll.next };
}

/** Tick interval in milliseconds for a given number of apples eaten. */
export function getTickIntervalMs(foodEaten: number): number {
  return Math.max(MIN_TICK_MS, BASE_TICK_MS - Math.max(0, foodEaten) * SPEEDUP_PER_FOOD_MS);
}

/** Creates a fresh board in the "running" state, ready for the first tick. */
export function createRunningGame(
  seed: number = Math.floor(Math.random() * UINT32_MAX),
  cols: number = SNAKE_COLS,
  rows: number = SNAKE_ROWS,
): SnakeState {
  const midY = Math.floor(rows / 2);
  const headX = Math.min(cols - 3, Math.floor(cols / 2) + 1);
  const snake: Point[] = [
    { x: headX, y: midY },
    { x: headX - 1, y: midY },
    { x: headX - 2, y: midY },
  ];
  const initialRng = seed >>> 0;
  const { food, rngState } = pickFoodPoint(snake, cols, rows, initialRng);
  return {
    cols,
    rows,
    snake,
    direction: "right",
    pendingDirections: [],
    food,
    score: 0,
    foodEaten: 0,
    status: "running",
    rngState,
    ate: false,
  };
}

/** Creates an idle board showing the starting snake before the game begins. */
export function createSnakeGame(
  seed: number = Math.floor(Math.random() * UINT32_MAX),
  cols: number = SNAKE_COLS,
  rows: number = SNAKE_ROWS,
): SnakeState {
  return { ...createRunningGame(seed, cols, rows), status: "idle" };
}

/**
 * Queues a turn. Reversing directly into the neck or repeating the last
 * effective direction is ignored. At most two turns are buffered.
 */
export function setDirection(state: SnakeState, direction: Direction): SnakeState {
  if (state.status !== "running") return state;
  const lastEffective = state.pendingDirections[state.pendingDirections.length - 1] ?? state.direction;
  if (direction === lastEffective) return state;
  if (direction === OPPOSITE[lastEffective]) return state;
  if (state.pendingDirections.length >= MAX_PENDING_DIRECTIONS) return state;
  return { ...state, pendingDirections: [...state.pendingDirections, direction] };
}

/** Pauses a running game or resumes a paused one. Other states are unchanged. */
export function togglePause(state: SnakeState): SnakeState {
  if (state.status === "running") return { ...state, status: "paused" };
  if (state.status === "paused") return { ...state, status: "running" };
  return state;
}

/** Pauses only if the game is currently running (for window blur). */
export function pauseIfRunning(state: SnakeState): SnakeState {
  return state.status === "running" ? { ...state, status: "paused" } : state;
}

/**
 * Advances the snake by one cell. Wall and self collisions end the game; the
 * tail moves out of the way on the same tick unless the snake is growing.
 */
export function stepSnake(state: SnakeState): SnakeState {
  if (state.status !== "running") return state;

  const queued = state.pendingDirections[0];
  const direction = queued ?? state.direction;
  const pendingDirections = queued !== undefined ? state.pendingDirections.slice(1) : state.pendingDirections;
  const head = state.snake[0];
  if (!head) return { ...state, status: "over", ate: false };

  const delta = DELTAS[direction];
  const nextHead: Point = { x: head.x + delta.x, y: head.y + delta.y };

  const hitsWall =
    nextHead.x < 0 || nextHead.x >= state.cols || nextHead.y < 0 || nextHead.y >= state.rows;
  if (hitsWall) {
    return { ...state, direction, pendingDirections, status: "over", ate: false };
  }

  const willEat = state.food !== null && samePoint(nextHead, state.food);
  // The tail cell frees up this tick unless the snake grows.
  const bodyToCheck = willEat ? state.snake : state.snake.slice(0, -1);
  if (isOnSnake(nextHead, bodyToCheck)) {
    return { ...state, direction, pendingDirections, status: "over", ate: false };
  }

  const grownSnake = [nextHead, ...state.snake];
  if (!willEat) {
    grownSnake.pop();
    return {
      ...state,
      snake: grownSnake,
      direction,
      pendingDirections,
      ate: false,
    };
  }

  const foodEaten = state.foodEaten + 1;
  const score = state.score + POINTS_PER_FOOD;
  const { food, rngState } = pickFoodPoint(grownSnake, state.cols, state.rows, state.rngState);
  const won = food === null;
  return {
    ...state,
    snake: grownSnake,
    direction,
    pendingDirections,
    food,
    score,
    foodEaten,
    rngState,
    status: won ? "won" : "running",
    ate: true,
  };
}
