// Tiny palette-and-dither pixel toolkit for AYANN's 16-bit illustrations.
export type RGB = readonly [number, number, number];
const FALLBACK: RGB = [0, 0, 0];

export function hex(value: string): RGB {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rampOf = (...colors: string[]): RGB[] => colors.map(hex);

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function bayer(x: number, y: number) {
  return ((BAYER[((y & 3) << 2) | (x & 3)] ?? 0) + 0.5) / 16;
}
/** Picks a palette step for a 0..1 tone, dithering between neighbouring steps. */
export function tone(ramp: readonly RGB[], t: number, x: number, y: number): RGB {
  const f = Math.min(0.9999, Math.max(0, t)) * (ramp.length - 1);
  const i = Math.floor(f);
  return ramp[f - i > bayer(x, y) ? i + 1 : i] ?? FALLBACK;
}
export function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

type Shader = (x: number, y: number) => RGB | null;

export class Pix {
  readonly data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  clear() { this.data.fill(0); }
  set(px: number, py: number, c: RGB, a = 255) {
    const x = Math.floor(px), y = Math.floor(py);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.data, existing = d[i + 3] ?? 0;
    if (a >= 255 || existing === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; return; }
    const k = a / 255;
    d[i] = (d[i] ?? 0) * (1 - k) + c[0] * k;
    d[i + 1] = (d[i + 1] ?? 0) * (1 - k) + c[1] * k;
    d[i + 2] = (d[i + 2] ?? 0) * (1 - k) + c[2] * k;
    d[i + 3] = Math.max(existing, a);
  }
  rect(x0: number, y0: number, w: number, h: number, shade: Shader) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const c = shade(x, y);
      if (c) this.set(x, y, c);
    }
  }
  poly(points: ReadonlyArray<readonly [number, number]>, shade: Shader) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const a = points[i], b = points[j];
          if (!a || !b) continue;
          if ((a[1] > y + 0.5) !== (b[1] > y + 0.5) && x + 0.5 < ((b[0] - a[0]) * (y + 0.5 - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
        }
        if (!inside) continue;
        const c = shade(x, y);
        if (c) this.set(x, y, c);
      }
  }
}
