// AYANN hero watch, drawn pixel by pixel. Illustrative only: not a depiction of the real product.
import { Pix, bayer, hash, hex, noise, rampOf, tone, type RGB } from "./pixel";

export const WATCH_W = 320;
export const WATCH_H = 448;
const CX = 160, CY = 224;
const R_CASE = 118, R_DIAL = 104;
const SUB_Y = 52, SUB_R = 25;
// Unit vector pointing towards the light (upper left).
const LX = -0.6, LY = -0.8;
const D2R = Math.PI / 180;

const GOLD = rampOf("#4f3c20", "#6f5730", "#8f7444", "#a58a55", "#B59861", "#c6ac78", "#D4BE91", "#e9dcb8", "#faf4e2");
const DIAL = rampOf("#cdc0a3", "#d9cdb2", "#e3d9c1", "#ebe3ce", "#f1eada", "#f6f0e3", "#faf6ec");
const LEATHER = rampOf("#27060c", "#380a14", "#48101b", "#591522", "#661928", "#751D2D", "#863040");
const STITCH = hex("#9a5a63");
const TRACK = hex("#6d6258");
const INK = hex("#3a322c");
const HAND_DARK = hex("#211D1A"), HAND_LIGHT = hex("#52483f");
const WINE = hex("#751D2D"), WINE_DARK = hex("#591522");
const SHADOW: RGB = [84, 62, 34];
const GLINT = hex("#fffaf0");

const GLYPHS: Record<string, string[]> = {
  A: ["...#...", "...#...", "..#.#..", "..#.#..", ".#...#.", ".#####.", ".#...#.", "#.....#", "#.....#"],
  Y: ["#.....#", "#.....#", ".#...#.", "..#.#..", "...#...", "...#...", "...#...", "...#...", "...#..."],
  N: ["#.....#", "##....#", "#.#...#", "#.#...#", "#..#..#", "#...#.#", "#...#.#", "#....##", "#.....#"],
};

/** Gold tone of an applied hour index at this dial offset, or -1 when there is none. */
function indexTone(px: number, py: number) {
  const d = Math.hypot(px, py);
  if (d < 74 || d > 94) return -1;
  const hour = ((Math.round(Math.atan2(px, -py) / (30 * D2R)) % 12) + 12) % 12;
  const s = Math.sin(hour * 30 * D2R), c = Math.cos(hour * 30 * D2R);
  const u = px * s - py * c, v = px * c + py * s;
  const from = hour === 6 ? 85 : 77;
  if (u < from || u > 92) return -1;
  const half = hour === 0 ? 3.4 : 1.6;
  if (Math.abs(v) > half || (hour === 0 && Math.abs(v) < 0.7)) return -1;
  if (u > 91 || u < from + 1) return 0.28;
  const lit = Math.sign(v || 1) * (c * LX + s * LY);
  return 0.56 + 0.36 * lit;
}

export function renderWatchBody(): Pix {
  const p = new Pix(WATCH_W, WATCH_H);
  for (let y = 0; y < WATCH_H; y++) for (let x = 0; x < WATCH_W; x++) {
    const px = x + 0.5 - CX, py = y + 0.5 - CY, ax = Math.abs(px), ay = Math.abs(py);
    const d = Math.hypot(px, py), out = d - R_CASE;

    // Strap: padded oxblood leather with grain, stitching and a shadow where it meets the case.
    const hw = 50 - 7 * Math.min(1, Math.max(0, (ay - 110) / 114));
    if (out >= -1 && ay > 90 && ax <= hw) {
      const edge = Math.min(y, WATCH_H - 1 - y);
      if (edge >= 44 || bayer(x, y) < (edge + 2) / 46) {
        const n = px / hw, sx = hw - 6;
        let t = 0.26 + 0.44 * (1 - Math.min(1, (n + 0.18) * (n + 0.18)));
        t += (hash(x, y) - 0.5) * 0.15 + (noise(x / 5, y / 5) - 0.5) * 0.16;
        if (hash(Math.floor(x / 3), Math.floor(y / 2) + 7) > 0.93) t -= 0.1;
        t -= 0.42 * Math.max(0, 1 - out / 16);
        if (hw - ax < 1.5) t -= 0.2; else if (px < 0 && hw - ax < 2.5) t += 0.08;
        const off = Math.abs(ax - sx);
        if (off < 0.6 && (y + (px > 0 ? 3 : 0)) % 9 < 5 && out > 6) p.set(x, y, STITCH);
        else p.set(x, y, tone(LEATHER, t - (off < 1.6 ? 0.1 : 0), x, y));
      }
    }

    // Lugs.
    const lu = (ax - 57) / 7.5;
    const lugHalf = 1 + Math.max(0, 10 - out) * 0.05 - (ay > 134 ? (ay - 134) * 0.11 : 0);
    if (out >= -1 && ay <= 141 && ay > 60 && Math.abs(lu) <= lugHalf) {
      const across = (px > 0 ? lu : -lu);
      let t = 0.6 - 0.3 * across + (py < 0 ? 0.05 : -0.1);
      if (Math.abs(across + 0.35) < 0.2) t += 0.22;
      if (ay > 138 || Math.abs(lu) > lugHalf - 0.14) t -= 0.22;
      if (out < 3) t -= 0.12;
      p.set(x, y, tone(GOLD, t, x, y));
    }

    // Crown: stem and a ribbed, softly domed body.
    if (px >= R_CASE - 1 && px < R_CASE + 4 && ay <= 6) p.set(x, y, tone(GOLD, 0.22 - py * 0.01, x, y));
    const cu = px - (R_CASE + 4);
    if (cu >= 0 && cu < 13 && ay <= (cu < 1 || cu >= 12 ? 9 : 11)) {
      let t = 0.62 - 0.034 * py;
      if (cu >= 11) t = 0.5 - 0.03 * py;
      else if (y % 3 === 0) t -= 0.3; else if (y % 3 === 1) t += 0.1;
      if (ay > 10) t -= 0.2;
      p.set(x, y, tone(GOLD, t, x, y));
    }

    if (d > R_CASE) continue;
    const lit = (px * LX + py * LY) / (d || 1), ang = Math.atan2(py, px);

    // Case and bezel.
    if (d > R_DIAL) {
      let t: number;
      if (d > 116.6) t = 0.26 + 0.2 * lit;
      else if (d > 112) t = 0.5 + 0.28 * lit + (hash(Math.floor(ang * 110), 3) - 0.5) * 0.12;
      else if (d > 107) {
        const s = (d - 109.5) / 2.5;
        const spec = Math.pow(Math.max(0, lit), 22) + 0.5 * Math.pow(Math.max(0, -lit), 30);
        t = 0.6 + 0.32 * lit * s + 0.34 * spec + 0.08 * Math.sin(ang * 5 + 0.6);
      } else t = 0.4 - 0.3 * lit - (d < 105 ? 0.08 : 0);
      p.set(x, y, tone(GOLD, t, x, y));
      continue;
    }

    // Dial: ivory with faint concentric rings and the bezel's shadow at the upper left.
    let t = 0.64 + 0.13 * ((px * LX + py * LY) / R_DIAL);
    if (d < 70) t += 0.035 * Math.sin(d * 1.1);
    if (d >= 70 && d < 71.2) t -= 0.14;
    if (d > 95) t -= ((d - 95) / 9) * (0.05 + 0.2 * Math.max(0, lit));
    const q = px + py * 0.55;
    if ((q > -72 && q < -54) || (q > -46 && q < -42)) t += 0.05;
    const sy = py - SUB_Y, ds = Math.hypot(px, sy);
    if (ds <= SUB_R + 1.2) {
      const sl = (px * LX + sy * LY) / (ds || 1);
      if (ds > SUB_R) { p.set(x, y, tone(GOLD, 0.34 - 0.24 * sl, x, y)); continue; }
      t = 0.44 + 0.1 * ((px * LX + py * LY) / R_DIAL) + 0.07 * Math.sin(ds * 1.9);
      if (ds > 19) t += ((ds - 19) / 6) * (sl > 0 ? -0.3 * sl : -0.12 * sl);
    }
    p.set(x, y, tone(DIAL, t, x, y));
  }

  // Applied indices and their soft shadows.
  for (let y = CY - 96; y < CY + 100; y++) for (let x = CX - 96; x < CX + 100; x++) {
    const px = x + 0.5 - CX, py = y + 0.5 - CY, t = indexTone(px, py);
    if (t >= 0) p.set(x, y, tone(GOLD, t, x, y));
    else if (indexTone(px - 1.5, py - 2.5) >= 0) p.set(x, y, SHADOW, 60);
  }
  // Minute track.
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const s = Math.sin(i * 6 * D2R), c = Math.cos(i * 6 * D2R);
    for (let r = 96.5; r <= 100.5; r += 0.5) p.set(CX + s * r, CY - c * r, TRACK);
  }
  // Small-seconds track.
  for (let i = 0; i < 60; i += 5) {
    const s = Math.sin(i * 6 * D2R), c = Math.cos(i * 6 * D2R);
    for (let r = i % 15 === 0 ? 18.5 : 20.5; r <= 22.5; r += 0.5) p.set(CX + s * r, CY + SUB_Y - c * r, TRACK);
  }
  // AYANN, under twelve.
  "AYANN".split("").forEach((letter, n) => {
    (GLYPHS[letter] ?? []).forEach((row, gy) => {
      for (let gx = 0; gx < row.length; gx++) if (row[gx] === "#") p.set(CX - 24 + n * 10 + gx, CY - 58 + gy, INK);
    });
  });
  return p;
}

type Hand = { cx: number; cy: number; angle: number; length: number; tail: number; half: (u: number) => number; light: RGB; dark: RGB };

function drawHand(p: Pix, h: Hand, shadow: boolean) {
  const s = Math.sin(h.angle), c = Math.cos(h.angle), reach = Math.ceil(Math.max(h.length, h.tail)) + 4;
  const ox = shadow ? 2 : 0, oy = shadow ? 3 : 0, side = c * LX + s * LY;
  for (let y = Math.floor(h.cy - reach); y <= h.cy + reach; y++) for (let x = Math.floor(h.cx - reach); x <= h.cx + reach; x++) {
    const dx = x + 0.5 - h.cx - ox, dy = y + 0.5 - h.cy - oy, u = dx * s - dy * c;
    if (u < -h.tail || u > h.length) continue;
    const v = dx * c + dy * s;
    if (Math.abs(v) > h.half(u)) continue;
    if (shadow) p.set(x, y, SHADOW, 54);
    else p.set(x, y, v * side > 0 ? h.light : h.dark);
  }
}

export type HandAngles = { hour: number; minute: number; second: number };

/** Paints the moving layer: hands (angles in degrees clockwise from twelve) and an optional crystal glint (0..1). */
export function drawHands(p: Pix, a: HandAngles, glint: number | null) {
  const hands: Hand[] = [
    { cx: CX, cy: CY + SUB_Y, angle: a.second * D2R, length: 19, tail: 6, half: (u) => (u < -2 ? 1.1 : 0.55), light: HAND_DARK, dark: HAND_DARK },
    { cx: CX, cy: CY, angle: a.hour * D2R, length: 58, tail: 6, half: (u) => (u < 0 ? 2.2 : u < 16 ? 2.2 + (u / 16) * 2.6 : 4.8 * (1 - (u - 16) / 42) + 0.5), light: HAND_LIGHT, dark: HAND_DARK },
    { cx: CX, cy: CY, angle: a.minute * D2R, length: 90, tail: 8, half: (u) => (u < 0 ? 1.8 : u < 20 ? 1.8 + (u / 20) * 1.9 : 3.7 * (1 - (u - 20) / 70) + 0.5), light: HAND_LIGHT, dark: HAND_DARK },
    { cx: CX, cy: CY, angle: a.second * D2R, length: 97, tail: 26, half: (u) => (u < -14 ? 0.55 + 2 * Math.max(0, 1 - Math.abs(u + 20) / 6) : 0.55), light: WINE, dark: WINE_DARK },
  ];
  for (const h of hands) drawHand(p, h, true);
  for (const h of hands) drawHand(p, h, false);
  // Hubs.
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const d = Math.hypot(x + 0.5, y + 0.5);
    if (d <= 5) p.set(CX + x, CY + y, d < 1.6 ? WINE_DARK : tone(GOLD, 0.55 + 0.4 * ((x * LX + y * LY) / 5) - (d > 4 ? 0.2 : 0), CX + x, CY + y));
    if (d <= 2) p.set(CX + x, CY + SUB_Y + y, HAND_DARK);
  }
  if (glint === null) return;
  const centre = -170 + glint * 340, strength = Math.sin(Math.PI * glint);
  for (let y = CY - R_DIAL; y < CY + R_DIAL; y++) for (let x = CX - R_DIAL; x < CX + R_DIAL; x++) {
    const px = x + 0.5 - CX, py = y + 0.5 - CY;
    if (px * px + py * py > (R_DIAL - 1) * (R_DIAL - 1)) continue;
    const q = px + py * 0.6 - centre, wide = 1 - Math.abs(q) / 11, thin = 1 - Math.abs(q + 20) / 3;
    const k = Math.max(wide, thin * 0.7) * strength;
    if (k > 0 && bayer(x, y) < k) p.set(x, y, GLINT, 40);
  }
}
