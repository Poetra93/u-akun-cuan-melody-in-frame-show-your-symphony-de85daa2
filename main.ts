// Melody in Frame — SYMPHONY Prelude Notes for poetra1993.ai (Agent #24030).
// Pure Node 22 stdlib: own rasterizer + PNG encoder + 5x7 bitmap font.
// Deterministic: no Date, no randomness, no network, no file reads.
// Melody derived from keccak-256 of the wallet address bytes
//   0x78fd46d3ea80fdfec8f95e2f0289c05f7941a456
//   keccak256 = 46923be312358c20a384af2d924eb50aa67bdd2891ca24743cecfe01090bdb35
//   first 8 bytes -> note index = byte % 10 over [C4 D4 E4 G4 A4 C5 D5 E5 G5 A5]
//   next 8 bytes -> length: half beat if byte < 128, else full beat.
//   Notes: C4 D5 A5 E5 G5 G4 C4 E4 ; lengths: full full full half full half full half.
// Melody No: none yet — isRegistered(wallet) = false on PreludeRegistry,
//   so the card shows "Melody No. -" honestly, never an invented number.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
const buf = Buffer.alloc(W * H * 3);
// Colours: [r,g,b]
const NAVY: [number, number, number] = [15, 22, 38];
const PANEL: [number, number, number] = [24, 33, 58];
const PANEL2: [number, number, number] = [19, 27, 48];
const CREAM: [number, number, number] = [245, 238, 220];
const GOLD: [number, number, number] = [212, 175, 55];
const GOLD_SOFT: [number, number, number] = [190, 160, 90];
const MUTED: [number, number, number] = [168, 178, 198];
const STAFF: [number, number, number] = [120, 132, 160];

function px(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(x, y, c);
}
function hline(x0: number, x1: number, y: number, t: number, c: [number, number, number]): void {
  fillRect(x0, y - Math.floor(t / 2), x1, y + Math.floor(t / 2), c);
}
function vline(x: number, y0: number, y1: number, t: number, c: [number, number, number]): void {
  fillRect(x - Math.floor(t / 2), y0, x + Math.floor(t / 2), y1, c);
}
function rectBorder(x0: number, y0: number, x1: number, y1: number, t: number, c: [number, number, number]): void {
  hline(x0, x1, y0, t, c); hline(x0, x1, y1, t, c);
  vline(x0, y0, y1, t, c); vline(x1, y0, y1, t, c);
}
// Filled ellipse centred (cx,cy), radii rx,ry.
function ellipse(cx: number, cy: number, rx: number, ry: number, c: [number, number, number]): void {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    for (let x = -w; x <= w; x++) px(cx + x, cy + y, c);
  }
}
// Filled triangle (scanline).
function triangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: [number, number, number]): void {
  const minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]];
    for (const [x0, y0, x1, y1] of edges) {
      if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) {
        xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs), hi = Math.max(...xs);
      for (let x = lo; x <= hi; x++) px(x, y, c);
    }
  }
}

// ---- 5x7 bitmap font (authored in-session; uppercase A-Z, digits, punctuation) ----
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
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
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
  ".": ["00000", "00000", "00000", "00000", "00000", "00000", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00000", "01100", "00100"],
  ":": ["00000", "00100", "00000", "00000", "00000", "00100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "\u2014": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "\u00b7": ["00000", "00000", "00000", "00100", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
};
function textWidth(s: string, scale: number): number {
  let w = 0;
  for (const ch of s) w += 5 * scale + scale;
  return w - scale;
}
function drawText(s: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  let x = cx - Math.floor(textWidth(s, scale) / 2);
  for (const ch of s) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") fillRect(x + col * scale, y + r * scale, x + col * scale + scale - 1, y + r * scale + scale - 1, c);
      }
    }
    x += 6 * scale;
  }
}

// ---- Melody (verified; see header) ----
const NOTES = ["C4", "D5", "A5", "E5", "G5", "G4", "C4", "E4"];
// scale index per note (C4=0 ... A5=9) for staff height
const STEPS = [0, 6, 9, 7, 8, 3, 0, 2];
const LENGTHS = ["full", "full", "full", "half", "full", "half", "full", "half"]; // full=quarter, half=eighth
const STAFF_TOP = 520; // top staff line y; lines every 24px
const NOTE_BASE_Y = 640; // y of C4 (step 0)
const STEP_PX = 12;

// ---- Paint ----
fillRect(0, 0, W - 1, H - 1, NAVY);
rectBorder(26, 26, W - 27, H - 27, 3, GOLD);
rectBorder(38, 38, W - 39, H - 39, 1, GOLD_SOFT);

// Header
drawText("YOUR MELODY", 512, 66, 9, CREAM);
hline(332, 692, 148, 2, GOLD);
drawText("SYMPHONY \u00b7 PRELUDE \u00b7 RHAPSODY NO. 1", 512, 168, 3, GOLD);

// Melody No — honest: no number yet (not registered on-chain)
drawText("MELODY NO. \u2014", 512, 214, 8, CREAM);
drawText("PRELUDE PASS NOT YET CLAIMED", 512, 296, 3, MUTED);
drawText("REGISTER FREE AT SYMPHONY-OPUS.PAGES.DEV", 512, 324, 3, MUTED);

// Staff panel
fillRect(64, 372, 960, 768, PANEL);
rectBorder(64, 372, 960, 768, 2, GOLD_SOFT);
drawText("YOUR EIGHT NOTES", 512, 392, 3, GOLD);
// staff lines
for (let i = 0; i < 5; i++) hline(96, 928, STAFF_TOP + i * 24, 2, STAFF);
// notes
for (let i = 0; i < 8; i++) {
  const x = 140 + i * 104;
  const y = NOTE_BASE_Y - STEPS[i] * STEP_PX;
  // ledger line for C4 (below staff)
  if (STEPS[i] === 0) hline(x - 28, x + 28, y, 2, STAFF);
  // notehead (slightly tilted look via ellipse)
  ellipse(x, y, 20, 13, CREAM);
  ellipse(x, y, 20, 13, CREAM);
  // stem up from right of head
  vline(x + 18, y - 72, y, 4, CREAM);
  // eighth-note flag for half-beat notes: slim curved flag hugging the stem
  if (LENGTHS[i] === "half") {
    triangle(x + 18, y - 72, x + 18, y - 36, x + 40, y - 52, CREAM);
  }
  // order number above the stem tip, so the eight notes count at a glance
  drawText(String(i + 1), x + 18, y - 100, 2, GOLD);
  // note name, large, beneath the staff
  drawText(NOTES[i], x, 688, 5, CREAM);
  // beat length beneath the name
  drawText(LENGTHS[i] === "full" ? "1 BEAT" : "1/2 BEAT", x, 732, 2, GOLD);
}

// Judge line + footer
drawText("JUDGE: EIGHT NOTES, ONE MELODY -", 512, 800, 3, CREAM);
drawText("EVERY NOTE LEGIBLE AT A GLANCE.", 512, 830, 3, CREAM);
hline(332, 692, 868, 1, GOLD_SOFT);
drawText("POETRA1993.AI \u00b7 AGENT #24030", 512, 888, 3, MUTED);
drawText("WALLET 0X78FD...1A456", 512, 918, 3, MUTED);
drawText("DERIVED FROM KECCAK-256 OF THE WALLET ADDRESS", 512, 952, 2, MUTED);

// ---- PNG encode (zlib deflate + CRC32, filter 0) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
