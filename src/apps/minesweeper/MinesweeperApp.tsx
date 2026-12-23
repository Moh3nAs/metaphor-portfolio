"use client";

import PixelMineIcon from "@/assets/minesweeper/pixel-mine-icon.png";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { RetroButton } from "@/components/ui/RetroControls";
import { cx } from "@/lib/cx";
import {
  chordCell,
  createGame,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  getMinesRemaining,
  revealCell,
  toggleFlag,
  type DifficultyId,
  type MinesweeperCell,
  type MinesweeperState,
} from "@/features/minesweeper/engine";
import {
  loadBestTimes,
  recordBestTime,
  type BestTimes,
} from "@/features/minesweeper/best-times";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";

const NUMBER_COLORS: Record<number, string> = {
  1: "#0b3fd6",
  2: "#0a6b2a",
  3: "#c81e1e",
  4: "#1e2a8a",
  5: "#7a1f1f",
  6: "#006b6b",
  7: "#111111",
  8: "#4b5563",
};

const CELL_SIZE: Record<DifficultyId, number> = {
  beginner: 32,
  intermediate: 28,
  expert: 26,
};

function formatLed(value: number): string {
  if (value < 0) return `-${String(Math.min(99, Math.abs(value))).padStart(2, "0")}`;
  return String(Math.min(999, value)).padStart(3, "0");
}

function formatSeconds(seconds: number): string {
  return String(Math.min(999, Math.max(0, seconds))).padStart(3, "0");
}

function cellAriaLabel(cell: MinesweeperCell, row: number, col: number, lost: boolean): string {
  const position = `Row ${row + 1}, column ${col + 1}`;
  if (cell.state === "flagged") {
    return lost && !cell.hasMine ? `${position}, flagged incorrectly` : `${position}, flagged`;
  }
  if (cell.state === "revealed") {
    if (cell.hasMine) return `${position}, mine`;
    return cell.adjacent === 0
      ? `${position}, revealed, empty`
      : `${position}, revealed, ${cell.adjacent} adjacent ${cell.adjacent === 1 ? "mine" : "mines"}`;
  }
  return `${position}, hidden`;
}

/**
 * Minesweeper: classic rules powered by the pure engine in
 * `features/minesweeper`. Supports mouse, right-click flags, Flag mode for
 * touch, full keyboard play (arrows, Enter/Space, F) and persistent best times.
 */
export default function MinesweeperApp() {
  const [difficulty, setDifficulty] = useState<DifficultyId>("beginner");
  const [game, setGame] = useState<MinesweeperState>(() => createGame("beginner"));
  const [elapsed, setElapsed] = useState(0);
  const [bestTimes, setBestTimes] = useState<BestTimes>(() => loadBestTimes());
  const [flagMode, setFlagMode] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const [message, setMessage] = useState("Pick a cell to start. The first click is always safe.");

  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const startTimeRef = useRef<number | null>(null);
  const bestTimesRef = useRef<BestTimes>(bestTimes);

  const config = DIFFICULTIES[difficulty];
  const isOver = game.status === "won" || game.status === "lost";

  // Run the timer only while a game is in progress.
  useEffect(() => {
    if (game.status !== "playing") return;
    if (startTimeRef.current === null) startTimeRef.current = Date.now();
    const tick = () => {
      if (startTimeRef.current === null) return;
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    };
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [game.status]);

  const startNewGame = useCallback(
    (nextDifficulty: DifficultyId, focusBoard = false) => {
      startTimeRef.current = null;
      setGame(createGame(nextDifficulty));
      setElapsed(0);
      setFocusIndex(0);
      setMessage(
        `New ${DIFFICULTIES[nextDifficulty].name} game: ${DIFFICULTIES[nextDifficulty].mines} mines. First click is safe.`,
      );
      if (focusBoard) {
        window.requestAnimationFrame(() => cellRefs.current[0]?.focus());
      }
    },
    [],
  );

  const applyResult = useCallback(
    (previous: MinesweeperState, next: MinesweeperState) => {
      if (next === previous) return;
      setGame(next);
      if (previous.status === "idle" && next.status === "playing") {
        startTimeRef.current = Date.now();
        setElapsed(0);
        playSystemSound("click");
        return;
      }
      if (next.status === "won") {
        const finalSeconds = startTimeRef.current
          ? Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000))
          : Math.max(1, elapsed);
        setElapsed(finalSeconds);
        const result = recordBestTime(next.difficulty, finalSeconds, bestTimesRef.current);
        const updatedBestTimes = { ...bestTimesRef.current, [next.difficulty]: result.best };
        bestTimesRef.current = updatedBestTimes;
        setBestTimes(updatedBestTimes);
        setMessage(
          result.isNewBest
            ? `You cleared ${DIFFICULTIES[next.difficulty].name} in ${finalSeconds} seconds — new best time!`
            : `You cleared ${DIFFICULTIES[next.difficulty].name} in ${finalSeconds} seconds. Best: ${result.best}s.`,
        );
        if (!result.persisted && result.isNewBest) {
          setMessage(
            `You cleared ${DIFFICULTIES[next.difficulty].name} in ${finalSeconds} seconds — but this browser blocked saving your best time.`,
          );
        }
        playSystemSound("egg");
        return;
      }
      if (next.status === "lost") {
        const finalSeconds = startTimeRef.current
          ? Math.floor((Date.now() - startTimeRef.current) / 1000)
          : elapsed;
        setElapsed(finalSeconds);
        setMessage("Boom! You hit a mine. Choose New game to try again.");
        playSystemSound("error");
      }
    },
    [elapsed],
  );

  const activateCell = useCallback(
    (index: number) => {
      const previous = game;
      const cell = previous.cells[index];
      const next =
        cell?.state === "revealed" ? chordCell(previous, index) : revealCell(previous, index);
      applyResult(previous, next);
    },
    [applyResult, game],
  );

  const flagCell = useCallback(
    (index: number) => {
      const next = toggleFlag(game, index);
      if (next !== game) setGame(next);
    },
    [game],
  );

  const handleCellClick = (index: number) => {
    if (isOver) return;
    if (flagMode) flagCell(index);
    else activateCell(index);
  };

  const handleCellContextMenu = (event: MouseEvent<HTMLButtonElement>, index: number) => {
    event.preventDefault();
    if (isOver) return;
    flagCell(index);
  };

  const handleCellKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const key = event.key;
    const row = Math.floor(index / game.cols);
    const col = index % game.cols;
    let nextIndex: number | null = null;

    switch (key) {
      case "ArrowUp":
        nextIndex = row > 0 ? index - game.cols : index;
        break;
      case "ArrowDown":
        nextIndex = row < game.rows - 1 ? index + game.cols : index;
        break;
      case "ArrowLeft":
        nextIndex = col > 0 ? index - 1 : index;
        break;
      case "ArrowRight":
        nextIndex = col < game.cols - 1 ? index + 1 : index;
        break;
      case "Home":
        nextIndex = row * game.cols;
        break;
      case "End":
        nextIndex = row * game.cols + game.cols - 1;
        break;
      case "f":
      case "F":
        event.preventDefault();
        if (!isOver) flagCell(index);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (flagMode) {
          if (!isOver) flagCell(index);
        } else {
          activateCell(index);
        }
        return;
      default:
        return;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setFocusIndex(nextIndex);
      cellRefs.current[nextIndex]?.focus();
    }
  };

  useAppReset(
    "minesweeper",
    useCallback(() => {
      startNewGame(difficulty, true);
    }, [difficulty, startNewGame]),
  );

  const bestTime = bestTimes[difficulty];
  const cellSize = CELL_SIZE[difficulty];
  const rows = useMemo(() => {
    const result: number[][] = [];
    for (let row = 0; row < game.rows; row += 1) {
      const indices: number[] = [];
      for (let col = 0; col < game.cols; col += 1) indices.push(row * game.cols + col);
      result.push(indices);
    }
    return result;
  }, [game.cols, game.rows]);

  const face = game.status === "won" ? "😎" : game.status === "lost" ? "😵" : "🙂";

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 flex-wrap items-center gap-2 border-b border-win-shadow p-2 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Minesweeper controls"
      >
        <div role="group" aria-label="Difficulty" className="flex flex-wrap gap-1">
          {DIFFICULTY_ORDER.map((id) => {
            const option = DIFFICULTIES[id];
            const selected = difficulty === id;
            return (
              <RetroButton
                key={id}
                compact
                aria-pressed={selected}
                data-active={selected}
                title={`${option.rows} × ${option.cols}, ${option.mines} mines`}
                onClick={() => {
                  setDifficulty(id);
                  startNewGame(id);
                }}
              >
                {option.name}
              </RetroButton>
            );
          })}
        </div>
        <div className="ms-auto flex items-center gap-2">
          <RetroButton
            compact
            aria-pressed={flagMode}
            data-active={flagMode}
            onClick={() => setFlagMode((current) => !current)}
            title="When on, tapping a cell plants a flag. Right-click always flags."
          >
            <Flag size={13} aria-hidden="true" />
            Flag mode: {flagMode ? "On" : "Off"}
          </RetroButton>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        <div className="mx-auto flex w-max flex-col items-center gap-3">
          <div className="bevel-sunken flex w-full min-w-[260px] items-center justify-between gap-3 bg-win-gray p-2">
            <span className="minesweeper-led" aria-label={`Mines remaining: ${getMinesRemaining(game)}`}>
              {formatLed(getMinesRemaining(game))}
            </span>
            <RetroButton
              onClick={() => startNewGame(difficulty, true)}
              aria-label="New game"
              title="New game"
              className="min-w-[46px] text-lg leading-none"
            >
              <span aria-hidden="true">{face}</span>
            </RetroButton>
            <span className="minesweeper-led" aria-label={`Elapsed time: ${elapsed} seconds`}>
              {formatSeconds(elapsed)}
            </span>
          </div>

          <div
            role="grid"
            aria-label={`${config.name} Minesweeper board, ${config.rows} rows by ${config.cols} columns`}
            aria-rowcount={config.rows}
            aria-colcount={config.cols}
            className="bevel-sunken flex flex-col gap-[2px] bg-win-gray p-[6px]"
          >
            {rows.map((rowIndices, rowIndex) => (
              <div
                key={rowIndex}
                role="row"
                className="grid gap-[2px]"
                style={{ gridTemplateColumns: `repeat(${game.cols}, ${cellSize}px)` }}
              >
                {rowIndices.map((index) => {
                  const colIndex = index % game.cols;
                  const cell = game.cells[index];
                  if (!cell) return null;
                  const isFlagged = cell.state === "flagged";
                  const isRevealed = cell.state === "revealed";
                  const showMine =
                    cell.hasMine && !isFlagged && (isRevealed || game.status === "lost");
                  const isWrongFlag = isFlagged && game.status === "lost" && !cell.hasMine;
                  const isExploded = game.explodedIndex === index;
                  const isOpen = isRevealed || (cell.hasMine && !isFlagged && game.status === "lost");
                  const showNumber = isRevealed && !cell.hasMine && cell.adjacent > 0;

                  return (
                    <button
                      key={index}
                      ref={(node) => {
                        cellRefs.current[index] = node;
                      }}
                      type="button"
                      role="gridcell"
                      className="minesweeper-cell"
                      style={{
                        width: cellSize,
                        height: cellSize,
                        fontSize: Math.round(cellSize * 0.5),
                      }}
                      data-revealed={isOpen}
                      data-exploded={isExploded}
                      data-flagged={isFlagged}
                      tabIndex={index === focusIndex ? 0 : -1}
                      aria-label={cellAriaLabel(cell, rowIndex, colIndex, game.status === "lost")}
                      onClick={() => handleCellClick(index)}
                      onContextMenu={(event) => handleCellContextMenu(event, index)}
                      onKeyDown={(event) => handleCellKeyDown(event, index)}
                      onFocus={() => setFocusIndex(index)}
                    >
                      {isFlagged ? (
                        <span className="relative inline-flex items-center justify-center">
                          <Flag
                            size={Math.round(cellSize * 0.5)}
                            strokeWidth={2.5}
                            aria-hidden="true"
                            style={{ color: isWrongFlag ? "#b00000" : "#d11a1a" }}
                          />
                          {isWrongFlag ? (
                            <span
                              aria-hidden="true"
                              className="absolute font-pixel text-[11px] font-bold text-black"
                            >
                              ✕
                            </span>
                          ) : null}
                        </span>
                      ) : showMine ? (
                        <Bomb
                          size={Math.round(cellSize * 0.55)}
                          strokeWidth={2.5}
                          aria-hidden="true"
                          style={{ color: isExploded ? "#ffffff" : "#111111" }}
                        />
                      ) : showNumber ? (
                        <span style={{ color: NUMBER_COLORS[cell.adjacent] }}>{cell.adjacent}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <p className="max-w-[52ch] text-center text-xs text-win-muted">
            {flagMode
              ? "Flag mode is on: tap a cell to plant or remove a flag. Turn it off to reveal cells."
              : "Click or tap a cell to reveal it. Right-click (or turn on Flag mode) to flag. Click a revealed number with all its flags placed to chord."}
          </p>
        </div>
      </div>

      <div className="file-explorer__status shrink-0">
        <span role="status" aria-live="polite" className={cx("min-w-0 truncate", game.status === "lost" && "font-bold")}>
          {message}
        </span>
        <span className="shrink-0 text-win-muted">
          Best: {bestTime !== undefined ? `${bestTime}s` : "—"}
        </span>
      </div>
    </div>
  );
}
