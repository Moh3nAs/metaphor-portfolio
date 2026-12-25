"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { RetroButton } from "@/components/ui/RetroControls";
import {
  createRunningGame,
  createSnakeGame,
  getTickIntervalMs,
  pauseIfRunning,
  POINTS_PER_FOOD,
  setDirection,
  SNAKE_COLS,
  SNAKE_ROWS,
  stepSnake,
  togglePause,
  type Direction,
  type SnakeState,
} from "@/features/snake/engine";
import { directionFromSwipe } from "@/features/snake/gestures";
import { loadSnakeHighScore, saveSnakeHighScore } from "@/features/snake/storage";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";

interface SnakeAppProps {
  /** Injected into the game container so keyboard events reach it. */
  className?: string;
}

const CELL_PX = 20;
const BOARD_WIDTH = SNAKE_COLS * CELL_PX;
const BOARD_HEIGHT = SNAKE_ROWS * CELL_PX;

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

const DIRECTION_BUTTONS: Array<{
  direction: Direction;
  label: string;
  className: string;
  icon: typeof ArrowUp;
}> = [
  { direction: "up", label: "Move up", className: "col-start-2 row-start-1", icon: ArrowUp },
  { direction: "left", label: "Move left", className: "col-start-1 row-start-2", icon: ArrowLeft },
  { direction: "right", label: "Move right", className: "col-start-3 row-start-2", icon: ArrowRight },
  { direction: "down", label: "Move down", className: "col-start-2 row-start-3", icon: ArrowDown },
];

function drawGame(canvas: HTMLCanvasElement, state: SnakeState): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const pixelWidth = Math.round(BOARD_WIDTH * ratio);
  const pixelHeight = Math.round(BOARD_HEIGHT * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.imageSmoothingEnabled = false;

  // Checkerboard field.
  for (let y = 0; y < state.rows; y += 1) {
    for (let x = 0; x < state.cols; x += 1) {
      context.fillStyle = (x + y) % 2 === 0 ? "#0b1f14" : "#0e2618";
      context.fillRect(x * CELL_PX, y * CELL_PX, CELL_PX, CELL_PX);
    }
  }

  // Apple.
  if (state.food) {
    const fx = state.food.x * CELL_PX;
    const fy = state.food.y * CELL_PX;
    context.fillStyle = "#ef4444";
    context.fillRect(fx + 4, fy + 6, 12, 11);
    context.fillRect(fx + 6, fy + 4, 8, 15);
    context.fillStyle = "#fca5a5";
    context.fillRect(fx + 6, fy + 7, 3, 3);
    context.fillStyle = "#22c55e";
    context.fillRect(fx + 10, fy + 1, 2, 4);
    context.fillRect(fx + 12, fy + 2, 3, 2);
  }

  // Snake, tail to head so the head draws on top.
  const total = state.snake.length;
  for (let index = total - 1; index >= 0; index -= 1) {
    const segment = state.snake[index];
    if (!segment) continue;
    const px = segment.x * CELL_PX;
    const py = segment.y * CELL_PX;
    if (index === 0) {
      context.fillStyle = "#bef264";
      context.fillRect(px + 1, py + 1, CELL_PX - 2, CELL_PX - 2);
      context.fillStyle = "#166534";
      context.fillRect(px + 2, py + 2, CELL_PX - 4, CELL_PX - 4);
      context.fillStyle = "#ecfccb";
      if (state.direction === "up" || state.direction === "down") {
        context.fillRect(px + 4, py + 10, 3, 3);
        context.fillRect(px + 13, py + 10, 3, 3);
      } else {
        context.fillRect(px + 10, py + 4, 3, 3);
        context.fillRect(px + 10, py + 13, 3, 3);
      }
    } else {
      // Fade the body from bright near the head to deep green at the tail.
      const shade = total > 1 ? index / (total - 1) : 0;
      context.fillStyle = shade < 0.5 ? "#4ade80" : "#22c55e";
      context.fillRect(px + 1, py + 1, CELL_PX - 2, CELL_PX - 2);
      context.fillStyle = "#15803d";
      context.fillRect(px + 1, py + CELL_PX - 4, CELL_PX - 2, 3);
    }
  }
}

/**
 * Snake: canvas-rendered pixel game driven by a pure, deterministic engine.
 * Keyboard (arrows / WASD / Space / Enter), swipe gestures and an on-screen
 * directional pad are all supported, and the high score is persisted locally.
 */
export default function SnakeApp({ className }: SnakeAppProps) {
  const [game, setGame] = useState<SnakeState>(() => createSnakeGame());
  const [highScore, setHighScore] = useState(() => loadSnakeHighScore());
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const gameRef = useRef(game);
  const highScoreRef = useRef(highScore);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const swipeRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  const commitGame = useCallback((next: SnakeState) => {
    const previous = gameRef.current;
    if (next === previous) return;
    gameRef.current = next;
    setGame(next);

    if (next.ate && next.status === "running") {
      playSystemSound("click");
    }
    if (next.status === "over" || next.status === "won") {
      if (next.score > highScoreRef.current) {
        highScoreRef.current = next.score;
        setHighScore(next.score);
        const saved = saveSnakeHighScore(next.score);
        setStorageNotice(
          saved ? null : "New high score, but this browser blocked saving it to local storage.",
        );
      }
      playSystemSound(next.status === "won" ? "egg" : "error");
    }
  }, []);

  const startGame = useCallback(() => {
    setStorageNotice(null);
    commitGame(createRunningGame());
    window.requestAnimationFrame(() => canvasRef.current?.focus());
  }, [commitGame]);

  const togglePauseGame = useCallback(() => {
    commitGame(togglePause(gameRef.current));
  }, [commitGame]);

  const steer = useCallback(
    (direction: Direction) => {
      const current = gameRef.current;
      if (current.status === "idle") {
        commitGame(setDirection(createRunningGame(current.rngState), direction));
        return;
      }
      if (current.status === "running") {
        commitGame(setDirection(current, direction));
      }
    },
    [commitGame],
  );

  // Main game loop: one timer per speed level, cleared whenever paused or over.
  useEffect(() => {
    if (game.status !== "running") return;
    const interval = window.setInterval(() => {
      commitGame(stepSnake(gameRef.current));
    }, getTickIntervalMs(game.foodEaten));
    return () => window.clearInterval(interval);
  }, [commitGame, game.foodEaten, game.status]);

  // Pause automatically if the browser window loses focus, so the snake never
  // dies while the visitor is looking at something else.
  useEffect(() => {
    const handleBlur = () => {
      const current = gameRef.current;
      if (current.status === "running") commitGame(pauseIfRunning(current));
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, [commitGame]);

  // Repaint the canvas whenever the game state changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawGame(canvas, game);
  }, [game]);

  useAppReset(
    "snake",
    useCallback(() => {
      startGame();
    }, [startGame]),
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const targetIsButton = event.target instanceof HTMLElement && event.target.closest("button") !== null;

    const direction = KEY_DIRECTIONS[key];
    if (direction) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      steer(direction);
      return;
    }
    if (key === " " || key === "Spacebar") {
      if (targetIsButton) return;
      event.preventDefault();
      const current = gameRef.current;
      if (current.status === "idle") startGame();
      else togglePauseGame();
      return;
    }
    if (key === "Enter") {
      if (targetIsButton) return;
      const current = gameRef.current;
      if (current.status === "idle" || current.status === "over" || current.status === "won") {
        event.preventDefault();
        startGame();
      }
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipeRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (unsupported in some older browsers).
    }
  };

  const processSwipe = (event: PointerEvent<HTMLCanvasElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const direction = directionFromSwipe(event.clientX - swipe.x, event.clientY - swipe.y);
    if (!direction) return;
    steer(direction);
    // Reset the origin so a continuous drag can chain turns without lifting.
    swipe.x = event.clientX;
    swipe.y = event.clientY;
  };

  const clearSwipe = (event: PointerEvent<HTMLCanvasElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    swipeRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Releasing a capture that was never granted is harmless.
    }
  };

  const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    processSwipe(event);
    clearSwipe(event);
  };

  const statusLabel =
    game.status === "idle"
      ? "Ready to play"
      : game.status === "running"
        ? "Playing"
        : game.status === "paused"
          ? "Paused"
          : game.status === "won"
            ? "You filled the board!"
            : "Game over";

  const isPlaying = game.status === "running";
  const canPause = game.status === "running" || game.status === "paused";
  const aimedDirection = game.pendingDirections[game.pendingDirections.length - 1] ?? game.direction;

  return (
    <div
      className={`app-page flex h-full min-h-0 flex-col outline-none ${className ?? ""}`}
      onKeyDown={handleKeyDown}
      data-snake-root
    >
      <div
        className="flex shrink-0 flex-wrap items-center gap-2 border-b border-win-shadow p-2 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Snake controls"
      >
        <RetroButton compact onClick={startGame}>
          <RotateCcw size={13} aria-hidden="true" />
          New game
        </RetroButton>
        <RetroButton compact onClick={togglePauseGame} disabled={!canPause}>
          {isPlaying ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {game.status === "paused" ? "Resume" : "Pause"}
        </RetroButton>
        <div className="ms-auto flex items-center gap-2">
          <span className="minesweeper-led" aria-label={`Score: ${game.score}`}>
            {String(game.score).padStart(4, "0")}
          </span>
          <span className="minesweeper-led" aria-label={`High score: ${highScore}`}>
            {String(highScore).padStart(4, "0")}
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-auto p-3">
        <div className="bevel-sunken relative shrink-0 bg-[#0b1f14] p-[6px]">
          <canvas
            ref={canvasRef}
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            tabIndex={0}
            role="img"
            aria-label={`Snake board. ${statusLabel}. Score ${game.score}, length ${game.snake.length}. Direction: ${aimedDirection}. Use arrow keys, W A S D, or swipe on the board to steer.`}
            className="pixelated block h-auto w-[min(86vw,360px)] max-w-full touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            style={{ aspectRatio: `${SNAKE_COLS} / ${SNAKE_ROWS}`, imageRendering: "pixelated" }}
            onClick={() => canvasRef.current?.focus({ preventScroll: true })}
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={handlePointerDown}
            onPointerMove={processSwipe}
            onPointerUp={handlePointerEnd}
            onPointerCancel={clearSwipe}
          />

          {game.status !== "running" ? (
            <div className="pointer-events-none absolute inset-[6px] flex flex-col items-center justify-center gap-2 bg-black/65 p-3 text-center text-white">
              <p className="font-pixel text-sm tracking-wide">
                {game.status === "idle"
                  ? "SNAKE"
                  : game.status === "paused"
                    ? "PAUSED"
                    : game.status === "won"
                      ? "BOARD CLEARED!"
                      : "GAME OVER"}
              </p>
              {game.status === "idle" ? (
                <p className="max-w-[30ch] text-xs leading-relaxed text-white/85">
                  Eat apples, grow longer, avoid the walls and your own tail. Speeds up as you go.
                </p>
              ) : null}
              {game.status === "over" ? (
                <p className="text-xs text-white/90">
                  Score {game.score} · {game.snake.length} segments
                </p>
              ) : null}
              <button
                type="button"
                className="retro-btn pointer-events-auto mt-1"
                onClick={game.status === "paused" ? togglePauseGame : startGame}
              >
                {game.status === "paused" ? (
                  <>
                    <Play size={14} aria-hidden="true" />
                    Resume
                  </>
                ) : game.status === "idle" ? (
                  <>
                    <Play size={14} aria-hidden="true" />
                    Start game
                  </>
                ) : (
                  <>
                    <RotateCcw size={14} aria-hidden="true" />
                    Play again
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>

        <div className="grid w-fit grid-cols-3 gap-1.5" role="group" aria-label="Direction pad">
          {DIRECTION_BUTTONS.map(({ direction, label, className: positionClass, icon: Icon }) => (
            <RetroButton
              key={direction}
              compact
              aria-label={label}
              className={`${positionClass} h-11 w-14 justify-center`}
              onClick={() => {
                steer(direction);
                canvasRef.current?.focus();
              }}
            >
              <Icon size={18} aria-hidden="true" />
            </RetroButton>
          ))}
          <RetroButton
            compact
            aria-label={isPlaying ? "Pause game" : "Resume game"}
            className="col-start-2 row-start-2 h-11 w-14 justify-center"
            disabled={!canPause}
            onClick={togglePauseGame}
          >
            {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          </RetroButton>
        </div>

        <p className="max-w-[46ch] text-center text-xs leading-relaxed text-win-muted">
          Swipe on the board or use the pad on touch screens. Keyboard: arrows or W A S D steer,
          Space pauses, Enter starts. Each apple is {POINTS_PER_FOOD} points.
        </p>
      </div>

      <div className="file-explorer__status shrink-0">
        <span role="status" aria-live="polite" className="min-w-0 truncate">
          {storageNotice ?? `${statusLabel} · Score ${game.score} · Length ${game.snake.length}`}
        </span>
        <span className="hidden shrink-0 text-win-muted sm:inline">
          High score {highScore}
        </span>
      </div>
    </div>
  );
}
