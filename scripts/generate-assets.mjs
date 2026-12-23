/**
 * Generates the original pixel-art assets used by Mohsen OS 98.
 * Everything is deterministic so the output can be reviewed in version control.
 *
 * Usage: npm run assets:generate
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const iconsDir = path.join(root, "public", "images", "icons");
const wallpapersDir = path.join(root, "public", "images", "wallpapers");
const imagesDir = path.join(root, "public", "images");
const appDir = path.join(root, "src", "app");

for (const dir of [iconsDir, wallpapersDir, imagesDir, appDir]) {
  mkdirSync(dir, { recursive: true });
}

/* -------------------------------------------------------------------------- */
/*  Pixel raster                                                              */
/* -------------------------------------------------------------------------- */

class Raster {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Array(width * height).fill(null);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  set(x, y, color) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (this.inside(px, py)) this.pixels[py * this.width + px] = color;
  }

  get(x, y) {
    if (!this.inside(x, y)) return null;
    return this.pixels[y * this.width + x];
  }

  rect(x, y, w, h, color) {
    for (let py = y; py < y + h; py += 1) {
      for (let px = x; px < x + w; px += 1) this.set(px, py, color);
    }
  }

  hline(x1, x2, y, color) {
    const start = Math.min(x1, x2);
    const end = Math.max(x1, x2);
    for (let x = start; x <= end; x += 1) this.set(x, y, color);
  }

  vline(x, y1, y2, color) {
    const start = Math.min(y1, y2);
    const end = Math.max(y1, y2);
    for (let y = start; y <= end; y += 1) this.set(x, y, color);
  }

  line(x1, y1, x2, y2, color, thickness = 1) {
    let x = Math.round(x1);
    let y = Math.round(y1);
    const tx = Math.round(x2);
    const ty = Math.round(y2);
    const dx = Math.abs(tx - x);
    const dy = Math.abs(ty - y);
    const sx = x < tx ? 1 : -1;
    const sy = y < ty ? 1 : -1;
    let err = dx - dy;
    const offset = Math.floor((thickness - 1) / 2);

    for (;;) {
      this.rect(x - offset, y - offset, thickness, thickness, color);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  stroke(points, color, thickness = 1) {
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      this.line(a[0], a[1], b[0], b[1], color, thickness);
    }
  }

  circle(cx, cy, radius, color) {
    for (let y = cy - radius; y <= cy + radius; y += 1) {
      for (let x = cx - radius; x <= cx + radius; x += 1) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius * radius + radius * 0.35) {
          this.set(x, y, color);
        }
      }
    }
  }

  polygon(points, color) {
    const ys = points.map((point) => point[1]);
    const top = Math.max(0, Math.floor(Math.min(...ys)));
    const bottom = Math.min(this.height - 1, Math.ceil(Math.max(...ys)));
    for (let y = top; y <= bottom; y += 1) {
      const nodes = [];
      for (let i = 0; i < points.length; i += 1) {
        const current = points[i];
        const next = points[(i + 1) % points.length];
        const [x1, y1] = current;
        const [x2, y2] = next;
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          nodes.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i + 1 < nodes.length; i += 2) {
        const start = Math.ceil(nodes[i]);
        const end = Math.floor(nodes[i + 1]);
        for (let x = start; x <= end; x += 1) this.set(x, y, color);
      }
    }
  }

  toSvg() {
    const paths = new Map();
    for (let y = 0; y < this.height; y += 1) {
      let x = 0;
      while (x < this.width) {
        const color = this.pixels[y * this.width + x];
        if (!color) {
          x += 1;
          continue;
        }
        let end = x + 1;
        while (end < this.width && this.pixels[y * this.width + end] === color) {
          end += 1;
        }
        const length = end - x;
        const previous = paths.get(color) ?? "";
        paths.set(color, `${previous}M${x} ${y}h${length}v1h-${length}z`);
        x = end;
      }
    }
    const shapes = [...paths.entries()].map(
      ([color, data]) => `<path fill="${color}" d="${data}"/>`,
    );
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}" shape-rendering="crispEdges" role="img">`,
      ...shapes,
      "</svg>",
      "",
    ].join("\n");
  }
}

/* -------------------------------------------------------------------------- */
/*  Colour utilities                                                          */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(rgb) {
  return `#${rgb
    .map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0"))
    .join("")}`;
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(ca.map((value, index) => value + (cb[index] - value) * t));
}

const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** Vertical multi-stop gradient with ordered dithering for a retro look. */
function gradient(raster, x, y, width, height, stops, strength = 16) {
  for (let py = 0; py < height; py += 1) {
    const t = height <= 1 ? 0 : py / (height - 1);
    const scaled = t * (stops.length - 1);
    const index = Math.min(stops.length - 2, Math.floor(scaled));
    const local = scaled - index;
    const from = hexToRgb(stops[index]);
    const to = hexToRgb(stops[index + 1]);
    for (let px = 0; px < width; px += 1) {
      const threshold = BAYER_4[(y + py) % 4][(x + px) % 4] / 16 - 0.5;
      const rgb = from.map((channel, channelIndex) =>
        channel + (to[channelIndex] - channel) * local + threshold * strength,
      );
      raster.set(x + px, y + py, rgbToHex(rgb));
    }
  }
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cloud(raster, x, y, scale, light, shade) {
  const w = 6 * scale;
  raster.rect(x, y + 2 * scale, w * 2, 2 * scale, light);
  raster.rect(x + 2 * scale, y, w, 2 * scale, light);
  raster.rect(x + 1 * scale, y + 1 * scale, w + 2 * scale, 2 * scale, light);
  raster.rect(x, y + 3 * scale, w * 2, scale, shade);
  raster.rect(x + 2 * scale, y + 1 * scale + scale, w - scale, scale, shade);
}

/* -------------------------------------------------------------------------- */
/*  Wallpapers                                                                */
/* -------------------------------------------------------------------------- */

function mountainDawn() {
  const r = new Raster(160, 90);
  gradient(r, 0, 0, 160, 62, ["#14143f", "#3c256b", "#9a3f78", "#e86664", "#f9a25c"], 18);

  // Stars
  const random = seededRandom(7);
  for (let i = 0; i < 70; i += 1) {
    const x = Math.floor(random() * 160);
    const y = Math.floor(random() * 34);
    if (random() > 0.35) r.set(x, y, random() > 0.7 ? "#ffe9c9" : "#c9b6ff");
  }

  // Sun and halo
  r.circle(112, 43, 13, "#f28f5b");
  r.circle(112, 43, 10, "#ffc46b");
  r.circle(112, 43, 8, "#ffe6a3");

  // Distant mountains
  r.polygon(
    [
      [0, 60],
      [0, 47],
      [14, 39],
      [26, 49],
      [42, 31],
      [58, 49],
      [72, 41],
      [88, 52],
      [103, 43],
      [120, 55],
      [136, 44],
      [160, 55],
      [160, 62],
    ],
    "#523178",
  );
  // Snow caps
  r.polygon(
    [
      [42, 31],
      [48, 38],
      [44, 37],
      [41, 41],
      [38, 37],
      [35, 39],
    ],
    "#e8d6ef",
  );
  r.polygon(
    [
      [14, 39],
      [20, 44],
      [16, 44],
      [13, 47],
      [10, 44],
      [7, 45],
    ],
    "#d7c2e6",
  );
  r.polygon(
    [
      [136, 44],
      [141, 49],
      [137, 48],
      [134, 51],
      [131, 48],
    ],
    "#d7c2e6",
  );

  // Mid mountains
  r.polygon(
    [
      [0, 66],
      [0, 55],
      [20, 48],
      [35, 58],
      [52, 50],
      [70, 60],
      [86, 53],
      [104, 61],
      [122, 52],
      [142, 60],
      [160, 51],
      [160, 68],
    ],
    "#33215c",
  );
  // Mist
  r.rect(0, 62, 160, 2, "#7e4f93");
  for (let x = 0; x < 160; x += 1) {
    if ((x + 3) % 11 < 5) r.set(x, 63, "#b473a3");
  }

  // Lake
  gradient(r, 0, 64, 160, 26, ["#2a1d52", "#161335", "#0e0c26"], 12);
  const sunReflection = ["#ffe6a3", "#ffc46b", "#f28f5b", "#c96167"];
  for (let i = 0; i < 9; i += 1) {
    const width = 12 - Math.floor(i * 0.9);
    const y = 65 + i * 2;
    r.hline(112 - Math.floor(width / 2), 112 + Math.floor(width / 2), y, sunReflection[i % sunReflection.length]);
  }
  for (let i = 0; i < 28; i += 1) {
    const x = Math.floor(random() * 160);
    const y = 66 + Math.floor(random() * 22);
    r.hline(x, x + 2 + Math.floor(random() * 6), y, i % 3 === 0 ? "#4f3a85" : "#3a2a6b");
  }
  // Mountain reflection hints
  for (let x = 0; x < 160; x += 1) {
    if (x % 7 < 3) r.set(x, 66 + ((x * 3) % 5), "#241a4a");
  }

  // Foreground shore and pines
  r.polygon(
    [
      [0, 90],
      [0, 77],
      [14, 74],
      [26, 79],
      [38, 82],
      [48, 90],
    ],
    "#0c0a1f",
  );
  r.polygon(
    [
      [160, 90],
      [160, 76],
      [146, 73],
      [132, 79],
      [120, 83],
      [110, 90],
    ],
    "#0c0a1f",
  );
  for (const [x, height] of [
    [8, 14],
    [15, 11],
    [24, 9],
    [143, 13],
    [151, 16],
    [157, 11],
  ]) {
    for (let i = 0; i < height; i += 1) {
      const half = Math.floor(i * 0.45);
      r.hline(x - half, x + half, 84 - height + i, "#0c0a1f");
    }
    r.rect(x, 84 - height + 2, 1, height - 2, "#0c0a1f");
  }
  // Tiny birds
  for (const [x, y] of [
    [34, 30],
    [40, 26],
    [52, 34],
    [60, 29],
  ]) {
    r.set(x, y, "#23163f");
    r.set(x - 1, y - 1, "#23163f");
    r.set(x + 1, y - 1, "#23163f");
  }
  return r;
}

function midnightCity() {
  const r = new Raster(160, 90);
  gradient(r, 0, 0, 160, 74, ["#040818", "#0b1b3d", "#1b3768", "#3a4a86"], 15);
  const random = seededRandom(21);

  for (let i = 0; i < 120; i += 1) {
    const x = Math.floor(random() * 160);
    const y = Math.floor(random() * 48);
    const tone = random();
    r.set(x, y, tone > 0.82 ? "#ffe6a3" : tone > 0.45 ? "#cfe8ff" : "#8ba6d9");
  }
  // Moon
  r.circle(127, 19, 11, "#42578f");
  r.circle(127, 19, 9, "#f4edc6");
  r.circle(130, 16, 2, "#d8cf9f");
  r.circle(124, 22, 1, "#d8cf9f");
  r.circle(131, 22, 1, "#d8cf9f");

  // Back skyline
  let x = -4;
  while (x < 160) {
    const width = 8 + Math.floor(random() * 9);
    const height = 16 + Math.floor(random() * 22);
    const top = 76 - height;
    r.rect(x, top, width, height + 2, "#142348");
    for (let wy = top + 3; wy < 72; wy += 4) {
      for (let wx = x + 2; wx < x + width - 1; wx += 3) {
        if (random() > 0.72) r.set(wx, wy, random() > 0.5 ? "#f3c969" : "#64c7d9");
      }
    }
    x += width + 1;
  }

  // Front skyline
  x = -2;
  let index = 0;
  while (x < 160) {
    const width = 10 + Math.floor(random() * 11);
    const height = 12 + Math.floor(random() * 24);
    const top = 79 - height;
    const color = index % 3 === 0 ? "#091126" : index % 3 === 1 ? "#0c1731" : "#0a1229";
    r.rect(x, top, width, height + 4, color);
    if (index % 4 === 1) r.rect(x + Math.floor(width / 2), top - 5, 1, 5, "#091126");
    if (index % 4 === 1) r.set(x + Math.floor(width / 2), top - 6, "#ff6b6b");
    for (let wy = top + 3; wy < 84; wy += 4) {
      for (let wx = x + 2; wx < x + width - 2; wx += 3) {
        if (random() > 0.56) {
          r.rect(wx, wy, 2, 2, random() > 0.35 ? "#ffd166" : "#58d6e8");
        }
      }
    }
    x += width + 1;
    index += 1;
  }

  // Street glow
  for (let px = 0; px < 160; px += 1) {
    const tone = random();
    r.set(px, 85, tone > 0.7 ? "#1c315c" : "#0a1229");
    r.set(px, 86, tone > 0.8 ? "#ffd166" : "#13244a");
    r.set(px, 87, "#0a1229");
    r.set(px, 88, "#070d1e");
    r.set(px, 89, "#050916");
  }
  return r;
}

function desertDusk() {
  const r = new Raster(160, 90);
  gradient(r, 0, 0, 160, 64, ["#180d3b", "#451754", "#8f245a", "#d44b52", "#f68a4f", "#ffd08a"], 17);
  const random = seededRandom(33);
  for (let i = 0; i < 55; i += 1) {
    const x = Math.floor(random() * 160);
    const y = Math.floor(random() * 26);
    r.set(x, y, random() > 0.6 ? "#ffe4c4" : "#c9a8e8");
  }

  // Big retro sun with horizon stripes
  r.circle(72, 55, 19, "#ffb266");
  r.circle(72, 55, 16, "#ffe3a1");
  for (let stripe = 0; stripe < 5; stripe += 1) {
    const y = 59 + stripe * 3;
    const gap = 1 + stripe;
    r.hline(72 - 17, 72 + 17, y, mix("#d44b52", "#f68a4f", stripe / 5));
    if (gap > 0) r.hline(72 - 17, 72 + 17, y + 1, stripe > 2 ? "#b03a55" : "#e2634f");
  }

  // Small birds
  for (const [bx, by] of [
    [30, 26],
    [36, 22],
    [112, 30],
    [119, 26],
    [126, 33],
  ]) {
    r.set(bx, by, "#2a1441");
    r.set(bx - 1, by - 1, "#2a1441");
    r.set(bx + 1, by - 1, "#2a1441");
  }

  // Dunes
  const dune = (base, amplitude, phase, color, highlight) => {
    for (let px = 0; px < 160; px += 1) {
      const wave =
        Math.sin((px + phase) / 19) * amplitude + Math.sin((px + phase * 2) / 7) * (amplitude * 0.22);
      const top = Math.round(base + wave);
      for (let py = top; py < 90; py += 1) r.set(px, py, color);
      r.set(px, top, highlight);
    }
  };
  dune(63, 4, 4, "#b54252", "#f58c5e");
  dune(70, 5, 28, "#8a2e4e", "#dd6b58");
  dune(78, 4, 10, "#5d1e44", "#b4475b");
  dune(85, 3, 40, "#351432", "#7e2d4c");

  // Cacti silhouettes
  const cactus = (cx, base, height) => {
    const dark = "#25102c";
    r.rect(cx, base - height, 3, height, dark);
    r.rect(cx - 3, base - height + 5, 3, 2, dark);
    r.rect(cx - 3, base - height + 5, 2, 7, dark);
    r.rect(cx + 3, base - height + 9, 3, 2, dark);
    r.rect(cx + 4, base - height + 4, 2, 7, dark);
  };
  cactus(26, 80, 20);
  cactus(136, 82, 24);
  cactus(146, 84, 12);
  return r;
}

function emeraldHills() {
  const r = new Raster(160, 90);
  gradient(r, 0, 0, 160, 56, ["#1f6f8f", "#3c9fb0", "#8fd6c4", "#d5f2dc"], 16);

  // Sun
  r.circle(126, 22, 10, "#fff1b8");
  r.circle(126, 22, 7, "#fff9de");

  // Clouds
  cloud(r, 22, 16, 2, "#f6fff8", "#c5e9e2");
  cloud(r, 76, 10, 1, "#f6fff8", "#c5e9e2");
  cloud(r, 116, 34, 1, "#e9fbf4", "#b8dfd8");
  cloud(r, 4, 40, 1, "#f6fff8", "#c5e9e2");

  // Distant hills
  const hill = (base, amplitude, frequency, phase, color, topColor, startY = 0) => {
    for (let px = 0; px < 160; px += 1) {
      const y = Math.round(base + Math.sin(px / frequency + phase) * amplitude);
      for (let py = Math.max(startY, y); py < 90; py += 1) r.set(px, py, color);
      r.set(px, y, topColor);
      if (y + 1 >= startY) r.set(px, y + 1, topColor);
    }
  };
  hill(58, 7, 22, 0.4, "#3d8d7c", "#7fc8a7");
  hill(65, 8, 18, 2.2, "#24705f", "#56ab8d");
  hill(73, 7, 26, 4.4, "#145447", "#3a947c");
  // Bottom foreground fill under path
  r.rect(0, 84, 160, 6, "#0e3f37");

  // Winding path
  for (let y = 64; y < 90; y += 1) {
    const t = (y - 64) / 26;
    const center = 82 + Math.sin((y - 64) / 5.5) * (4 + t * 12) + t * 10;
    const half = 1 + t * 9;
    for (let x = Math.round(center - half); x <= Math.round(center + half); x += 1) {
      const edge = x <= center - half + 1 || x >= center + half - 1;
      r.set(x, y, edge ? "#b8aa70" : (x + y) % 3 === 0 ? "#e7dca4" : "#d6c98c");
    }
  }

  // Pixel trees
  const tree = (cx, base, height, color, light) => {
    r.rect(cx, base - 2, 2, 4, "#0d2d2b");
    for (let i = 0; i < height; i += 1) {
      const half = Math.max(0, Math.round((i / height) * 6));
      if ((i + cx) % 2 === 0) r.hline(cx - half, cx + 1 + half, base - 2 - i, i % 3 === 0 ? light : color);
    }
  };
  tree(18, 75, 17, "#0f463d", "#2c7a64");
  tree(28, 80, 13, "#0d3d36", "#2c7a64");
  tree(144, 82, 19, "#0f463d", "#2c7a64");
  tree(134, 74, 12, "#0d3d36", "#2c7a64");

  // Tiny flowers in foreground
  const random = seededRandom(51);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(random() * 160);
    const y = 82 + Math.floor(random() * 7);
    r.set(x, y, random() > 0.5 ? "#ffd75e" : "#ff8fb3");
  }
  // Birds
  for (const [x, y] of [
    [58, 24],
    [64, 21],
    [70, 25],
    [94, 18],
  ]) {
    r.set(x, y, "#1b4f63");
    r.set(x - 1, y - 1, "#1b4f63");
    r.set(x + 1, y - 1, "#1b4f63");
  }
  return r;
}

const wallpapers = {
  "emerald-hills": emeraldHills(),
  "mountain-dawn": mountainDawn(),
  "midnight-city": midnightCity(),
  "desert-dusk": desertDusk(),
};

for (const [name, raster] of Object.entries(wallpapers)) {
  writeFileSync(path.join(wallpapersDir, `${name}.svg`), raster.toSvg());
}

/* -------------------------------------------------------------------------- */
/*  Icons                                                                     */
/* -------------------------------------------------------------------------- */

const PALETTE = {
  k: "#141414",
  w: "#ffffff",
  g: "#c6c6c6",
  l: "#e9e9e9",
  d: "#808080",
  m: "#5c5c5c",
  h: "#333333",
  b: "#000080",
  B: "#1656c9",
  c: "#00a6a6",
  C: "#7fe7e0",
  y: "#ffd75e",
  Y: "#ffb000",
  o: "#ff8c00",
  r: "#e53935",
  R: "#8b0000",
  p: "#ff8fb3",
  P: "#b04a8c",
  n: "#7a4a1f",
  N: "#c98a2b",
  e: "#1f8a3b",
  E: "#69d86f",
  t: "#f5deb3",
  s: "#f2c18d",
  S: "#c98e5f",
  x: "#0d1b2a",
};

const matrices = {
  "my-computer": [
    "................",
    "..kkkkkkkkkkkk..",
    "..kwwwwwwwwwwk..",
    "..kwccccccccwk..",
    "..kwcCCCCCCcwk..",
    "..kwcCbbbbCcwk..",
    "..kwcCbwwbCcwk..",
    "..kwcCbbbbCcwk..",
    "..kwccccccccwk..",
    "..kwwwwwwwwwwk..",
    "..kkkkkkkkkkkk..",
    "....kkkkkkkk....",
    "...kggggggggk...",
    "..kggggggggggk..",
    "..kddddddddddk..",
    "................",
  ],
  about: [
    "................",
    ".....kkkkkk.....",
    "....kssssssk....",
    "....kssssssk....",
    "....kskssksk....",
    "....kssssssk....",
    "....ksskkssk....",
    ".....kkkkkk.....",
    "...kkbbbbbbkk...",
    "..kbbbbbbbbbbk..",
    ".kbbbbbbbbbbbbk.",
    ".kbbbbwwwwbbbbk.",
    ".kbbbbbbbbbbbbk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  experience: [
    "................",
    "................",
    "....kkkkkkkk....",
    "...kNNNNNNNNk...",
    "..kkkkkkkkkkkk..",
    "..kNNNNNNNNNNk..",
    "..kNNNNyyNNNNk..",
    "..kNNNNyyNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
  projects: [
    "................",
    "..kkkk..........",
    ".kNNNNkkkkkkkkk.",
    ".kNnnnnnnnnnnnk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNwwwwwwwwwwNk.",
    ".kNwbbbbbbbbwNk.",
    ".kNwwwwwwwwwwNk.",
    ".kNwccccccccwNk.",
    ".kNwwwwwwwwwwNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  skills: [
    "................",
    "....kkkkkkkk....",
    "..kkkggggggkkk..",
    ".kggggggggggggk.",
    ".kgkbbbbbbbbkgk.",
    ".kgkbCCCCCCbkgk.",
    "kkggbCccccCbggkk",
    "kgggbCccccCbgggk",
    "kgggbCccccCbgggk",
    "kkggbCccccCbggkk",
    ".kgkbCCCCCCbkgk.",
    ".kgkbbbbbbbbkgk.",
    ".kggggggggggggk.",
    "..kkkggggggkkk..",
    "....kkkkkkkk....",
    "................",
  ],
  resume: [
    "................",
    "..kkkkkkkkkkk...",
    "..kwwwwwwwwwk...",
    "..kwbbbbbbbwk...",
    "..kwwwwwwwwwk...",
    "..kwdddddddwk...",
    "..kwwwwwwwwwk...",
    "..kwddddddwwwk..",
    "..kwwwwwwwwwk...",
    "..kwddddddwwwk..",
    "..kwwwwwwwwwk...",
    "..kwdddddwwwwk..",
    "..kwwwwwwwwwk...",
    "..kkkkkkkkkkk...",
    "................",
    "................",
  ],
  contact: [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwwkkkkkkkkwwk.",
    ".kwwwkwwwwkwwwk.",
    ".kwwwwkwwkwwwwk.",
    ".kwwwwwkkwwwwwk.",
    ".kwwwwkwwkwwwwk.",
    ".kwwwkwwwwkwwwk.",
    ".kwwkkkkkkkkwwk.",
    ".kwwwwwwwwwwwwk.",
    ".kbbbbbbbbbbbbk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  "control-panel": [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwkbbbbbbbbkwk.",
    ".kwkwwkwwwwwkwk.",
    ".kwkbbbbbbbbkwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwkcccccccckwk.",
    ".kwkwwwwkwwwkwk.",
    ".kwkcccccccckwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
    "................",
  ],
  notepad: [
    "................",
    "...kkkkkkkkkkk..",
    "...kwwwwwwwwwk..",
    "...kwbbbbbbbwk..",
    "...kwwwwwwwwwk..",
    "...kwggggggwwk..",
    "...kwwwwwwwwwk..",
    "...kwggggggwwk..",
    "...kwwwwwwwwwk..",
    "...kwggggwwwwk..",
    "...kwwwwwwwwwk..",
    "...kwggggggwwk..",
    "...kwwwwwwwwwk..",
    "...kkkkkkkkkkk..",
    "................",
    "................",
  ],
  terminal: [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kxxxxxxxxxxxxk.",
    ".kxEEExxxxxxxxk.",
    ".kxxxExxxxxxxxk.",
    ".kxEExxxxxxxxxk.",
    ".kxExxxxxxxxxxk.",
    ".kxxxxxxxwwxxxk.",
    ".kxxxxxxxwxxxxk.",
    ".kxxxxxxxxxxxxk.",
    ".kxxxxxxxxxxxxk.",
    ".kxxxxxxxxxxxxk.",
    ".kEEEEEEEEEEEEk.",
    ".kxxxxxxxxxxxxk.",
    ".kkkkkkkkkkkkkk.",
    "................",
  ],
  paint: [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwrrwwyywwbbwk.",
    ".kwwwwwwwwwwwwk.",
    ".kwEEwwppwwccwk.",
    ".kwwwwwwwwwwwwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwkwwwwwwwwkwk.",
    ".kwkwwwwwwwwkwk.",
    ".kwkwwwwwwwwkwk.",
    ".kwkwwwwwwwwkwk.",
    ".kwkkkkkkkkkkwk.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
    "................",
  ],
  games: [
    "................",
    ".....kkkkkk.....",
    "....krrrrrrk....",
    "....krwwwwrk....",
    "....krwkkwrk....",
    "....krwwwwrk....",
    "....krrrrrrk....",
    ".....kkkkkk.....",
    ".......kk.......",
    ".......kk.......",
    "......kkkk......",
    "....kkggggkk....",
    "...kggggggggk...",
    "...kgkggggkgk...",
    "...kkkkkkkkkk...",
    "................",
  ],
  minesweeper: [
    "................",
    ".......kk.......",
    "..k....kk....k..",
    "...kk.kkkk.kk...",
    "....kkkkkkkk....",
    "...kkkwwkkkkk...",
    "...kkwwwkkkkk...",
    "..kkkwwkkkkkkk..",
    "..kkkkkkkkkkkk..",
    "...kkkkkkkkkk...",
    "...kkkkkkkkkk...",
    "....kkkkkkkk....",
    "...kk.kkkk.kk...",
    "..k....kk....k..",
    ".......kk.......",
    "................",
  ],
  snake: [
    "................",
    "................",
    "....kkkkkk......",
    "...kEEEEEEk.....",
    "..kEEkwwkEEk....",
    "..kEEkwwkEEk....",
    "..kEEEEEEEEk....",
    "..kEEEEEEEEkkk..",
    "..kkEEEEEEEEEEk.",
    "....kkkkkkkEEk..",
    "..........kEEk..",
    "..........kEEk..",
    ".....kk...kEEk..",
    "....krrk..kEEk..",
    "....krrkkkkkk...",
    ".....kk.........",
  ],
  help: [
    "................",
    "..kkkkkkkkkkkk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbwwbbbbk..",
    "..kbbbwbbwbbbk..",
    "..kbbbbbbwbbbk..",
    "..kbbbbbbwbbbk..",
    "..kbbbbbbwbbbk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbwbbbk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "..kwwwwwwwwwwk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
  folder: [
    "................",
    "................",
    "..kkkk..........",
    ".kNNNNkkkkkkkkk.",
    ".kNnnnnnnnnnnnk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".kNnnnnnnnnnnnk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  search: [
    "................",
    ".....kkkkk......",
    "....kCCCCCk.....",
    "...kCwwwCCCk....",
    "...kCwkkwCCk....",
    "...kCwkkwCCk....",
    "...kCwwwCCCk....",
    "....kCCCCCk.....",
    ".....kkkkkk.....",
    "........kkkk....",
    ".........kkkk...",
    "..........kkkk..",
    "...........kkk..",
    "............kk..",
    "............k...",
    "................",
  ],
  "recycle-bin": [
    "................",
    ".....kkkkkk.....",
    "....kggggggk....",
    "...kkkkkkkkkk...",
    "...kwlwlwlwlk...",
    "...klwlwlwlwk...",
    "...kwlwlwlwlk...",
    "...klwlwlwlwk...",
    "...kwlwlwlwlk...",
    "...klwlwlwlwk...",
    "....kwlwlwlk....",
    "....kwlwlwlk....",
    ".....kkkkkk.....",
    "................",
    "................",
    "................",
  ],
  shutdown: [
    "................",
    "......kkkk......",
    "....kkrrrrkk....",
    "...krrrrrrrrk...",
    "..krrrrrrrrrrk..",
    "..krrrrkkrrrrk..",
    ".krrrrkwwkrrrrk.",
    ".krrrkwwwwkrrrk.",
    ".krrrkwwwwkrrrk.",
    ".krrrkwwwwkrrrk.",
    ".krrrrkwwkrrrrk.",
    ".krrrrrkkrrrrrk.",
    "..krrrrrrrrrrk..",
    "...krrrrrrrrk...",
    "....kkkkkkkk....",
    "................",
  ],
  secret: [
    "................",
    ".......kk.......",
    ".......kk.......",
    "......kyyk......",
    "......kyyk......",
    ".kkkkkkyykkkkkk.",
    ".kyyyyyyyyyyyyk.",
    "..kyyyyyyyyyyk..",
    "...kyyyyyyyyk...",
    "....kyyyyyyk....",
    "...kyyyyyyyyk...",
    "...kyyykkyyyk...",
    "..kyyyk..kyyyk..",
    "..kyyk....kyyk..",
    "..kkk......kkk..",
    "................",
  ],
};

for (const [name, rows] of Object.entries(matrices)) {
  if (rows.length !== 16) {
    throw new Error(`Icon "${name}" has ${rows.length} rows; expected 16.`);
  }
  rows.forEach((row, index) => {
    if (row.length !== 16) {
      throw new Error(`Icon "${name}" row ${index} has length ${row.length}; expected 16.`);
    }
  });
  const raster = new Raster(16, 16);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const char = row[x];
      if (char === ".") continue;
      const color = PALETTE[char];
      if (!color) throw new Error(`Unknown palette character "${char}" in ${name}`);
      raster.set(x, y, color);
    }
  });
  writeFileSync(path.join(iconsDir, `${name}.svg`), raster.toSvg());
}

/* -------------------------------------------------------------------------- */
/*  Clippy — original pixel-art paperclip assistant                           */
/* -------------------------------------------------------------------------- */

function clippy() {
  const r = new Raster(32, 32);
  const dark = "#0b2f57";
  const body = "#3f9bff";
  const light = "#9fe6ff";
  const deep = "#1d6bd0";

  // One continuous piece of wire: outer loop, top bend, inner loop.
  const wire = [
    [7, 10],
    [7, 24],
    [8, 27],
    [10, 29],
    [13, 30],
    [19, 30],
    [23, 29],
    [26, 26],
    [27, 23],
    [27, 7],
    [26, 4],
    [23, 2],
    [19, 2],
    [15, 3],
    [12, 6],
    [12, 19],
    [13, 22],
    [15, 24],
    [18, 24],
    [21, 22],
    [22, 19],
    [22, 9],
    [21, 7],
    [19, 6],
  ];
  r.stroke(wire, dark, 5);
  r.stroke(wire, body, 3);
  // Highlights along the right wire and top bends
  r.stroke(
    [
      [28, 23],
      [28, 8],
      [27, 5],
      [24, 3],
    ],
    light,
    1,
  );
  r.stroke(
    [
      [18, 2],
      [19, 2],
    ],
    light,
    1,
  );
  r.stroke(
    [
      [23, 20],
      [23, 10],
    ],
    deep,
    1,
  );
  r.stroke(
    [
      [8, 24],
      [10, 27],
      [13, 28],
    ],
    deep,
    1,
  );
  // Bottom shadow
  r.hline(14, 19, 29, deep);

  // Eyes, sitting in the open space between the inner and outer wire.
  const eye = (x) => {
    r.rect(x - 1, 8, 6, 8, dark);
    r.rect(x, 9, 4, 6, "#ffffff");
    r.rect(x + 1, 10, 2, 3, "#10233f");
    r.set(x + 1, 10, "#ffffff");
    r.set(x + 2, 12, "#4aa3ff");
  };
  eye(14);
  eye(21);

  // Eyebrows and a tiny smile make it feel friendly, not robotic.
  r.rect(13, 6, 6, 1, dark);
  r.rect(21, 6, 5, 1, dark);
  r.rect(16, 18, 6, 1, dark);
  r.set(15, 17, dark);
  r.set(22, 17, dark);

  // shine dot
  r.set(24, 8, "#ffffff");
  return r;
}

writeFileSync(path.join(iconsDir, "clippy.svg"), clippy().toSvg());

/* -------------------------------------------------------------------------- */
/*  Developer workstation portrait (used by About Me)                        */
/* -------------------------------------------------------------------------- */

function developerDesk() {
  const r = new Raster(72, 54);
  gradient(r, 0, 0, 72, 42, ["#10254a", "#1c4473", "#2f7c86"], 14);

  // Window with a night skyline
  r.rect(5, 6, 20, 17, "#0b1528");
  r.rect(6, 7, 18, 15, "#163461");
  r.circle(19, 11, 2, "#f4edc6");
  r.rect(9, 15, 3, 7, "#0a1224");
  r.rect(13, 13, 4, 9, "#0a1224");
  r.rect(18, 16, 4, 6, "#0a1224");
  r.set(14, 15, "#ffd166");
  r.set(19, 18, "#58d6e8");
  r.rect(15, 7, 1, 15, "#0b1528");
  r.rect(6, 14, 18, 1, "#0b1528");
  r.rect(4, 23, 22, 2, "#c0c0c0");
  r.rect(4, 23, 22, 1, "#ffffff");

  // Shelf with pixel books
  r.rect(52, 12, 16, 1, "#0b1528");
  for (const [x, color, w] of [
    [53, "#e53935", 2],
    [55, "#ffd75e", 2],
    [57, "#69d86f", 3],
    [60, "#7fe7e0", 2],
    [62, "#ff8fb3", 2],
    [64, "#ffb000", 3],
  ]) {
    r.rect(x, 7, w, 5, color);
  }

  // Sticky note on the wall
  r.rect(46, 20, 8, 8, "#ffd75e");
  r.rect(47, 20, 6, 1, "#fff1b8");
  r.hline(47, 52, 23, "#b48a36");
  r.hline(47, 51, 25, "#b48a36");

  // Desk
  r.rect(0, 41, 72, 13, "#5b3418");
  r.rect(0, 41, 72, 2, "#a56a2a");
  r.rect(0, 43, 72, 1, "#3d2210");
  for (let x = 6; x < 72; x += 13) {
    r.rect(x, 46, 1, 8, "#3d2210");
  }

  // CRT monitor
  r.rect(21, 12, 38, 27, "#141414");
  r.rect(22, 13, 36, 25, "#c6c6c6");
  r.rect(22, 13, 36, 2, "#ffffff");
  r.rect(22, 36, 36, 2, "#808080");
  r.rect(25, 16, 29, 17, "#0d1b2a");
  r.rect(25, 16, 29, 2, "#404040");
  // Screen content: code editor
  r.rect(27, 19, 25, 12, "#0f2638");
  for (let i = 0; i < 7; i += 1) {
    const y = 20 + i * 1.6;
    const colors = ["#69d86f", "#7fe7e0", "#ffd75e", "#ff8fb3", "#69d86f"];
    const color = colors[i % colors.length];
    const lineY = Math.round(y);
    r.rect(29, lineY, 1 + ((i * 3) % 3), 1, "#4f6d87");
    r.rect(33, lineY, 4 + ((i * 5) % 9), 1, color);
    if (i % 2 === 0) r.rect(33 + 5 + ((i * 5) % 9), lineY, 3, 1, "#7fe7e0");
  }
  r.rect(47, 30, 2, 2, "#69d86f");
  // Power LED and monitor buttons
  r.rect(52, 35, 2, 1, "#69d86f");
  r.rect(28, 35, 3, 1, "#808080");
  r.rect(33, 35, 3, 1, "#808080");
  // Stand
  r.rect(35, 38, 10, 3, "#808080");
  r.rect(31, 40, 18, 2, "#a8a8a8");
  r.rect(31, 40, 18, 1, "#ffffff");

  // Keyboard
  r.rect(17, 43, 34, 4, "#c6c6c6");
  r.rect(17, 43, 34, 1, "#ffffff");
  r.rect(17, 46, 34, 1, "#808080");
  for (let row = 0; row < 2; row += 1) {
    for (let x = 19; x < 49; x += 3) {
      r.rect(x, 44 + row, 2, 1, "#5c5c5c");
    }
  }
  // Mouse
  r.rect(55, 43, 6, 4, "#c6c6c6");
  r.rect(55, 43, 6, 1, "#ffffff");
  r.rect(57, 43, 1, 2, "#5c5c5c");

  // Coffee mug
  r.rect(58, 35, 6, 6, "#ffffff");
  r.rect(64, 36, 2, 3, "#ffffff");
  r.rect(59, 35, 4, 1, "#5b3418");
  r.rect(58, 40, 6, 1, "#808080");

  // Plant
  r.rect(5, 35, 8, 6, "#b04a8c");
  r.rect(4, 35, 10, 2, "#d06aa8");
  r.rect(8, 29, 2, 7, "#1f8a3b");
  r.circle(6, 31, 2, "#2fb35a");
  r.circle(12, 30, 2, "#2fb35a");
  r.circle(8, 27, 2, "#69d86f");
  r.circle(12, 26, 1, "#69d86f");

  // Small pixel cat sitting by the monitor
  r.rect(61, 28, 6, 7, "#ffb000");
  r.rect(62, 25, 5, 4, "#ffb000");
  r.rect(62, 24, 1, 2, "#ffb000");
  r.rect(66, 24, 1, 2, "#ffb000");
  r.set(63, 27, "#141414");
  r.set(65, 27, "#141414");
  r.rect(68, 31, 2, 1, "#ffb000");
  r.rect(62, 35, 2, 2, "#d98c00");
  r.rect(65, 35, 2, 2, "#d98c00");
  return r;
}

writeFileSync(path.join(imagesDir, "developer-desk.svg"), developerDesk().toSvg());

/* -------------------------------------------------------------------------- */
/*  Logo & social share card                                                  */
/* -------------------------------------------------------------------------- */

const logo = new Raster(32, 32);
logo.rect(0, 0, 32, 32, "#c0c0c0");
logo.rect(0, 0, 32, 2, "#ffffff");
logo.rect(0, 0, 2, 32, "#ffffff");
logo.rect(0, 30, 32, 2, "#404040");
logo.rect(30, 0, 2, 32, "#404040");
const flag = [
  ["#ff5b4d", 6, 6],
  ["#4cd964", 16, 6],
  ["#3fa9ff", 6, 16],
  ["#ffd23f", 16, 16],
];
for (const [color, x, y] of flag) {
  logo.rect(x - 1, y - 1, 11, 11, "#141414");
  logo.rect(x, y, 9, 9, color);
  logo.rect(x, y, 9, 1, "#ffffff");
  logo.rect(x, y, 1, 9, "#ffffff");
}
writeFileSync(path.join(root, "src", "app", "icon.svg"), logo.toSvg());

// Social share card (1200x630 rendered as vector for crisp scaling).
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <rect width="1200" height="630" fill="#008080"/>
  <rect x="0" y="0" width="1200" height="48" fill="#c0c0c0"/>
  <rect x="0" y="0" width="1200" height="4" fill="#ffffff"/>
  <rect x="0" y="44" width="1200" height="4" fill="#404040"/>
  <rect x="0" y="48" width="1200" height="30" fill="#000080"/>
  <text x="26" y="70" fill="#ffffff" font-family="Verdana, Tahoma, sans-serif" font-size="18" font-weight="700">MOHSEN OS 98 — Personal Portfolio Operating System</text>
  <rect x="1140" y="54" width="22" height="18" fill="#c0c0c0"/>
  <rect x="1168" y="54" width="22" height="18" fill="#c0c0c0"/>
  <rect x="58" y="118" width="470" height="400" fill="#c0c0c0"/>
  <rect x="58" y="118" width="470" height="4" fill="#ffffff"/>
  <rect x="58" y="118" width="4" height="400" fill="#ffffff"/>
  <rect x="524" y="118" width="4" height="400" fill="#404040"/>
  <rect x="58" y="514" width="470" height="4" fill="#404040"/>
  <rect x="62" y="122" width="462" height="30" fill="#000080"/>
  <text x="120" y="143" fill="#ffffff" font-family="Verdana, Tahoma, sans-serif" font-size="15" font-weight="700">My Computer — Mohsen Aslani</text>
  <rect x="86" y="168" width="414" height="238" fill="#0d1b2a"/>
  <rect x="86" y="168" width="414" height="4" fill="#404040"/>
  <rect x="86" y="168" width="4" height="238" fill="#404040"/>
  <text x="112" y="222" fill="#69d86f" font-family="Consolas, monospace" font-size="24">&gt; whoami</text>
  <text x="112" y="262" fill="#ffffff" font-family="Consolas, monospace" font-size="24">Mohsen Aslani</text>
  <text x="112" y="298" fill="#7fe7e0" font-family="Consolas, monospace" font-size="20">Front-End Developer</text>
  <text x="112" y="338" fill="#ffd75e" font-family="Consolas, monospace" font-size="20">Next.js · React · TypeScript</text>
  <text x="112" y="372" fill="#c0c0c0" font-family="Consolas, monospace" font-size="14">Type projects · Open Paint · Play Minesweeper</text>
  <rect x="552" y="112" width="598" height="408" fill="#c0c0c0"/>
  <rect x="552" y="112" width="598" height="4" fill="#ffffff"/>
  <rect x="552" y="112" width="4" height="408" fill="#ffffff"/>
  <rect x="1146" y="112" width="4" height="408" fill="#404040"/>
  <rect x="552" y="516" width="598" height="4" fill="#404040"/>
  <text x="590" y="286" fill="#000080" font-family="Verdana, Tahoma, sans-serif" font-size="62" font-weight="900">MOHSEN</text>
  <text x="590" y="366" fill="#000080" font-family="Verdana, Tahoma, sans-serif" font-size="78" font-weight="900">OS 98</text>
  <text x="594" y="424" fill="#141414" font-family="Verdana, Tahoma, sans-serif" font-size="23">A developer portfolio you can actually use.</text>
  <rect x="590" y="456" width="244" height="38" fill="#c0c0c0"/>
  <rect x="590" y="456" width="244" height="3" fill="#ffffff"/>
  <rect x="590" y="456" width="3" height="38" fill="#ffffff"/>
  <rect x="831" y="456" width="3" height="38" fill="#404040"/>
  <rect x="590" y="491" width="244" height="3" fill="#404040"/>
  <text x="606" y="481" fill="#141414" font-family="Verdana, Tahoma, sans-serif" font-size="16" font-weight="700">Double-click to explore</text>
  <rect x="0" y="582" width="1200" height="48" fill="#c0c0c0"/>
  <rect x="0" y="582" width="1200" height="3" fill="#ffffff"/>
  <rect x="8" y="588" width="108" height="36" fill="#c0c0c0"/>
  <rect x="8" y="588" width="108" height="3" fill="#ffffff"/>
  <rect x="8" y="588" width="3" height="36" fill="#ffffff"/>
  <rect x="113" y="588" width="3" height="36" fill="#404040"/>
  <rect x="8" y="621" width="108" height="3" fill="#404040"/>
  <text x="44" y="612" fill="#141414" font-family="Verdana, sans-serif" font-size="17" font-weight="700">Start</text>
  <rect x="1058" y="588" width="128" height="36" fill="#c0c0c0"/>
  <rect x="1058" y="588" width="128" height="3" fill="#404040"/>
  <rect x="1058" y="588" width="3" height="36" fill="#404040"/>
  <text x="1080" y="612" fill="#141414" font-family="Verdana, sans-serif" font-size="17" font-weight="700">12:00 PM</text>
</svg>
`;
writeFileSync(path.join(imagesDir, "og-cover.svg"), ogSvg);

console.log(`Generated ${Object.keys(wallpapers).length} wallpapers, ${Object.keys(matrices).length + 1} icons and OG artwork.`);
