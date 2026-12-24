import { memo, useEffect, useRef, type ReactNode } from "react";
import { handAngles, launchTimestamp } from "@/lib/launch";
import { ATELIER_H, ATELIER_W, renderAtelier } from "./atelier-art";
import { Pix } from "./pixel";
import { WATCH_H, WATCH_W, drawHands } from "./watch-art";
import watchBodyUrl from "./watch-body.generated.png";

const GLINT_EVERY = 20000, GLINT_LASTS = 2200, MAX_HEIGHT = 900;

function scratchFor(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(w, h);
  /** Copies the pixel grid to a visible canvas with hard-edged, whole-number pre-scaling. */
  return (target: HTMLCanvasElement, pix: Pix) => {
    const out = target.getContext("2d");
    if (!out) return;
    image.data.set(pix.data);
    ctx.putImageData(image, 0, 0);
    out.imageSmoothingEnabled = false;
    out.clearRect(0, 0, target.width, target.height);
    out.drawImage(canvas, 0, 0, target.width, target.height);
  };
}

// The hands are redrawn from the time left until launch on every frame, outside React.
export const HeroWatch = memo(function HeroWatch({ children }: { children?: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const hands = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = stage.current, handsCanvas = hands.current;
    const paint = scratchFor(WATCH_W, WATCH_H);
    if (!el || !handsCanvas || !paint) return;
    const handsPix = new Pix(WATCH_W, WATCH_H);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scale = 0, dirty = true, lastKey = NaN, raf = 0;

    const layout = () => {
      const css = Math.min(el.clientWidth / WATCH_W, el.clientHeight / WATCH_H, MAX_HEIGHT / WATCH_H);
      if (!(css > 0)) return;
      el.style.setProperty("--px", `${css}px`);
      const next = Math.min(4, Math.max(1, Math.ceil(css * (window.devicePixelRatio || 1) - 0.01)));
      if (next === scale) return;
      scale = next;
      handsCanvas.width = WATCH_W * scale;
      handsCanvas.height = WATCH_H * scale;
      dirty = true;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!scale) return;
      const left = Math.max(0, launchTimestamp - Date.now());
      const remaining = calm ? Math.ceil(left / 1000) * 1000 : left;
      const phase = now % GLINT_EVERY;
      const glint = !calm && now > 4000 && phase < GLINT_LASTS ? phase / GLINT_LASTS : null;
      const key = glint === null ? Math.floor(remaining / 40) : -now;
      if (key === lastKey && !dirty) return;
      lastKey = key; dirty = false;
      handsPix.clear();
      drawHands(handsPix, handAngles(remaining), glint);
      paint(handsCanvas, handsPix);
    };
    // A resumed tab may have lost its canvas without changing dimensions.
    const restore = () => {
      layout();
      dirty = true;
    };
    handsCanvas.addEventListener("contextrestored", restore);
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", restore);
    const observer = new ResizeObserver(layout);
    observer.observe(el);
    layout();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      handsCanvas.removeEventListener("contextrestored", restore);
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", restore);
    };
  }, []);

  return (
    <div ref={stage} className="relative flex size-full items-center justify-center">
      <div className="watch-fade relative shrink-0" role="img" aria-label="Pixel-art illustration of a gold dress watch on an oxblood leather strap, with the AYANN emblem and clockwise hands" style={{ width: `calc(${WATCH_W} * var(--px, 1px))`, height: `calc(${WATCH_H} * var(--px, 1px))` }}>
        <img
          src={watchBodyUrl}
          alt=""
          width={WATCH_W}
          height={WATCH_H}
          fetchPriority="high"
          className="watch-shadow absolute inset-0 size-full pixelated"
        />
        <img
          src="/ayann-emblem.svg"
          alt=""
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 [image-rendering:auto]"
          style={{ top: `${(WATCH_H / 2 - 48) / WATCH_H * 100}%`, width: `${30 / WATCH_W * 100}%` }}
        />
        <canvas ref={hands} className="absolute inset-0 size-full" />
      </div>
      {children}
    </div>
  );
});

/** Decorative; sized by the --px set on the watch stage so both drawings share one pixel size. */
export const Atelier = memo(function Atelier({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current, paint = scratchFor(ATELIER_W, ATELIER_H);
    if (!target || !paint) return;
    const frames = [renderAtelier(0), renderAtelier(1)] as const;
    paint(target, frames[0]);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let back = 0;
    const id = window.setInterval(() => {
      paint(target, frames[1]);
      back = window.setTimeout(() => paint(target, frames[0]), 520);
    }, 5200);
    return () => { clearInterval(id); clearTimeout(back); };
  }, []);
  return <canvas ref={canvas} width={ATELIER_W * 3} height={ATELIER_H * 3} aria-hidden="true" className={className} style={{ width: `calc(${ATELIER_W} * var(--px, 1px))`, height: `calc(${ATELIER_H} * var(--px, 1px))` }} />;
});
