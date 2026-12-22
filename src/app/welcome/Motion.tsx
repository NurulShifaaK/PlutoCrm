"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";

/** Adds the "in" class once the element scrolls into view (used for reveal animations). */
export function Reveal({ children, className = "", delay = 0, as = "div", scale = false }: { children: ReactNode; className?: string; delay?: number; as?: "div" | "section" | "span"; scale?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Tag = as as "div";
  return (
    <Tag ref={ref as React.RefObject<HTMLDivElement>} className={`${scale ? "lp-scale" : "lp-reveal"} ${inView ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Splits text into words that slide up one after another. Words after `fadeFrom` get the soft fading look. */
export function Words({ text, start = 0, step = 80, fadeFrom, light = false }: { text: string; start?: number; step?: number; fadeFrom?: number; light?: boolean }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="lp-word">
          <span className={fadeFrom !== undefined && i >= fadeFrom ? (light ? "lp-fadeword-ink" : "lp-fadeword") : ""} style={{ "--d": `${start + i * step}ms` } as CSSProperties}>{w}&nbsp;</span>
        </span>
      ))}
    </>
  );
}

/** Counts up to a number when visible. */
export function Counter({ to, prefix = "", suffix = "", duration = 1800, indian = true }: { to: number; prefix?: string; suffix?: string; duration?: number; indian?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, duration]);
  return <span ref={ref}>{prefix}{v.toLocaleString(indian ? "en-IN" : "en-US")}{suffix}</span>;
}

/** Card that tilts slightly toward the mouse. */
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(e: React.MouseEvent) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${x * 8}deg`);
    el.style.setProperty("--rx", `${-y * 8}deg`);
  }
  function leave() { ref.current?.style.setProperty("--ry", "0deg"); ref.current?.style.setProperty("--rx", "0deg"); }
  return <div ref={ref} onMouseMove={move} onMouseLeave={leave} className={`lp-tilt ${className}`}>{children}</div>;
}

/** Word that rotates through a list (e.g. "distributors" → "FMCG brands" → …). */
export function RotatingWord({ words, interval = 2200, className = "" }: { words: string[]; interval?: number; className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % words.length), interval); return () => clearInterval(t); }, [words.length, interval]);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
  return (
    <span className={`lp-rot ${className}`}>
      <span className="invisible" style={{ position: "static", transform: "none", opacity: 0 }}>{longest}</span>
      {words.map((w, k) => <span key={w} className={k === i ? "on" : k === (i - 1 + words.length) % words.length ? "off" : ""}>{w}</span>)}
    </span>
  );
}

export type Slide = { kicker: string; line1: string; line2: string; text: string; visual: ReactNode };

/** Big hero card with auto-playing slides, story-style progress bars and word-by-word headlines. */
export function HeroSlider({ slides, interval = 6000 }: { slides: Slide[]; interval?: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 60); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % slides.length), interval);
    return () => clearTimeout(t);
  }, [i, paused, interval, slides.length]);

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative min-h-[560px] md:min-h-[520px]">
        {slides.map((s, k) => {
          const on = k === i && mounted;
          return (
            <div key={k} aria-hidden={k !== i} className={`absolute inset-0 grid lg:grid-cols-[1.05fr_1fr] gap-8 items-center transition-opacity duration-700 ${k === i ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}>
              <div className={on ? "in" : ""}>
                <div className="lp-word"><span className="text-white/70 text-sm font-medium tracking-wide" style={{ "--d": "0ms" } as CSSProperties}>{s.kicker}</span></div>
                <h1 className="text-white font-semibold uppercase tracking-tight leading-[0.98] text-[40px] sm:text-[54px] md:text-[64px] xl:text-[76px] mt-4">
                  <span className="block"><Words text={s.line1} start={120} /></span>
                  <span className="block"><Words text={s.line2} start={120 + s.line1.split(" ").length * 80} fadeFrom={Math.max(1, s.line2.split(" ").length - 1)} /></span>
                </h1>
                <div className="lp-word mt-6 max-w-lg"><span className="text-white/80 text-base md:text-lg whitespace-normal" style={{ "--d": "650ms" } as CSSProperties}>{s.text}</span></div>
              </div>
              <div className={`hidden lg:block ${on ? "in" : ""} transition-all duration-1000 ${on ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-8 scale-95"}`} style={{ transitionDelay: on ? "250ms" : "0ms" }}>
                {s.visual}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 mt-6 max-w-md">
        {slides.map((s, k) => (
          <button key={k} onClick={() => setI(k)} aria-label={`Show slide ${k + 1}`} className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
            <span key={`${i}-${k}`} className="block h-full bg-white rounded-full" style={{ width: k < i ? "100%" : k > i ? "0%" : undefined, animation: k === i ? `lp-progress ${interval}ms linear forwards` : undefined, animationPlayState: paused ? "paused" : "running" }} />
          </button>
        ))}
      </div>
      <style>{`@keyframes lp-progress { from { width: 0% } to { width: 100% } }`}</style>
    </div>
  );
}

/** Rotating live-activity ticker used inside the hero visuals. */
export function Ticker({ items }: { items: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % items.length), 2400); return () => clearInterval(t); }, [items.length]);
  return (
    <div className="relative h-5 overflow-hidden">
      {items.map((t, k) => (
        <div key={k} className="absolute inset-0 text-[12px] truncate transition-all duration-500" style={{ transform: `translateY(${k === i ? 0 : k === (i - 1 + items.length) % items.length ? -100 : 100}%)`, opacity: k === i ? 1 : 0 }}>{t}</div>
      ))}
    </div>
  );
}

export type PhotoSlide = { img: string; pos?: string; kicker: string; line1: string; line2: string; text: string; card?: ReactNode };

/** Full-bleed photo slides (like the reference): photo slowly zooms, words rise in, last word fades. */
export function PhotoHero({ slides, interval = 6500, children }: { slides: PhotoSlide[]; interval?: number; children?: ReactNode }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 60); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % slides.length), interval);
    return () => clearTimeout(t);
  }, [i, paused, interval, slides.length]);
  return (
    <div className="absolute inset-0" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {slides.map((s, k) => (
        <div key={k} className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${k === i ? "opacity-100" : "opacity-0"}`} aria-hidden={k !== i}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={k === i ? `on-${i}` : `off-${k}`} src={s.img} alt="" loading={k === 0 ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full object-cover ${k === i ? "lp-kb" : ""}`} style={{ objectPosition: s.pos || "center" }} />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-[#06122e]/90 via-[#0b1f55]/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06122e]/80 via-transparent to-[#06122e]/30" />
      <div className="relative z-10 h-full flex flex-col">
        {children}
        <div className="flex-1 grid lg:grid-cols-[1.2fr_1fr] gap-8 items-end px-6 md:px-12 pb-10">
          <div className="relative min-h-[330px] md:min-h-[360px]">
            {slides.map((s, k) => {
              const on = k === i && mounted;
              return (
                <div key={k} className={`absolute inset-x-0 bottom-0 ${on ? "in" : ""} ${k === i ? "" : "pointer-events-none"}`}>
                  <div className="lp-word"><span className="text-white/80 text-sm font-medium tracking-wide" style={{ "--d": "0ms" } as CSSProperties}>{s.kicker}</span></div>
                  <h1 className="text-white font-semibold uppercase tracking-tight leading-[0.95] text-[40px] sm:text-[56px] md:text-[70px] xl:text-[84px] mt-3">
                    <span className="block"><Words text={s.line1} start={120} /></span>
                    <span className="block"><Words text={s.line2} start={120 + s.line1.split(" ").length * 80} fadeFrom={Math.max(1, s.line2.split(" ").length - 1)} /></span>
                  </h1>
                  <div className="lp-word mt-5 max-w-lg"><span className="text-white/85 text-base md:text-lg whitespace-normal" style={{ "--d": "700ms" } as CSSProperties}>{s.text}</span></div>
                </div>
              );
            })}
          </div>
          <div className="hidden lg:flex justify-end relative min-h-[200px]">
            {slides.map((s, k) => (
              <div key={k} className={`absolute bottom-0 right-0 transition-all duration-700 ${k === i && mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"}`} style={{ transitionDelay: k === i ? "600ms" : "0ms" }}>{s.card}</div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 px-6 md:px-12 pb-8">
          <div className="flex gap-2 w-full max-w-sm">
            {slides.map((_, k) => (
              <button key={k} onClick={() => setI(k)} aria-label={`Show slide ${k + 1}`} className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                <span key={`${i}-${k}`} className="block h-full bg-white rounded-full" style={{ width: k < i ? "100%" : k > i ? "0%" : undefined, animation: k === i ? `lp-progress ${interval}ms linear forwards` : undefined, animationPlayState: paused ? "paused" : "running" }} />
              </button>
            ))}
          </div>
          <span className="text-white/70 text-sm tabular-nums whitespace-nowrap">0{i + 1} / 0{slides.length}</span>
        </div>
      </div>
      <style>{`@keyframes lp-progress { from { width: 0% } to { width: 100% } }`}</style>
    </div>
  );
}

/** Image that "opens up" from a smaller rounded window when scrolled into view. */
export function ClipImage({ src, alt, className = "", pos }: { src: string; alt: string; className?: string; pos?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`lp-clip overflow-hidden ${inView ? "in" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover transition-transform duration-[1600ms] ${inView ? "scale-100" : "scale-125"}`} style={{ objectPosition: pos || "center" }} />
    </div>
  );
}
