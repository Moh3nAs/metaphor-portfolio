import type { CSSProperties } from "react";

interface SpriteProps {
  size: number;
  className?: string;
}

const spriteStyle = (size: number): CSSProperties => ({
  width: size,
  height: size,
  imageRendering: "pixelated",
});

const spriteClassName = (className?: string): string =>
  className ? `inline-block shrink-0 select-none ${className}` : "inline-block shrink-0 select-none";

/**
 * Hand-built 16 × 16 pixel-art sprites for Minesweeper. They use crisp-edged
 * SVG rects/paths instead of modern stroke icon sets so the game matches the
 * retro OS icon language.
 */
export function PixelMine({
  size,
  exploded = false,
  className,
}: SpriteProps & { exploded?: boolean }) {
  const body = exploded ? "#ffffff" : "#111111";
  const highlight = exploded ? "#ff3b30" : "#ffffff";
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={spriteClassName(className)}
      style={spriteStyle(size)}
    >
      <path
        fill={body}
        d="M7 0h2v1H7zM6 1h4v1H6zM7 2h2v1H7zM0 7h2v2H0zM14 7h2v2h-2zM3 3h2v2H3zM11 3h2v2h-2zM3 11h2v2H3zM11 11h2v2h-2zM6 3h4v1H6zM5 4h6v1H5zM4 5h8v1H4zM3 6h10v1H3zM2 7h12v2H2zM3 9h10v1H3zM4 10h8v1H4zM5 11h6v1H5zM6 12h4v1H6zM7 13h2v1H7zM7 14h2v1H7z"
      />
      <path fill={highlight} d="M5 5h2v1H5zM5 6h1v1H5z" />
    </svg>
  );
}

export function PixelFlag({
  size,
  wrong = false,
  className,
}: SpriteProps & { wrong?: boolean }) {
  const cloth = wrong ? "#8a0000" : "#d11a1a";
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={spriteClassName(className)}
      style={spriteStyle(size)}
    >
      <path fill={cloth} d="M5 1h6v1H5zM5 2h5v1H5zM5 3h4v1H5zM5 4h3v1H5zM5 5h2v1H5zM5 6h1v1H5z" />
      <path fill="#111111" d="M4 1h1v12H4zM3 12h3v1H3zM2 13h5v1H2zM3 14h3v1H3z" />
      <path
        fill="#ffd75e"
        d="M5 2h1v1H5z"
      />
      {wrong ? <path fill="#111111" d="M11 2h1v1h-1zM12 3h1v1h-1zM12 5h1v1h-1zM11 6h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1z" /> : null}
    </svg>
  );
}

export type FaceStatus = "playing" | "won" | "lost";

export function PixelFace({
  size,
  status = "playing",
  className,
}: SpriteProps & { status?: FaceStatus }) {
  const mouth =
    status === "lost"
      ? "M5 10h1v-1H5zM6 9h1v1H6zM9 9h1v1H9zM10 10h1v-1h-1zM6 10h4v1H6z"
      : status === "won"
        ? "M4 8h1v1H4zM5 9h2v1H5zM9 9h2v1H9zM11 8h1v1h-1z"
        : "M4 8h1v1H4zM5 9h1v1H5zM6 10h4v1H6zM10 9h1v1h-1zM11 8h1v1h-1z";

  const eyes =
    status === "lost"
      ? "M4 4h2v1H4zM6 5h2v1H6zM4 6h2v1H4zM10 4h2v1h-2zM9 5h2v1H9zM10 6h2v1h-2z"
      : status === "won"
        ? "M3 4h10v2H3zM6 5h4v2H6z"
        : "M5 5h2v2H5zM9 5h2v2H9z";

  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={spriteClassName(className)}
      style={spriteStyle(size)}
    >
      <path
        fill="#111111"
        d="M6 0h4v1H6zM4 1h8v1H4zM3 2h10v1H3zM2 3h12v2H2zM1 5h14v6H1zM2 11h12v2H2zM3 13h10v1H3zM4 14h8v1H4zM6 15h4v1H6z"
      />
      <path
        fill="#ffd93b"
        d="M6 1h4v1H6zM4 2h8v1H4zM3 3h10v2H3zM2 5h12v6H2zM3 11h10v2H3zM4 13h8v1H4zM6 14h4v1H6z"
      />
      <path fill="#111111" d={eyes} />
      <path fill="#111111" d={mouth} />
    </svg>
  );
}
