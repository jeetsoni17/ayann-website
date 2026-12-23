import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { countdownParts, launchDateLabel } from "@/lib/launch";
import { ATELIER_W } from "@/components/watch/atelier-art";
import { HammerArtisan } from "@/components/watch/hammer-artisan";
import { Atelier, HeroWatch } from "@/components/watch/hero-watch";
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

function Digits({ value, label }: { value: number; label: string }) {
  const v = String(value).padStart(value > 99 ? 3 : 2, "0");
  return (
    <div className="flex min-w-0 flex-col">
      <div className="relative font-digit leading-[0.78] text-[clamp(3rem,17vw,10rem)] lg:text-[clamp(4rem,min(9vw,13vh),9rem)]">
        <span className="absolute inset-0 select-none text-foreground/[0.07]" aria-hidden>{"8".repeat(v.length)}</span>
        <span key={v} className="digit-enter relative inline-block tabular-nums">{v}</span>
      </div>
      <div className="mt-2 flex items-center gap-2 font-pixel text-[10px] tracking-wider text-muted-foreground">
        <span className="inline-block size-1.5 bg-burgundy" />{label}
      </div>
    </div>
  );
}

function Colon() {
  return <div aria-hidden className="blink self-start font-digit text-[clamp(3rem,17vw,10rem)] leading-[0.78] text-burgundy lg:text-[clamp(4rem,min(9vw,13vh),9rem)]">:</div>;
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
    <div ref={root} className="pixel-grid relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* corner emblems */}
      {["left-2 top-2", "right-2 top-2", "left-2 bottom-2", "right-2 bottom-2"].map((c) => (
        <img key={c} src="/ayann-emblem.svg" alt="" className={`absolute ${c} w-[15px] sm:w-5`} />
      ))}

      <div className="relative mx-auto flex min-h-screen max-w-[1600px] flex-col px-5 pt-6 pb-9 sm:px-10 sm:pb-6 lg:py-7">
        {/* top bar */}
        <header className="relative flex flex-col items-center gap-3 text-center">
          <div className="min-w-0">
            <div className="flex justify-center">
              <span className="font-pixel text-3xl font-bold tracking-tight sm:text-4xl">AYANN</span>
            </div>
            <p lang="hi" className="brand-hindi mt-1 hidden sm:flex">अयन</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 lg:absolute lg:right-0 lg:top-1 border border-foreground px-3 py-2 font-pixel text-[10px] tracking-widest">
            <span className="blink inline-block size-2 bg-burgundy" />
            <span>CURRENTLY WORKING AROUND THE CLOCK</span>
          </div>
        </header>

        {/* main composition */}
        <main className="relative grid flex-1 grid-cols-1 gap-8 pt-8 lg:grid-cols-12 lg:gap-6 lg:pt-4">
          {/* left: headline and waitlist */}
          <section className="entrance relative z-10 min-w-0 flex flex-col justify-center gap-6 lg:gap-[9vh] lg:col-span-6">
            <h1 className="leading-[0.85]">
              <span className="block font-pixel text-[clamp(1.75rem,9vw,5rem)] font-bold tracking-tight lg:text-[clamp(3rem,min(5.2vw,9vh),6.5rem)]">GOOD THINGS</span>
              <span className="flex items-end gap-4">
                <span className="font-serif text-[clamp(2.75rem,13vw,7rem)] italic leading-[0.8] text-burgundy lg:text-[clamp(4rem,12vh,9rem)]">take</span>
                <span className="font-pixel text-[clamp(1.75rem,9vw,5rem)] font-bold tracking-tight lg:text-[clamp(3rem,min(5.2vw,9vh),6.5rem)]">TIME.</span>
              </span>
            </h1>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6 lg:mt-0">
              <div>
                <WaitlistModal><button
                  type="button"
                  className="pixel-button group relative inline-flex items-center gap-3 whitespace-nowrap bg-foreground px-4 py-4 font-pixel text-xs font-bold tracking-wider min-[370px]:text-sm sm:px-6 sm:text-base text-background shadow-[6px_6px_0_0_var(--burgundy)] transition-[transform,box-shadow] duration-75 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--burgundy)] active:translate-x-1.5 active:translate-y-1.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
                >
                  JOIN THE WAITLIST
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">
                    <path d="M1 8h12V6h-2V4H9V2h3v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H9v-2h2v-2h2v-2H1z" />
                  </svg>
                </button></WaitlistModal>
                <p className="mt-3 font-serif text-base italic text-muted-foreground">
                  Get an email when we launch.
                </p>
              </div>
              <p className="hidden sm:block max-w-[16rem] font-pixel text-[9px] leading-relaxed tracking-widest text-muted-foreground">
                AYANN · GOOD THINGS TAKE TIME
              </p>
            </div>
          </section>

          {/* right: watch and countdown */}
          <section className="entrance flex min-w-0 flex-col justify-center lg:col-span-6" aria-label="Watch and launch countdown">
            <div className="relative min-h-[min(110vw,580px)] flex-1 lg:min-h-[300px] lg:max-h-[680px]">
              <div className="absolute inset-x-6 top-6 bottom-6 border border-foreground/15 lg:inset-x-2" aria-hidden />
              <span className="absolute left-0 top-10 hidden sm:block font-pixel text-[9px] tracking-[0.3em] text-muted-foreground [writing-mode:vertical-rl]">FIG. 01 — THE TIMEKEEPER</span>

              <Parallax depth={10} className="absolute inset-x-0 inset-y-3 pixelated">
                <HeroWatch>
                  <div className="absolute top-2 right-0">
                    <Atelier className="-scale-x-100" />
                  </div>
                  <div className="absolute bottom-2 left-0" style={{ width: `calc(${ATELIER_W} * var(--px, 1px))` }}>
                    <HammerArtisan />
                    <p className="mt-1 whitespace-nowrap font-pixel text-[9px] tracking-widest text-muted-foreground">
                      <span className="hidden xl:inline">M. ARTISAN · </span>ON SHIFT<span className="blink">_</span>
                    </p>
                  </div>
                </HeroWatch>
              </Parallax>

              <Parallax depth={-14} className="absolute left-1 top-[26%] size-7 sm:left-8 sm:top-[20%] sm:size-10">
                <svg viewBox="0 0 16 16" className="size-full"><Gear x={0} y={0} size={16} className="gear-rev" tone="fill-burgundy" /></svg>
              </Parallax>
              <Parallax depth={-30} className="absolute bottom-[22%] right-0 size-8 sm:size-14">
                <svg viewBox="0 0 16 16" className="size-full"><Gear x={0} y={0} size={16} tone="fill-foreground" /></svg>
              </Parallax>
            </div>
            <div className="mt-2 w-full">
              <div className="mb-3 flex items-center gap-3 font-pixel text-[10px] tracking-[0.25em]">
                <span className="bg-foreground px-2 py-1 text-background">T-MINUS</span>
                <span className="h-px flex-1 bg-foreground/30" />
                <span className="font-serif text-sm italic tracking-normal text-muted-foreground">{launchDateLabel}</span>
              </div>
              {complete ? <p role="status" className="font-serif text-5xl italic text-burgundy">The time has come.</p> : <div className="flex items-start justify-between" aria-live="off">
                <Digits value={d} label="DAYS" />
                <Colon />
                <Digits value={h} label="HRS" />
                <Colon />
                <Digits value={m} label="MIN" />
                <Colon />
                <div className="min-w-0 text-burgundy"><Digits value={s} label="SEC" /></div>
              </div>}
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
