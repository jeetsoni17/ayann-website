import { createFileRoute } from "@tanstack/react-router";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";

import { countdownParts, launchConfig } from "@/lib/launch";
import { WaitlistModal } from "@/components/waitlist-modal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AYANN — Good things take time" },
      { name: "description", content: "AYANN watches, launching soon. Join the waitlist." },
      { property: "og:title", content: "AYANN — Good things take time" },
      { property: "og:description", content: "AYANN watches, launching soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Math.floor(Date.now() / 1000) * 1000);
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* ---------- pixel helpers ---------- */
function ring(cx: number, cy: number, r1: number, r2: number) {
  const px: Array<[number, number]> = [];
  for (let y = Math.floor(cy - r2); y <= cy + r2; y++)
    for (let x = Math.floor(cx - r2); x <= cx + r2; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r2 && d > r1) px.push([x, y]);
    }
  return px;
}
const BEZEL = ring(48, 64, 31, 35);
const BEZEL_IN = ring(48, 64, 29.5, 31);
const SUB = ring(48, 76, 6, 7);

function Gear({ x, y, size, className = "gear", tone = "fill-foreground" }: { x: number; y: number; size: number; className?: string; tone?: string }) {
  const teeth = ring(8, 8, 5, 7).filter(([a, b]) => {
    const ang = Math.atan2(b + 0.5 - 8, a + 0.5 - 8);
    return Math.hypot(a + 0.5 - 8, b + 0.5 - 8) <= 6 || Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 16) % 2 === 0;
  });
  const hub = ring(8, 8, 1.5, 3.5);
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 16 16" className="pixelated overflow-visible">
      <g className={className}>
        {teeth.map(([a, b]) => <rect key={`t${a}-${b}`} x={a} y={b} width={1} height={1} className={tone} />)}
        {hub.map(([a, b]) => <rect key={`h${a}-${b}`} x={a} y={b} width={1} height={1} className={tone} />)}
      </g>
    </svg>
  );
}

const Watch = memo(function Watch() {
  const watch = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const date = new Date();
    const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
    const minutes = date.getMinutes() + seconds / 60;
    const hours = date.getHours() % 12 + minutes / 60;
    watch.current?.style.setProperty("--seconds-start", `${seconds * 6}deg`);
    watch.current?.style.setProperty("--minutes-start", `${minutes * 6}deg`);
    watch.current?.style.setProperty("--hours-start", `${hours * 30}deg`);
  }, []);
  const markers = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { x: Math.round(48 + Math.sin(a) * 26), y: Math.round(64 - Math.cos(a) * 26), big: i % 3 === 0 };
  });
  return (
    <svg ref={watch} viewBox="0 0 96 128" className="pixelated h-full w-full" role="img" aria-label="Pixel-art mechanical wristwatch">
      {/* strap */}
      <rect x={34} y={0} width={28} height={30} className="fill-burgundy" />
      <rect x={34} y={98} width={28} height={30} className="fill-burgundy" />
      {[4, 10, 16, 22, 104, 110, 116, 122].map((y) => <rect key={y} x={36} y={y} width={24} height={1} className="fill-foreground/25" />)}
      <rect x={46} y={112} width={4} height={3} className="fill-background" />
      {/* lugs */}
      <rect x={30} y={26} width={36} height={6} className="fill-foreground" />
      <rect x={30} y={96} width={36} height={6} className="fill-foreground" />
      {/* crown */}
      <rect x={83} y={59} width={5} height={10} className="fill-foreground" />
      <rect x={88} y={61} width={2} height={6} className="fill-burgundy" />
      {/* case + face */}
      {ring(48, 64, 0, 29.5).map(([x, y]) => <rect key={`f${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-ivory-deep" />)}
      {BEZEL.map(([x, y]) => <rect key={`b${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-foreground" />)}
      {BEZEL_IN.map(([x, y]) => <rect key={`i${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-foreground/30" />)}
      {/* open-heart window with gears */}
      {ring(48, 50, 0, 8).map(([x, y]) => <rect key={`w${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-foreground/90" />)}
      <Gear x={40} y={42} size={10} tone="fill-burgundy" />
      <Gear x={47} y={48} size={8} className="gear-rev" tone="fill-background" />
      {/* markers */}
      {markers.map((p, i) => i === 6 ? null : (
        <rect key={i} x={p.x - (p.big ? 1 : 0.5)} y={p.y - (p.big ? 2 : 0.5)} width={p.big ? 2 : 1} height={p.big ? 4 : 1} className={i === 0 ? "fill-burgundy" : "fill-foreground"} />
      ))}
      <text x={48} y={91} textAnchor="middle" className="fill-foreground font-pixel" fontSize={3.2}>AYANN</text>
      {/* small seconds sub-dial */}
      {SUB.map(([x, y]) => <rect key={`s${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-foreground/60" />)}
      <g className="watch-seconds" style={{ transformOrigin: "48px 76px" }}>
        <rect x={47.5} y={70.5} width={1} height={6} className="fill-burgundy" />
      </g>
      {/* hour & minute */}
      <g className="watch-hours" style={{ transformOrigin: "48px 64px" }}>
        <rect x={46.5} y={50} width={3} height={15} className="fill-foreground" />
      </g>
      <g className="watch-minutes" style={{ transformOrigin: "48px 64px" }}>
        <rect x={47} y={40} width={2} height={25} className="fill-foreground" />
      </g>
      {/* sweep seconds */}
      <g className="watch-seconds" style={{ transformOrigin: "48px 64px" }}>
        <rect x={47.5} y={37} width={1} height={33} className="fill-burgundy" />
        <rect x={46.5} y={68} width={3} height={3} className="fill-burgundy" />
      </g>
      <rect x={46} y={62} width={4} height={4} className="fill-foreground" />
      <rect x={47} y={63} width={2} height={2} className="fill-burgundy" />
      {/* glint */}
      <rect x={30} y={44} width={2} height={2} className="fill-background blink" />
      <rect x={28} y={48} width={1} height={4} className="fill-background/70" />
    </svg>
  );
});

function Artisan() {
  return (
    <svg viewBox="0 0 40 24" className="pixelated h-full w-full" aria-hidden>
      {/* bench */}
      <rect x={0} y={18} width={40} height={2} className="fill-foreground" />
      <rect x={2} y={20} width={2} height={4} className="fill-foreground" />
      <rect x={36} y={20} width={2} height={4} className="fill-foreground" />
      {/* tiny watch on bench */}
      <rect x={24} y={15} width={6} height={3} className="fill-foreground" />
      <rect x={25} y={14} width={4} height={1} className="fill-burgundy" />
      <rect x={31} y={14} width={1} height={1} className="fill-burgundy spark" />
      <rect x={30} y={12} width={1} height={1} className="fill-burgundy spark" />
      {/* person */}
      <g className="bob">
        <rect x={12} y={4} width={6} height={5} className="fill-foreground" />
        <rect x={13} y={6} width={1} height={1} className="fill-background" />
        <rect x={16} y={6} width={2} height={1} className="fill-background" />
        <rect x={18} y={6} width={2} height={2} className="fill-burgundy" />
        <rect x={11} y={3} width={8} height={2} className="fill-burgundy" />
        <rect x={11} y={9} width={8} height={9} className="fill-foreground" />
      </g>
      <g className="hammer">
        <rect x={19} y={11} width={4} height={2} className="fill-foreground" />
        <rect x={22} y={8} width={1} height={5} className="fill-foreground" />
        <rect x={21} y={7} width={3} height={2} className="fill-burgundy" />
      </g>
    </svg>
  );
}

function Digits({ value, label }: { value: number; label: string }) {
  const v = String(value).padStart(value > 99 ? 3 : 2, "0");
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative font-digit leading-[0.78] text-[clamp(3rem,12vw,10rem)] lg:text-[clamp(4rem,11vw,12rem)]">
        <span className="absolute inset-0 select-none text-foreground/[0.07]" aria-hidden>{"8".repeat(v.length)}</span>
        <span key={v} className="digit-enter relative inline-block tabular-nums">{v}</span>
      </div>
      <div className="mt-2 flex items-center gap-2 font-pixel text-[10px] tracking-[0.2em] text-muted-foreground">
        <span className="inline-block size-1.5 bg-burgundy" />{label}
      </div>
    </div>
  );
}

function Colon() {
  return <div className="blink self-start pt-[1vh] font-digit text-[clamp(3rem,7vw,6rem)] leading-none text-burgundy lg:text-[11vh]">:</div>;
}

function Parallax({ depth, children, className = "" }: { depth: number; children: ReactNode; className?: string }) {
  return (
    <div className={className} style={{ transform: `translate(calc(var(--mx,0) * ${depth}px), calc(var(--my,0) * ${depth}px))`, transition: "transform .45s cubic-bezier(.2,.7,.2,1)" }}>
      {children}
    </div>
  );
}

function Index() {
  const now = useNow();
  const { d, h, m, s, complete } = countdownParts(now);
  const root = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(2));
      el.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(2));
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    el.querySelectorAll(".entrance").forEach((item) => { item.classList.add("entrance-ready"); observer.observe(item); });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className="pixel-grid relative min-h-screen overflow-hidden bg-background text-foreground lg:h-screen">
      {/* corner registration marks */}
      {["left-3 top-3", "right-3 top-3", "left-3 bottom-3", "right-3 bottom-3"].map((c) => (
        <span key={c} className={`absolute ${c} size-2 bg-foreground`} aria-hidden />
      ))}

      <div className="relative mx-auto flex min-h-screen max-w-[1600px] flex-col px-5 py-6 sm:px-10 lg:h-screen lg:py-7">
        {/* top bar */}
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <div className="flex items-baseline gap-3">
              <span className="font-pixel text-xl font-bold tracking-tight sm:text-2xl">AYANN</span>
            </div>
            <p className="mt-1 font-pixel text-[9px] tracking-[0.3em] text-muted-foreground">GOOD THINGS TAKE TIME</p>
          </div>
          <div className="flex items-center gap-2 border border-foreground px-3 py-2 font-pixel text-[9px] tracking-widest sm:text-[10px]">
            <span className="blink inline-block size-2 bg-burgundy" />
            <span className="hidden sm:inline">CURRENTLY WORKING AROUND THE CLOCK</span>
            <span className="sm:hidden">AROUND THE CLOCK</span>
          </div>
        </header>

        {/* main composition */}
        <main className="relative grid flex-1 grid-cols-1 gap-8 pt-8 lg:grid-cols-12 lg:gap-6 lg:pt-4">
          {/* left: headline + countdown */}
          <section className="entrance relative z-10 min-w-0 flex flex-col justify-between lg:col-span-7">
            <h1 className="leading-[0.85]">
              <span className="block font-pixel text-[clamp(2.6rem,10vw,5rem)] font-bold tracking-tight lg:text-[clamp(3rem,8.5vh,6.5rem)]">GOOD THINGS</span>
              <span className="flex items-end gap-4">
                <span className="font-serif text-[clamp(3.4rem,13vw,7rem)] italic leading-[0.8] text-burgundy lg:text-[clamp(4rem,12vh,9rem)]">take</span>
                <span className="font-pixel text-[clamp(2.6rem,10vw,5rem)] font-bold tracking-tight lg:text-[clamp(3rem,8.5vh,6.5rem)]">TIME.</span>
              </span>
            </h1>

            <div className="mt-8 lg:mt-0">
              <div className="mb-3 flex items-center gap-3 font-pixel text-[10px] tracking-[0.25em]">
                <span className="bg-foreground px-2 py-1 text-background">T-MINUS</span>
                <span className="h-px flex-1 bg-foreground/30" />
                <span className="font-serif text-sm italic tracking-normal text-muted-foreground">{launchConfig.confirmed ? "13 · I · MMXXVII · IST" : "LAUNCH DATE TO BE CONFIRMED"}</span>
              </div>
              {complete ? <p role="status" className="font-serif text-5xl italic text-burgundy">The time has come.</p> : <div className="flex items-start gap-1 sm:gap-3" aria-live="off">
                <Digits value={d} label="DAYS" />
                <Colon />
                <Digits value={h} label="HRS" />
                <Colon />
                <Digits value={m} label="MIN" />
                <Colon />
                <div className="min-w-0 flex-1 text-burgundy"><Digits value={s} label="SEC" /></div>
              </div>}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6 lg:mt-0">
              <div>
                <WaitlistModal><button
                  type="button"
                  className="pixel-button group relative bg-foreground px-7 py-4 font-pixel text-base font-bold tracking-widest text-background shadow-[6px_6px_0_0_var(--burgundy)] transition-[transform,box-shadow] duration-75 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--burgundy)] active:translate-x-1.5 active:translate-y-1.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
                >
                  <span className="mr-3 inline-block group-hover:blink">▶</span>I HAVE TIME.
                </button></WaitlistModal>
                <p className="mt-3 font-serif text-base italic text-muted-foreground">
                  Join the launch waitlist.
                </p>
              </div>
              <p className="max-w-[16rem] font-pixel text-[9px] leading-relaxed tracking-widest text-muted-foreground">
                AYANN · GOOD THINGS TAKE TIME
              </p>
            </div>
          </section>

          {/* right: watch */}
          <section className="entrance relative flex min-h-[70vh] items-center justify-center lg:col-span-5 lg:min-h-0" aria-label="Watch illustration">
            <div className="absolute inset-x-6 top-6 bottom-6 border border-foreground/15 lg:inset-x-2" aria-hidden />
            <span className="absolute left-0 top-10 font-pixel text-[9px] tracking-[0.3em] text-muted-foreground [writing-mode:vertical-rl]">FIG. 01 — THE TIMEKEEPER</span>

            <Parallax depth={10} className="relative h-[62vh] max-h-[640px] aspect-[3/4] lg:h-[74vh]">
              <Watch />
            </Parallax>

            <Parallax depth={-22} className="absolute right-2 top-[8%] size-16 sm:size-20">
              <svg viewBox="0 0 16 16" className="size-full"><Gear x={0} y={0} size={16} /></svg>
            </Parallax>
            <Parallax depth={-14} className="absolute left-4 top-[30%] size-10">
              <svg viewBox="0 0 16 16" className="size-full"><Gear x={0} y={0} size={16} className="gear-rev" tone="fill-burgundy" /></svg>
            </Parallax>
            <Parallax depth={-30} className="absolute bottom-[22%] right-0 size-12">
              <svg viewBox="0 0 16 16" className="size-full"><Gear x={0} y={0} size={16} tone="fill-foreground/40" /></svg>
            </Parallax>
            {/* loose screws / jewels */}
            <Parallax depth={18} className="absolute left-[18%] bottom-[14%] flex gap-2" >
              <span className="size-2 bg-burgundy" /><span className="size-1.5 bg-foreground" /><span className="size-2 bg-foreground/60" />
            </Parallax>

            <div className="absolute bottom-2 left-2 w-36 sm:w-44">
              <Artisan />
              <p className="mt-1 font-pixel text-[8px] tracking-widest text-muted-foreground">
                M. ARTISAN · ON SHIFT<span className="blink">_</span>
              </p>
            </div>
          </section>
        </main>

        {/* ticker */}
        <footer className="relative mt-8 overflow-hidden border-y border-foreground py-2 lg:mt-5">
          <div className="marquee flex w-max gap-10 whitespace-nowrap font-pixel text-[10px] tracking-[0.3em]">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-10" aria-hidden={k === 1}>
                <span>TICK</span><span className="font-serif text-sm italic tracking-normal text-burgundy">tock</span>
                <span>LOADING PATIENCE ████████░░</span><span>NO RUSH. NO SHORTCUTS.</span>
                <span className="font-serif text-sm italic tracking-normal text-burgundy">made slowly, by hand</span>
                <span>PRESS START TO WAIT</span><span>✦</span>
              </div>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
}
