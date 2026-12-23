export interface GameMetadata {
  id: "minesweeper" | "snake";
  name: string;
  description: string;
  route: string;
  controls: string[];
}

export const games: GameMetadata[] = [
  {
    id: "minesweeper",
    name: "Minesweeper",
    description:
      "The classic logic puzzle with Beginner, Intermediate and Expert boards, first-click safety, flags and a timer.",
    route: "/games/minesweeper",
    controls: [
      "Click or tap a cell to reveal it.",
      "Right-click (or turn on Flag mode and tap) to plant a flag.",
      "Arrow keys move between cells; Enter reveals; F flags the focused cell.",
    ],
  },
  {
    id: "snake",
    name: "Snake",
    description:
      "Guide the pixel snake to the apples, grow longer and avoid your own tail. Speeds up as you go.",
    route: "/games/snake",
    controls: [
      "Arrow keys or W A S D steer the snake.",
      "Space pauses or resumes; Enter starts a new game.",
      "On touch screens, swipe on the board or use the on-screen directional pad.",
    ],
  },
];

export function getGame(id: GameMetadata["id"]): GameMetadata {
  const game = games.find((entry) => entry.id === id);
  if (!game) {
    throw new Error(`Unknown game: ${id}`);
  }
  return game;
}
