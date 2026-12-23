export type WallpaperId = "emerald-hills" | "mountain-dawn" | "midnight-city" | "desert-dusk";

export interface WallpaperDefinition {
  id: WallpaperId;
  name: string;
  description: string;
  src: string;
  /** Used as a background colour while the SVG decodes or if images are blocked. */
  fallback: string;
}

export const wallpapers: WallpaperDefinition[] = [
  {
    id: "emerald-hills",
    name: "Emerald Hills",
    description: "Teal skies, rolling hills and a winding trail. The default Mohsen OS desktop.",
    src: "/images/wallpapers/emerald-hills.svg",
    fallback: "#1f6f8f",
  },
  {
    id: "mountain-dawn",
    name: "Mountain Dawn",
    description: "Sunrise over a quiet alpine lake rendered in dithered pixel bands.",
    src: "/images/wallpapers/mountain-dawn.svg",
    fallback: "#2a1d52",
  },
  {
    id: "midnight-city",
    name: "Midnight City",
    description: "A late-night skyline with warm windows, a full moon and a whole lot of stars.",
    src: "/images/wallpapers/midnight-city.svg",
    fallback: "#081428",
  },
  {
    id: "desert-dusk",
    name: "Desert Dusk",
    description: "Layered dunes, cacti and a giant retro sun sinking below the horizon.",
    src: "/images/wallpapers/desert-dusk.svg",
    fallback: "#5b1e5c",
  },
];

export const DEFAULT_WALLPAPER: WallpaperId = "emerald-hills";

export function isWallpaperId(value: unknown): value is WallpaperId {
  return typeof value === "string" && wallpapers.some((wallpaper) => wallpaper.id === value);
}

export function getWallpaper(id: WallpaperId): WallpaperDefinition {
  const wallpaper = wallpapers.find((entry) => entry.id === id);
  if (!wallpaper) {
    throw new Error(`Unknown wallpaper: ${id}`);
  }
  return wallpaper;
}
