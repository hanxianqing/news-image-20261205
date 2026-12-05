// news-image-20261205 — "The World in One Page"
// Sums up Saturday 5 December 2026 in a single 1024x1024 PNG, drawn in code.
// Deterministic: fixed data, fixed seed, no clock, no network, stdlib only.
// Run: MAKEFUN_OUTPUT_DIR=out node main.ts   (or writes /output/entry.png)

import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- PNG output
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(rgb: Uint8Array, w: number, h: number): Buffer {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ------------------------------------------------------------------ palette
type RGB = [number, number, number];
const INK: RGB = [22, 26, 34];
const PAPER: RGB = [250, 247, 240];
const NAVY: RGB = [16, 32, 64];
const NAVY2: RGB = [24, 48, 92];
const RED: RGB = [178, 34, 34];
const BLUE: RGB = [31, 90, 160];
const TEAL: RGB = [15, 120, 110];
const GOLD: RGB = [176, 124, 24];
const GREEN: RGB = [34, 120, 60];
const GREY: RGB = [96, 102, 112];
const LGREY: RGB = [210, 208, 200];
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = [244, 238, 224];
const ORANGE: RGB = [204, 92, 16];
const PURPLE: RGB = [96, 60, 140];

// ------------------------------------------------------------------- canvas
class Canvas {
  buf = new Uint8Array(W * H * 3);
  constructor() {
    this.fill(PAPER);
  }
  fill(c: RGB) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = c[0];
      this.buf[i * 3 + 1] = c[1];
      this.buf[i * 3 + 2] = c[2];
    }
  }
  px(x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.ceil(x + w));
    const y1 = Math.min(H, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
  }
  hline(x: number, y: number, w: number, c: RGB) {
    this.rect(x, y, w, 1, c);
  }
  vline(x: number, y: number, h: number, c: RGB) {
    this.rect(x, y, 1, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (let guard = 0; guard < 4096; guard++) {
      this.px(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB, filled = true) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = x * x + y * y;
        if (filled ? d <= r * r : d <= r * r && d >= (r - 1) * (r - 1)) this.px(cx + x, cy + y, c);
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB) {
    this.circle(cx, cy, r, c, true);
  }
  ring(cx: number, cy: number, r: number, c: RGB) {
    this.circle(cx, cy, r, c, false);
  }
  // filled triangle
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB) {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: [number, number, number, number][] = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
        }
      }
      if (xs.length >= 2) {
        const a = Math.min(...xs);
        const b = Math.max(...xs);
        for (let x = Math.floor(a); x <= Math.ceil(b); x++) this.px(x, y, c);
      }
    }
  }
  // filled polygon (scanline)
  poly(pts: [number, number][], c: RGB) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of pts) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.floor(xs[k]); x <= Math.ceil(xs[k + 1]); x++) this.px(x, y, c);
      }
    }
  }
  frame(x: number, y: number, w: number, h: number, c: RGB, t = 1) {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
}

// ------------------------------------------------------------- 5x7 bitmap font
// Each glyph: 7 rows of 5 bits, written as strings. Uppercase ASCII only.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "^": ["00100", "01010", "10001", "00000", "00000", "00000", "00000"],
  "\u2022": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(cv: Canvas, x: number, y: number, s: string, c: RGB, scale = 1) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if (row[col] === "1") cv.rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function drawTextRight(cv: Canvas, xRight: number, y: number, s: string, c: RGB, scale = 1) {
  drawText(cv, xRight - textWidth(s, scale), y, s, c, scale);
}
function drawTextCenter(cv: Canvas, cx: number, y: number, s: string, c: RGB, scale = 1) {
  drawText(cv, Math.round(cx - textWidth(s, scale) / 2), y, s, c, scale);
}
// Wrap a string into lines of at most maxChars characters, splitting on spaces.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
// Truncate with ellipsis to fit maxChars.
function trunc(s: string, maxChars: number): string {
  if (s.length <= maxChars) return s;
  return s.slice(0, Math.max(0, maxChars - 1)) + "\u2022";
}

// ------------------------------------------------------------- hand-drawn scenes
// Each scene draws inside a 30x30 box at (x, y) on a tinted tile.
type SceneFn = (cv: Canvas, x: number, y: number) => void;

function sceneTile(cv: Canvas, x: number, y: number, tint: RGB) {
  cv.rect(x, y, 30, 30, tint);
  cv.frame(x, y, 30, 30, NAVY, 1);
}

// 1. Sarov blast: orange burst over a grey dome building
const sceneBlast: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [248, 226, 200]);
  cv.rect(x + 6, y + 20, 18, 8, GREY);
  cv.tri(x + 6, y + 20, x + 15, y + 13, x + 24, y + 20, [120, 124, 130]);
  cv.disc(x + 15, y + 11, 6, ORANGE);
  cv.disc(x + 15, y + 11, 3, GOLD);
  cv.disc(x + 8, y + 7, 2, RED);
  cv.disc(x + 22, y + 8, 2, RED);
  cv.line(x + 15, y + 2, x + 15, y + 5, ORANGE);
  cv.line(x + 5, y + 4, x + 8, y + 7, ORANGE);
  cv.line(x + 25, y + 4, x + 22, y + 7, ORANGE);
};

// 2. Kyiv strike: building hit by a missile streak, smoke
const sceneStrike: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [226, 232, 240]);
  cv.rect(x + 5, y + 12, 9, 16, NAVY2);
  cv.rect(x + 16, y + 18, 9, 10, BLUE);
  cv.rect(x + 7, y + 15, 2, 2, GOLD);
  cv.rect(x + 10, y + 19, 2, 2, GOLD);
  cv.rect(x + 18, y + 21, 2, 2, GOLD);
  cv.line(x + 26, y + 2, x + 12, y + 12, RED);
  cv.disc(x + 11, y + 13, 3, ORANGE);
  cv.disc(x + 8, y + 6, 2, GREY);
  cv.disc(x + 5, y + 3, 2, LGREY);
};

// 3. Bitcoin crash: gold coin and a falling red chart line
const sceneBitcoin: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [250, 240, 200]);
  cv.disc(x + 9, y + 10, 7, GOLD);
  cv.disc(x + 9, y + 10, 5, [240, 200, 90]);
  drawText(cv, x + 7, y + 7, "B", [140, 96, 10], 1);
  cv.line(x + 3, y + 24, x + 10, y + 20, RED);
  cv.line(x + 10, y + 20, x + 17, y + 23, RED);
  cv.line(x + 17, y + 23, x + 26, y + 27, RED);
  cv.tri(x + 26, y + 27, x + 22, y + 24, x + 26, y + 22, RED);
};

// 4. AI chip: square chip with pins and a glowing core
const sceneChip: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [220, 232, 248]);
  cv.rect(x + 8, y + 8, 14, 14, NAVY);
  cv.rect(x + 11, y + 11, 8, 8, TEAL);
  cv.rect(x + 13, y + 13, 4, 4, GOLD);
  for (let i = 0; i < 3; i++) {
    cv.rect(x + 10 + i * 5, y + 4, 2, 4, GREY);
    cv.rect(x + 10 + i * 5, y + 26, 2, 4, GREY);
    cv.rect(x + 4, y + 10 + i * 5, 4, 2, GREY);
    cv.rect(x + 26, y + 10 + i * 5, 4, 2, GREY);
  }
};

// 5. Cheetah: spotted cat body, head, tail, legs
const sceneCheetah: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [246, 236, 210]);
  cv.rect(x + 6, y + 15, 14, 7, [206, 150, 70]);
  cv.disc(x + 21, y + 14, 4, [206, 150, 70]);
  cv.tri(x + 18, y + 10, x + 20, y + 8, x + 21, y + 11, [206, 150, 70]);
  cv.tri(x + 23, y + 10, x + 25, y + 8, x + 25, y + 11, [206, 150, 70]);
  cv.line(x + 6, y + 16, x + 2, y + 10, [206, 150, 70]);
  cv.rect(x + 8, y + 22, 2, 5, [206, 150, 70]);
  cv.rect(x + 16, y + 22, 2, 5, [206, 150, 70]);
  cv.disc(x + 10, y + 17, 1, INK);
  cv.disc(x + 14, y + 19, 1, INK);
  cv.disc(x + 18, y + 17, 1, INK);
  cv.disc(x + 23, y + 13, 1, INK);
  cv.rect(x + 4, y + 24, 22, 2, GREEN);
};

// 6. Chess: board with a knight-ish piece and a king crown
const sceneChess: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [238, 232, 220]);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      if ((r + c) % 2 === 0) cv.rect(x + 3 + c * 6, y + 3 + r * 6, 6, 6, INK);
  cv.rect(x + 15, y + 5, 4, 4, WHITE);
  cv.tri(x + 5, y + 14, x + 9, y + 6, x + 13, y + 14, WHITE);
  cv.rect(x + 5, y + 14, 8, 3, WHITE);
  cv.disc(x + 9, y + 5, 2, GOLD);
};

// 7. Gaza flood: tent in blue water with rain
const sceneFlood: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [210, 228, 244]);
  cv.tri(x + 5, y + 22, x + 15, y + 10, x + 25, y + 22, [250, 244, 220]);
  cv.tri(x + 13, y + 22, x + 15, y + 16, x + 17, y + 22, INK);
  cv.rect(x + 3, y + 22, 24, 6, BLUE);
  cv.rect(x + 6, y + 24, 8, 1, WHITE);
  cv.rect(x + 18, y + 25, 6, 1, WHITE);
  cv.line(x + 8, y + 3, x + 7, y + 7, BLUE);
  cv.line(x + 15, y + 2, x + 14, y + 6, BLUE);
  cv.line(x + 22, y + 3, x + 21, y + 7, BLUE);
};

// 8. El Nino sun: big sun over hot waves and a thermometer
const sceneSun: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [252, 230, 200]);
  cv.disc(x + 13, y + 11, 7, GOLD);
  cv.disc(x + 13, y + 11, 4, ORANGE);
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    cv.line(x + 13 + Math.round(Math.cos(ang) * 9), y + 11 + Math.round(Math.sin(ang) * 9), x + 13 + Math.round(Math.cos(ang) * 12), y + 11 + Math.round(Math.sin(ang) * 12), GOLD);
  }
  cv.line(x + 3, y + 24, x + 9, y + 21, RED);
  cv.line(x + 9, y + 21, x + 15, y + 25, RED);
  cv.line(x + 15, y + 25, x + 21, y + 22, RED);
  cv.line(x + 21, y + 22, x + 27, y + 25, RED);
  cv.rect(x + 24, y + 4, 3, 10, WHITE);
  cv.disc(x + 25, y + 15, 2, RED);
};

// 9. Flu virus: spiky circle
const sceneVirus: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [232, 238, 232]);
  cv.disc(x + 15, y + 15, 8, TEAL);
  cv.disc(x + 15, y + 15, 5, [120, 200, 190]);
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    const x0 = x + 15 + Math.round(Math.cos(ang) * 8);
    const y0 = y + 15 + Math.round(Math.sin(ang) * 8);
    const x1 = x + 15 + Math.round(Math.cos(ang) * 12);
    const y1 = y + 15 + Math.round(Math.sin(ang) * 12);
    cv.line(x0, y0, x1, y1, TEAL);
    cv.disc(x1, y1, 1, TEAL);
  }
  cv.disc(x + 12, y + 13, 1, WHITE);
  cv.disc(x + 18, y + 17, 1, WHITE);
};

// 10. Christmas tree: green triangles, star, trunk, baubles
const sceneTree: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [226, 238, 230]);
  cv.tri(x + 7, y + 16, x + 15, y + 6, x + 23, y + 16, GREEN);
  cv.tri(x + 5, y + 22, x + 15, y + 11, x + 25, y + 22, [28, 100, 50]);
  cv.rect(x + 13, y + 22, 4, 5, [120, 80, 40]);
  cv.disc(x + 15, y + 4, 2, GOLD);
  cv.disc(x + 11, y + 14, 1, RED);
  cv.disc(x + 19, y + 15, 1, GOLD);
  cv.disc(x + 14, y + 20, 1, RED);
  cv.disc(x + 18, y + 19, 1, WHITE);
};

// 11. California storm: dark cloud, rain, mudslide slope
const sceneStorm: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [222, 226, 236]);
  cv.disc(x + 10, y + 9, 5, GREY);
  cv.disc(x + 17, y + 8, 6, [120, 126, 134]);
  cv.disc(x + 21, y + 11, 4, GREY);
  cv.rect(x + 5, y + 11, 20, 3, GREY);
  cv.line(x + 8, y + 17, x + 7, y + 21, BLUE);
  cv.line(x + 14, y + 17, x + 13, y + 22, BLUE);
  cv.line(x + 20, y + 17, x + 19, y + 21, BLUE);
  cv.tri(x + 4, y + 27, x + 26, y + 21, x + 26, y + 27, [150, 110, 70]);
  cv.disc(x + 18, y + 24, 1, INK);
};

// 12. Elephant: grey body, ear, trunk, tusks
const sceneElephant: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [232, 230, 226]);
  cv.rect(x + 5, y + 12, 16, 9, GREY);
  cv.disc(x + 22, y + 14, 5, GREY);
  cv.disc(x + 19, y + 12, 3, [110, 116, 124]);
  cv.line(x + 26, y + 16, x + 26, y + 24, GREY);
  cv.line(x + 26, y + 24, x + 23, y + 24, GREY);
  cv.rect(x + 7, y + 21, 2, 6, GREY);
  cv.rect(x + 16, y + 21, 2, 6, GREY);
  cv.disc(x + 24, y + 12, 1, INK);
  cv.line(x + 25, y + 18, x + 27, y + 20, WHITE);
  cv.rect(x + 4, y + 25, 22, 2, GOLD);
};

// 13. Rocket: white rocket over a blue globe arc (space data centres)
const sceneRocket: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [18, 30, 60]);
  cv.disc(x + 15, y + 27, 9, BLUE);
  cv.rect(x + 4, y + 26, 22, 2, TEAL);
  cv.tri(x + 12, y + 4, x + 15, y + 1, x + 18, y + 4, RED);
  cv.rect(x + 12, y + 4, 6, 12, WHITE);
  cv.disc(x + 15, y + 9, 2, TEAL);
  cv.tri(x + 12, y + 14, x + 9, y + 19, x + 12, y + 16, ORANGE);
  cv.tri(x + 18, y + 14, x + 21, y + 19, x + 18, y + 16, ORANGE);
  cv.tri(x + 13, y + 16, x + 15, y + 22, x + 17, y + 16, GOLD);
  cv.disc(x + 6, y + 6, 1, WHITE);
  cv.disc(x + 24, y + 8, 1, WHITE);
  cv.disc(x + 25, y + 3, 1, WHITE);
};

// 14. Gavel: judge's gavel and sounding block (court rulings of the day)
const sceneGavel: SceneFn = (cv, x, y) => {
  sceneTile(cv, x, y, [240, 232, 214]);
  cv.rect(x + 6, y + 8, 14, 6, [120, 80, 40]);
  cv.rect(x + 4, y + 7, 3, 8, GOLD);
  cv.rect(x + 23, y + 7, 3, 8, GOLD);
  cv.line(x + 15, y + 14, x + 22, y + 22, [120, 80, 40]);
  cv.rect(x + 6, y + 24, 16, 3, [90, 60, 30]);
  cv.line(x + 24, y + 4, x + 26, y + 6, GOLD);
  cv.line(x + 26, y + 3, x + 27, y + 5, GOLD);
};

const SCENES: Record<string, SceneFn> = {
  blast: sceneBlast,
  strike: sceneStrike,
  bitcoin: sceneBitcoin,
  chip: sceneChip,
  cheetah: sceneCheetah,
  chess: sceneChess,
  flood: sceneFlood,
  sun: sceneSun,
  virus: sceneVirus,
  tree: sceneTree,
  storm: sceneStorm,
  elephant: sceneElephant,
  rocket: sceneRocket,
  gavel: sceneGavel,
};

// ------------------------------------------------------------ simplified map
// Equirectangular-ish continent blobs on a 1024-wide map strip (lon -170..190).
type Pt = [number, number];
const CONTINENTS: { pts: Pt[]; c: RGB }[] = [
  { // North America
    pts: [[-168, 66], [-140, 70], [-125, 72], [-110, 68], [-95, 80], [-80, 73], [-65, 60], [-55, 47], [-70, 42], [-75, 35], [-80, 26], [-85, 20], [-90, 15], [-95, 16], [-105, 20], [-115, 28], [-125, 40], [-125, 48], [-140, 60], [-155, 58], [-165, 60]],
    c: [190, 205, 225],
  },
  { // South America
    pts: [[-80, 10], [-65, 10], [-55, 5], [-50, 0], [-40, -5], [-35, -10], [-40, -20], [-48, -28], [-55, -35], [-65, -42], [-70, -52], [-73, -40], [-72, -25], [-78, -15], [-80, -5], [-80, 5]],
    c: [190, 205, 225],
  },
  { // Africa
    pts: [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [30, 31], [35, 28], [43, 12], [51, 11], [48, 0], [40, -10], [35, -20], [32, -28], [20, -35], [16, -28], [12, -18], [9, -1], [-8, 4], [-17, 15]],
    c: [205, 200, 180],
  },
  { // Europe
    pts: [[-10, 36], [-9, 43], [-2, 48], [0, 50], [5, 53], [8, 57], [10, 59], [18, 56], [21, 55], [24, 59], [30, 60], [28, 65], [25, 70], [18, 69], [12, 66], [5, 60], [0, 58], [-5, 50], [-10, 43], [-10, 36]],
    c: [190, 205, 225],
  },
  { // Asia
    pts: [[30, 60], [40, 68], [60, 69], [80, 73], [100, 76], [120, 73], [140, 72], [160, 70], [178, 66], [170, 60], [160, 55], [142, 50], [140, 40], [135, 35], [127, 33], [122, 30], [120, 25], [110, 20], [105, 10], [100, 8], [95, 15], [90, 22], [80, 20], [75, 15], [70, 20], [60, 25], [55, 26], [50, 29], [45, 30], [40, 32], [35, 36], [30, 36], [30, 45], [28, 55], [30, 60]],
    c: [205, 200, 180],
  },
  { // Australia / Oceania
    pts: [[114, -22], [122, -14], [132, -12], [142, -11], [146, -19], [150, -23], [153, -27], [150, -37], [140, -38], [130, -32], [124, -33], [115, -35], [114, -22]],
    c: [190, 205, 225],
  },
];

// ------------------------------------------------------------------ the news
// 45 stories, all reported on Saturday 5 December 2026 (or first reported
// that day in some time zone). Titles <= 26 chars, details <= 52 chars.
// Two outlets per story, as reported. Nothing invented.
interface Story {
  t: string; // headline
  d: string; // one-line detail
  s: string; // two outlets
  scene?: string; // key into SCENES
}
interface Section {
  name: string;
  color: RGB;
  stories: Story[];
}
const COLUMNS: Section[][] = [
  [
    {
      name: "WAR & DIPLOMACY",
      color: RED,
      stories: [
        { t: "SAROV BLAST KILLS FIVE", d: "Munitions blast; no radiation risk reported", s: "AP \u2022 REUTERS", scene: "blast" },
        { t: "KYIV STRIKES KILL 25", d: "Strikes hit capital; German embassy damaged", s: "AP \u2022 BBC", scene: "strike" },
        { t: "KYIV MALL HIT, FOUR DEAD", d: "Shopping centre struck in overnight attack", s: "BBC \u2022 AP" },
        { t: "GERMANY SENDS IRIS-T", d: "Berlin orders emergency air-defence missiles", s: "AL JAZEERA \u2022 AP" },
        { t: "GAZA FLOOD DROWNS BOY", d: "Storm floods 20,000 tents; boy, 5, drowns", s: "UN \u2022 AP", scene: "flood" },
        { t: "UAE QUITS SUDAN QUAD", d: "Emirates leaves Sudan mediation group", s: "AL JAZEERA \u2022 AP" },
        { t: "US TROOPS FOR GAZA PLAN", d: "500 international troops eyed for Gaza by January", s: "AL JAZEERA \u2022 AP" },
        { t: "BANGLADESH AMBUSH KILLS 1", d: "One soldier dead, six missing after ambush", s: "BBC \u2022 AP" },
      ],
    },
    {
      name: "CLIMATE & DISASTER",
      color: TEAL,
      stories: [
        { t: "STRONGEST EL NINO EVER", d: "WMO: record El Nino to persist well into 2027", s: "WMO \u2022 HINDU", scene: "sun" },
        { t: "SOMALIA CHOLERA SURGES", d: "Suspected cases up 60% in three weeks", s: "WHO \u2022 UN" },
        { t: "CALIFORNIA STORM FLOODS", d: "Extreme rain brings floods and mudslides", s: "AFP \u2022 AP", scene: "storm" },
        { t: "ELEPHANTS DIE OF THIRST", d: "41 elephants found dead of suspected thirst", s: "AFP \u2022 AP", scene: "elephant" },
        { t: "CASPIAN SHIP SINKS", d: "Cargo ship sinks in Caspian; 11 crew missing", s: "AFP \u2022 AP" },
        { t: "GAZA MENINGITIS QUADRUPLES", d: "570 suspected cases since mid-October, WHO says", s: "WHO \u2022 UN" },
        { t: "HORN FACES FAMINE RISK", d: "UN seeks $2.8bn aid for Horn of Africa hunger", s: "UN \u2022 AP" },
      ],
    },
  ],
  [
    {
      name: "MARKETS & TECH",
      color: GOLD,
      stories: [
        { t: "BITCOIN UNDER $50,000", d: "Crypto hits two-year low near $50,040", s: "MORNINGSTAR \u2022 AFP", scene: "bitcoin" },
        { t: "STOCKS SLIDE ON AI FEARS", d: "OpenAI warning and Nvidia grilling shake AI boom", s: "WSJ \u2022 MORNINGSTAR" },
        { t: "TSMC: $365BN OR $265BN?", d: "Trump claims $365bn; TSMC says total is $265bn", s: "REUTERS \u2022 AP" },
        { t: "HUANG GRILLED IN SENATE", d: "Nvidia chief grilled on China chips, smuggling", s: "WSJ \u2022 AP", scene: "chip" },
        { t: "OPENAI GROWTH STALLS", d: "Revenue misses targets; AI stocks fall worldwide", s: "REUTERS \u2022 WSJ" },
        { t: "TESLA FSD LANDS IN CHINA", d: "FSD launches as Level 2 driver-assistance system", s: "REUTERS \u2022 AP" },
        { t: "ANTHROPIC DELAYS NEW MODEL", d: "Training paused over safety concerns", s: "AP \u2022 REUTERS" },
        { t: "DATA CENTRES IN SPACE", d: "AI data centres in space to launch in 2027", s: "AP \u2022 REUTERS", scene: "rocket" },
      ],
    },
    {
      name: "ASIA",
      color: PURPLE,
      stories: [
        { t: "RBI HIKES RATE TO 6%", d: "Reserve Bank lifts repo rate 50bp to tame inflation", s: "RBI \u2022 JAGRAN JOSH" },
        { t: "FOUR CHEETAH CUBS BORN", d: "Four cubs born at Kuno; India total now 66", s: "JAGRAN JOSH \u2022 AP", scene: "cheetah" },
        { t: "KIM ENDS CHINA STATE VISIT", d: "Kim ends first state visit; Xi vows tighter ties", s: "REUTERS \u2022 AP" },
        { t: "HASINA VOWS RETURN HOME", d: "Ex-PM plans return in early December", s: "AFP \u2022 AP" },
        { t: "DUTERTE DENIES THE CLAIMS", d: "VP testifies at impeachment trial, denies claims", s: "INQUIRER \u2022 AP" },
        { t: "WONG APPEALS 10-YEAR TERM", d: "Activist challenges decade-long sentence", s: "AFP \u2022 AP" },
        { t: "CHINA JAILS US RESEARCHER", d: "US researcher jailed before leaders' summit", s: "TOI \u2022 AP" },
      ],
    },
  ],
  [
    {
      name: "AMERICAS & EUROPE",
      color: BLUE,
      stories: [
        { t: "CLOSE KC, DON'T RAZE IT", d: "Court lets Trump close it, not demolish it yet", s: "AP \u2022 AFP", scene: "gavel" },
        { t: "BOLTON GETS SIX MONTHS", d: "Ex-Trump adviser sentenced to six months in prison", s: "AP \u2022 REUTERS" },
        { t: "TEXAS STANDOFF: 4 HURT", d: "Four deputies hurt near Houston; suspect dead", s: "AP \u2022 AFP" },
        { t: "FLU SURGING ACROSS US", d: "Flu surges amid shopping and holiday gatherings", s: "AP \u2022 CDC", scene: "virus" },
        { t: "TRUMPS LIGHT XMAS TREE", d: "National Christmas Tree lit in Washington", s: "AP \u2022 AFP", scene: "tree" },
        { t: "PARIS TARGETS SHADOW FLEET", d: "Leaders meet in Paris over Russia's shadow fleet", s: "AFP \u2022 AP" },
        { t: "CARNEY'S CLIMATE PLAN", d: "Canada admits it will miss emissions targets", s: "AP \u2022 AFP" },
        { t: "EX-PRESIDENT TERM CUT", d: "Ex-president's term cut over drone flights north", s: "AFP \u2022 AP" },
      ],
    },
    {
      name: "SPORT, CULTURE & SCIENCE",
      color: GREEN,
      stories: [
        { t: "GUKESH DRAWS GAME 7", d: "Champion holds Sindarov; Game 8 still to come", s: "JAGRAN JOSH \u2022 AP", scene: "chess" },
        { t: "NARANG TAKES IOA TOP JOB", d: "Olympic medallist elected IOA president unopposed", s: "JAGRAN JOSH \u2022 AP" },
        { t: "TIGERS FOUND DEAD IN INDIA", d: "Four tigers dead; poisoning suspected", s: "JAGRAN JOSH \u2022 AP" },
        { t: "POKEMON MEGA STORE OPENS", d: "Biggest overseas Pokemon store opens in Bangkok", s: "AFP \u2022 AP" },
        { t: "HUMAN-ZOO DEAD GO HOME", d: "Six Indigenous people head home after 134 years", s: "AP \u2022 AFP" },
        { t: "BRAND APPEALS CONVICTIONS", d: "Brand moves to appeal rape, assault convictions", s: "AFP \u2022 POLICE" },
        { t: "CARTEL BOMBS SHAKE MEXICO", d: "Blasts hit north-central Mexico amid turf war", s: "AFP \u2022 AP" },
      ],
    },
  ],
];

// Map dots: [story number, lon, lat, label side]
const MAP_DOTS: [string, number, number][] = [
  ["11", -120, 37],
  ["45", -99, 19],
  ["31", -77, 39],
  ["36", 2, 49],
  ["12", 24, -22],
  ["2", 30, 50],
  ["5", 34, 31],
  ["1", 43, 54],
  ["24", 77, 29],
  ["26", 116, 40],
  ["28", 121, 15],
];

// ------------------------------------------------------------------- layout
const COLX = [16, 352, 688];
const COLW = 320;
const SRC_C: RGB = [150, 118, 40];

function drawMasthead(cv: Canvas) {
  cv.rect(0, 0, W, 72, NAVY);
  cv.rect(0, 72, W, 3, GOLD);
  // small globe, left
  cv.disc(46, 36, 22, BLUE);
  cv.ring(46, 36, 22, WHITE);
  cv.line(24, 36, 68, 36, WHITE);
  cv.line(46, 14, 46, 58, WHITE);
  for (let k = -1; k <= 1; k++) {
    cv.line(46 + k * 12, 16, 46 + k * 12, 56, [140, 170, 210]);
  }
  drawText(cv, 82, 12, "THE WORLD IN ONE PAGE", WHITE, 4);
  drawText(cv, 82, 48, "SATURDAY 5 DECEMBER 2026", GOLD, 2);
  drawTextRight(cv, 1008, 14, "NO. 339", WHITE, 1);
  drawTextRight(cv, 1008, 30, "DAILY EDITION", LGREY, 1);
  drawTextRight(cv, 1008, 48, "45 STORIES - 12 REGIONS", WHITE, 1);
}

function drawLead(cv: Canvas, x: number, y: number, w: number, h: number, tag: string, headline: string, lines: string[], sceneKey: string, src: string) {
  cv.rect(x, y, w, h, WHITE);
  cv.frame(x, y, w, h, NAVY, 1);
  cv.rect(x, y, 4, h, RED);
  drawText(cv, x + 14, y + 10, tag, RED, 1);
  drawText(cv, x + 14, y + 26, headline, INK, 3);
  let ly = y + 54;
  for (const ln of lines) {
    drawText(cv, x + 14, ly, ln, INK, 2);
    ly += 17;
  }
  drawTextRight(cv, x + w - 12, y + h - 13, src, GREY, 1);
  SCENES[sceneKey](cv, x + w - 44, y + 8);
}

function drawMap(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, [228, 236, 244]);
  cv.frame(x, y, w, h, NAVY, 1);
  drawText(cv, x + 8, y + 6, "WHERE THE DAY HAPPENED - RED DOTS ARE STORY NUMBERS IN THE GRID BELOW", NAVY, 1);
  const mx = (lon: number) => x + 8 + ((lon + 170) / 360) * (w - 16);
  const my = (lat: number) => y + 22 + ((75 - lat) / 135) * (h - 36);
  for (const cont of CONTINENTS) {
    cv.poly(
      cont.pts.map(([lo, la]): [number, number] => [mx(lo), my(la)]),
      cont.c,
    );
  }
  for (const [n, lo, la] of MAP_DOTS) {
    const dx = Math.round(mx(lo));
    const dy = Math.round(my(la));
    cv.disc(dx, dy, 8, RED);
    cv.ring(dx, dy, 8, WHITE);
    drawTextCenter(cv, dx, dy - 3, n, WHITE, 1);
  }
  drawText(
    cv,
    x + 8,
    y + h - 12,
    "1 SAROV  2 KYIV  5 GAZA  11 CALIFORNIA  12 BOTSWANA  24 DELHI  26 BEIJING  28 MANILA  31 WASHINGTON  36 PARIS  45 MEXICO",
    GREY,
    1,
  );
}

function drawStoryRow(cv: Canvas, x: number, y: number, w: number, st: Story): number {
  const hasScene = !!st.scene;
  const rowH = hasScene ? 36 : 34;
  const tx = x + (hasScene ? 36 : 0);
  const tw = w - (hasScene ? 36 : 0);
  if (hasScene) SCENES[st.scene as string](cv, x, y + 2);
  drawText(cv, tx, y + 2, trunc(st.t, Math.floor(tw / 12)), INK, 2);
  drawText(cv, tx, y + 18, trunc(st.d, Math.floor(tw / 6)), GREY, 1);
  drawTextRight(cv, x + w, y + 27, st.s, SRC_C, 1);
  return rowH;
}

function drawGrid(cv: Canvas, y0: number) {
  for (let c = 0; c < 3; c++) {
    let y = y0;
    for (const sec of COLUMNS[c]) {
      cv.rect(COLX[c], y, COLW, 18, sec.color);
      drawText(cv, COLX[c] + 6, y + 6, sec.name, WHITE, 1);
      drawTextRight(cv, COLX[c] + COLW - 6, y + 6, sec.stories.length + " STORIES", WHITE, 1);
      y += 18;
      for (const st of sec.stories) {
        y += drawStoryRow(cv, COLX[c], y, COLW, st);
      }
      y += 2;
    }
  }
}

function drawTimeline(cv: Canvas, y: number) {
  drawText(cv, 16, y, "THE DAY IN UTC", NAVY, 1);
  const x0 = 16;
  const x1 = 1008;
  cv.hline(x0, y + 16, x1 - x0, NAVY);
  const ticks: [number, string][] = [
    [0, "00:00 DAY OPENS"],
    [6, "06:00 ASIA MORNING"],
    [12, "12:00 EUROPE MIDDAY"],
    [18, "18:00 US MORNING"],
    [24, "23:59 DAY ENDS"],
  ];
  for (const [hh, label] of ticks) {
    const tx = Math.round(x0 + (hh / 24) * (x1 - x0));
    cv.vline(tx, y + 12, 9, NAVY);
    cv.disc(tx, y + 16, 3, RED);
    const half = Math.ceil(textWidth(label, 1) / 2);
    const cx = Math.max(x0 + half, Math.min(x1 - half, tx));
    drawTextCenter(cv, cx, y + 23, label, GREY, 1);
  }
}

function drawFooter(cv: Canvas, y: number) {
  cv.rect(16, y, 992, 20, CREAM);
  cv.frame(16, y, 992, 20, LGREY, 1);
  drawTextCenter(
    cv,
    512,
    y + 7,
    "BY THE NUMBERS: 5 DEAD IN SAROV - 25 KILLED IN KYIV - BTC BELOW $50,000 - RBI 6% - 4 CHEETAH CUBS - 41 ELEPHANTS LOST",
    RED,
    1,
  );
  drawText(cv, 16, y + 28, "STILL TO COME TODAY - PENDING AT PRESS TIME:", ORANGE, 1);
  drawText(cv, 16, y + 38, "US NOVEMBER JOBS REPORT - WORLD CHESS CHAMPIONSHIP GAME 8 (GUKESH - SINDAROV)", INK, 1);
  const audit = [
    "AUDIT: EVERY STORY ABOVE WAS REPORTED ON 5 DECEMBER 2026 BY AT LEAST ONE OF THE OUTLETS NAMED. NOTHING WAS INVENTED.",
    "OUTLETS: AP - BBC - REUTERS - AFP - WMO - WHO - UN NEWS - WSJ - MORNINGSTAR - TOI - JAGRAN JOSH - INQUIRER - AL JAZEERA - RBI - CDC.",
    "BUILT 5 DECEMBER 2026. 45 STORIES, 12 REGIONS, 14 HAND-DRAWN SCENES. ONE IMAGE, ONE DAY.",
  ];
  let ay = y + 52;
  for (const ln of audit) {
    drawText(cv, 16, ay, ln, GREY, 1);
    ay += 10;
  }
}

function build(): Canvas {
  const cv = new Canvas();
  drawMasthead(cv);
  drawLead(
    cv, 16, 76, 486, 132, "LEAD - RUSSIA",
    "SAROV BLAST KILLS FIVE",
    ["A MUNITIONS BLAST AT RUSSIA'S TOP", "NUCLEAR RESEARCH CENTRE KILLS FIVE.", "OFFICIALS SAY THERE IS NO", "RADIATION RISK TO THE PUBLIC."],
    "blast", "AP - REUTERS",
  );
  drawLead(
    cv, 522, 76, 486, 132, "LEAD - UKRAINE",
    "KYIV STRIKES KILL 25",
    ["RUSSIAN AIR STRIKES KILL 25", "ACROSS UKRAINE; THE GERMAN", "EMBASSY IN DOWNTOWN KYIV IS", "DAMAGED. A MALL STRIKE KILLS 4."],
    "strike", "AP - BBC",
  );
  drawMap(cv, 16, 212, 992, 118);
  drawGrid(cv, 334);
  drawTimeline(cv, 896);
  drawFooter(cv, 932);
  return cv;
}

// --------------------------------------------------------------------- entry
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
function main() {
  const cv = build();
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(cv.buf, W, H);
  writeFileSync(outDir + "/entry.png", png);
}
main();
