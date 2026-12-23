import Image from "next/image";
import { cx } from "@/lib/cx";
import type { PixelIconName } from "@/types/app";

export interface PixelIconProps {
  name: PixelIconName;
  size?: number;
  alt?: string;
  className?: string;
}

/**
 * Renders one of the original pixel-art icons in /public/images/icons.
 * Icons are decorative by default; pass a meaningful `alt` when the icon
 * carries information on its own.
 */
export function PixelIcon({ name, size = 24, alt = "", className }: PixelIconProps) {
  const decorative = alt.length === 0;
  return (
    <Image
      src={`/images/icons/${name}.svg`}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      draggable={false}
      aria-hidden={decorative ? true : undefined}
      className={cx("pixelated inline-block shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    />
  );
}
