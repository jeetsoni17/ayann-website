// A small 16-bit watchmaker at the bench, at the same pixel size as the hero watch.
import { Pix, bayer, hash, hex, rampOf, tone } from "./pixel";

export const ATELIER_W = 112;
export const ATELIER_H = 76;

const WOOD = rampOf("#2e1c10", "#472c18", "#614022", "#7b5530", "#946a40", "#ab8052", "#c29a6a");
const BRASS = rampOf("#4f3c20", "#6f5730", "#8f7444", "#B59861", "#D4BE91", "#f1e6c6");
const SKIN = rampOf("#5c3a26", "#7a4f33", "#96653f", "#b07f55", "#c69a70");
const SHIRT = rampOf("#6e6457", "#8a7f70", "#a69b8a", "#c2b8a6", "#ddd4c3");
const VEST = rampOf("#1b1815", "#2a2521", "#3a342e", "#4b443c", "#5d554b");
const TROUSER = rampOf("#2b2520", "#3d352e", "#51473d", "#665a4e");
const HAIR = rampOf("#17130f", "#2a231c", "#3d342a", "#514639");
const GLOW = hex("#ecdcb0"), STEEL = hex("#a8a399"), STEEL_LIGHT = hex("#d8d3c8"), WINE = hex("#751D2D"), INK = hex("#211D1A");

/** frame 0 is the resting pose; frame 1 nudges the working hand. */
export function renderAtelier(frame: 0 | 1, hammerLift?: number): Pix {
  const p = new Pix(ATELIER_W, ATELIER_H);
  const pool = (x: number) => Math.exp(-(((x - 77) / 15) ** 2));

  if (hammerLift === undefined) {
    // Lamp light.
    for (let y = 20; y < 42; y++) {
      const half = 7 + (y - 20) * 0.7;
      for (let x = Math.floor(77 - half); x <= 77 + half; x++) {
        const k = 0.5 * (1 - (y - 20) / 30) * (1 - Math.abs(x - 77) / half);
        if (bayer(x, y) < k) p.set(x, y, GLOW, 210);
      }
    }
  }
  // Stool.
  p.rect(18, 58, 17, 3, (x, y) => tone(WOOD, 0.35 + (x - 18) * 0.012 - (y - 58) * 0.1, x, y));
  p.rect(20, 61, 3, 15, (x, y) => tone(WOOD, 0.2 + (x - 20) * 0.08, x, y));
  p.rect(30, 61, 3, 15, (x, y) => tone(WOOD, 0.26 + (x - 30) * 0.08, x, y));
  p.rect(23, 68, 7, 2, (x, y) => tone(WOOD, 0.18, x, y));
  // Bench.
  p.rect(98, 51, 5, 25, (x, y) => tone(WOOD, 0.42 - (x - 98) * 0.05 - (y - 51) * 0.006, x, y));
  p.rect(52, 51, 5, 25, (x, y) => tone(WOOD, 0.34 - (x - 52) * 0.04, x, y));
  p.rect(57, 66, 41, 2, (x, y) => tone(WOOD, 0.2 + (y - 66) * 0.05, x, y));
  p.rect(48, 46, 58, 5, (x, y) => (x === 76 ? tone(WOOD, 0.08, x, y) : tone(WOOD, 0.3 + 0.14 * pool(x) + (hash(x >> 2, y) - 0.5) * 0.1 - (y === 50 ? 0.12 : 0), x, y)));
  p.rect(64, 48, 2, 1, (x, y) => tone(BRASS, 0.7, x, y));
  p.rect(88, 48, 2, 1, (x, y) => tone(BRASS, 0.7, x, y));
  p.rect(44, 42, 65, 4, (x, y) => tone(WOOD, 0.52 + 0.34 * pool(x) + (hash(x >> 2, y + 9) - 0.5) * 0.12 + (y === 42 ? 0.14 : y === 45 ? -0.24 : 0), x, y));
  if (hammerLift === undefined) {
    // Lamp.
    p.rect(93, 40, 11, 2, (x, y) => tone(BRASS, 0.7 - (x - 93) * 0.05 - (y - 40) * 0.2, x, y));
    p.rect(96, 39, 5, 1, (x, y) => tone(BRASS, 0.75, x, y));
    p.rect(98, 14, 2, 25, (x, y) => tone(BRASS, x === 98 ? 0.72 : 0.36, x, y));
    for (let i = 0; i <= 16; i++) p.rect(98 - i, Math.round(14 - i * 0.45), 2, 2, (x, y) => tone(BRASS, 0.62 - (y % 2) * 0.25, x, y));
    p.rect(97, 12, 4, 4, (x, y) => tone(BRASS, 0.5 + (99 - x) * 0.12, x, y));
    p.poly([[72, 9], [83, 9], [88, 19], [67, 19]], (x, y) => tone(BRASS, 0.3 + (x - 67) * 0.012 + (y - 9) * 0.035 + (x < 72 ? 0.2 : 0), x, y));
    p.rect(67, 18, 21, 1, (x, y) => tone(BRASS, 0.9, x, y));
    p.rect(70, 19, 15, 1, () => GLOW);
  }
  // Tool stand, parts tray and the movement on its holder.
  [[87, WINE], [89, hex("#B59861")], [91, INK]].forEach(([x, cap]) => {
    p.rect(x as number, 35, 1, 7, (_x, y) => (y < 37 ? (cap as readonly [number, number, number]) : STEEL));
  });
  p.rect(52, 41, 9, 1, (x, y) => tone(BRASS, 0.45 + (x - 52) * 0.04, x, y));
  p.set(54, 40, STEEL_LIGHT); p.set(57, 40, hex("#B59861")); p.set(59, 40, WINE);
  p.rect(74, 40, 11, 2, (x, y) => tone(WOOD, 0.2 + (x - 74) * 0.02, x, y));
  p.rect(75, 38, 9, 2, (x, y) => tone(BRASS, y === 38 ? 0.85 - Math.abs(x - 79) * 0.06 : 0.45, x, y));
  p.set(79, 38, WINE); p.set(81, 38, STEEL_LIGHT);
  if (frame === 1) p.set(77, 36, GLOW);

  // Watchmaker: legs, torso, head, then the working arm in front.
  p.poly([[22, 52], [45, 51], [49, 58], [22, 58]], (x, y) => tone(TROUSER, 0.3 + (x - 22) * 0.016 - (y - 52) * 0.05, x, y));
  p.rect(44, 57, 5, 16, (x, y) => tone(TROUSER, 0.35 + (x - 44) * 0.1, x, y));
  p.rect(43, 73, 10, 3, (x, y) => tone(WOOD, y === 73 ? 0.3 : 0.1, x, y));
  p.poly([[21, 56], [19, 45], [22, 35], [29, 29], [40, 28], [45, 34], [43, 46], [42, 56]], (x, y) => tone(VEST, 0.2 + (x - 19) * 0.026 - (y - 28) * 0.006 + (hash(x, y) - 0.5) * 0.08, x, y));
  p.rect(38, 26, 5, 3, (x, y) => tone(SKIN, 0.3 + (x - 38) * 0.08, x, y));
  p.rect(37, 28, 7, 2, (x, y) => tone(SHIRT, 0.6 + (x - 37) * 0.06, x, y));
  for (let y = 12; y <= 28; y++) for (let x = 34; x <= 52; x++) {
    const dx = x + 0.5 - 43, dy = y + 0.5 - 20, d = Math.hypot(dx, dy * 1.05);
    if (d > 7.6) continue;
    const hair = dy < -2.5 - dx * 0.3 || dx < -4.2;
    if (hair) p.set(x, y, tone(HAIR, 0.3 + dx * 0.05 - dy * 0.03 + (hash(x, y) - 0.5) * 0.25, x, y));
    else if (d <= 7) p.set(x, y, tone(SKIN, 0.5 + dx * 0.06 - dy * 0.025, x, y));
  }
  p.rect(40, 20, 2, 3, (x, y) => tone(SKIN, 0.25, x, y));
  p.rect(50, 21, 2, 2, (x, y) => tone(SKIN, 0.85, x, y));
  p.rect(47, 17, 4, 3, () => INK);
  p.rect(51, 16, 1, 5, (x, y) => tone(BRASS, 0.7, x, y));
  p.rect(41, 17, 6, 1, () => INK);
  const lift = frame === 1 ? 1 : 0;
  p.poly([[33, 31], [41, 31], [46, 39], [38, 42]], (x, y) => tone(SHIRT, 0.25 + (x - 33) * 0.04 - (y - 31) * 0.012, x, y));
  if (hammerLift !== undefined) {
    drawHammer(p, hammerLift);
    return p;
  }
  p.poly([[38, 37], [66, 36 - lift], [66, 40 - lift], [40, 42]], (x, y) => tone(SHIRT, 0.42 + (x - 38) * 0.016 - (y - 36) * 0.07, x, y));
  p.rect(64, 36 - lift, 2, 4, (x, y) => tone(SHIRT, 0.95, x, y));
  p.rect(66, 36 - lift, 5, 3, (x, y) => tone(SKIN, 0.55 + (x - 66) * 0.07 - (y - 36 + lift) * 0.1, x, y));
  for (let i = 0; i < 5; i++) p.set(71 + i, 37 - lift + Math.round(i * 0.4), i > 2 ? STEEL_LIGHT : STEEL);
  return p;
}

// Pivot the forearm about the elbow, then rotate the hammer about the grip.
// At zero lift its striking face meets the movement at (79, 38).
function drawHammer(p: Pix, lift: number) {
  const elbow = -0.3 - 0.36 * lift;
  const x = Math.round(41 + 20 * Math.cos(elbow));
  const y = Math.round(38 + 20 * Math.sin(elbow));
  p.poly([[38, 36], [x - 3, y - 3], [x, y + 2], [41, 42]],
    (px, py) => tone(SHIRT, 0.65 - (py - y) * 0.05, px, py));

  const angle = -1.35 * lift;
  const point = (u: number, v: number) => [
    x + u * Math.cos(angle) - v * Math.sin(angle),
    y + u * Math.sin(angle) + v * Math.cos(angle),
  ] as const;
  const bar = (left: number, top: number, right: number, bottom: number, color: typeof INK) =>
    p.poly([point(left, top), point(right, top), point(right, bottom), point(left, bottom)], () => color);

  bar(-5, -2, 20, 2, INK);
  bar(-5, -1, 18, 1, hex("#ab6731"));
  bar(16, -6, 22, 6, INK);
  bar(17, -5, 21, 5, STEEL);
  bar(17, -5, 18, 4, STEEL_LIGHT);
  bar(15, 3, 23, 6, INK);
  bar(16, 3, 22, 4, STEEL);
  p.rect(x - 4, y - 3, 7, 6, (px, py) => tone(SKIN, 0.55 - (py - y) * 0.12, px, py));
  if (lift === 0) {
    for (const [sx, sy] of [[72, 33], [86, 31], [88, 36]] as const) {
      p.rect(sx - 1, sy, 3, 1, () => WINE);
      p.rect(sx, sy - 1, 1, 3, () => WINE);
      p.set(sx, sy, GLOW);
    }
  }
}
