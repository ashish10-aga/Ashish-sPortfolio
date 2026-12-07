'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import rough from 'roughjs';
import { annotate } from 'rough-notation';
import type { RoughAnnotationType } from 'rough-notation/lib/model';

/**
 * The ink layer: every line on the page is drawn as if by hand (roughjs), and drawn in
 * stroke by stroke when it appears. One shared generator; seeds keep shapes stable between renders.
 */
const gen = rough.generator();
const opt = (seed: number, o: Record<string, number | boolean> = {}) => ({ seed, roughness: 1.1, bowing: 1.4, strokeWidth: 2, ...o });
export const paths = (d: ReturnType<typeof gen.line>) => gen.toPaths(d).map((p) => p.d);
export const inkLine = (x1: number, y1: number, x2: number, y2: number, seed = 1, o = {}) => paths(gen.line(x1, y1, x2, y2, opt(seed, o)));
export const inkRect = (x: number, y: number, w: number, h: number, seed = 1, o = {}) => paths(gen.rectangle(x, y, w, h, opt(seed, o)));
export const inkEllipse = (x: number, y: number, w: number, h: number, seed = 1, o = {}) => paths(gen.ellipse(x, y, w, h, opt(seed, { roughness: 1.4, ...o })));
export const inkCurve = (pts: [number, number][], seed = 1, o = {}) => paths(gen.curve(pts, opt(seed, o)));
/** A curved arrow from a to b with a hand-drawn head. */
export function inkArrow(a: [number, number], b: [number, number], seed = 1, bend = 0.25) {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend;
  const ang = Math.atan2(b[1] - my, b[0] - mx), L = 12;
  return [
    ...inkCurve([a, [mx, my], b], seed, { roughness: 0.8 }),
    ...inkLine(b[0], b[1], b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45), seed + 1, { roughness: 0.6 }),
    ...inkLine(b[0], b[1], b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45), seed + 2, { roughness: 0.6 }),
  ];
}

export function useInView<T extends Element>(margin = '0px 0px -15% 0px') {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el); return () => io.disconnect();
  }, [margin]);
  return [ref, seen] as const;
}

/** Paths that draw themselves in order once `on` is true. */
export function Ink({ d, on, delay = 0, speed = 0.5, className = 'ink', width }: { d: string[]; on: boolean; delay?: number; speed?: number; className?: string; width?: number }) {
  return <g className={`${className} ${on ? 'drawn' : ''}`}>{d.map((p, i) => (
    <path key={i} d={p} pathLength={1} strokeWidth={width} style={{ transitionDelay: `${delay + i * speed * 0.35}s`, transitionDuration: `${speed}s` }} />
  ))}</g>;
}

/** A word marked in pen (underline, circle, highlight, box…) when it scrolls into view. */
export function Mark({ children, type = 'underline', color = 'var(--pen)', delay = 0, padding = 4, multiline = true, strokeWidth = 2 }: { children: ReactNode; type?: RoughAnnotationType; color?: string; delay?: number; padding?: number | [number, number]; multiline?: boolean; strokeWidth?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const e = el.current; if (!e) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = getComputedStyle(e).getPropertyValue(color.replace(/var\((--[\w-]+)\)/, '$1')).trim() || color;
    const a = annotate(e, { type, color: c, padding, multiline, strokeWidth, animate: !reduced, animationDuration: 700, iterations: type === 'highlight' ? 1 : 2 });
    let t = 0;
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { t = window.setTimeout(() => a.show(), delay); io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(e);
    return () => { clearTimeout(t); io.disconnect(); a.remove(); };
  }, [type, color, delay, padding, multiline, strokeWidth]);
  return <span ref={el} className={`inkmark inkmark-${type}`}>{children}</span>;
}

/** A static hand-drawn box behind its children (used for buttons and cards). */
export function InkBox({ seed = 3, children, className = '' }: { seed?: number; children: ReactNode; className?: string }) {
  const box = useRef<HTMLSpanElement>(null), [s, setS] = useState<[number, number] | null>(null);
  useEffect(() => {
    const b = box.current; if (!b) return;
    const ro = new ResizeObserver(() => setS([b.offsetWidth, b.offsetHeight])); ro.observe(b); return () => ro.disconnect();
  }, []);
  const d = useMemo(() => (s ? inkRect(2, 2, s[0] - 4, s[1] - 4, seed, { roughness: 1.3, strokeWidth: 1.6 }) : []), [s, seed]);
  return (
    <span ref={box} className={`inkbox ${className}`}>
      {s && <svg className="inkbox-svg" width={s[0]} height={s[1]} aria-hidden="true">{d.map((p, i) => <path key={i} d={p} />)}</svg>}
      {children}
    </span>
  );
}

/* ── scribbles ─────────────────────────────────────────────────────────
   A fast hand underline: it starts with a small hook, wobbles along with uneven pressure,
   overshoots the end, then flicks back over itself for part of the way, like a real pen. */
function prng(seed: number) { let t = seed >>> 0 || 1; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
/** Returns [forward stroke, return stroke] for an underline `w` px long. `amp` scales the wobble. */
export function scribble(w: number, seed = 1, amp = 1): [string, string] {
  const r = prng(seed), A = (1.6 + r() * 1.4) * amp, drift = (r() - 0.5) * 5 * amp, step = Math.max(10, Math.min(26, w / 6));
  const fwd: [number, number][] = [[-4 - r() * 4, -2.5 * amp - r() * 2], [2, 0.5]];
  for (let x = step; x < w; x += step * (0.7 + r() * 0.6)) fwd.push([x, Math.sin(x / (18 + r() * 16)) * A * (0.5 + r()) + (drift * x) / w]);
  const over = 6 + r() * 10; fwd.push([w + over, drift + (r() - 0.3) * 3 * amp]);
  const back: [number, number][] = [[w + over, drift + 1], [w + over - 8, drift + 4 * amp]];
  const len = w * (0.3 + r() * 0.45);
  for (let x = w - step; x > w - len; x -= step * (0.8 + r() * 0.6)) back.push([x, 3.2 * amp + Math.sin(x / 15) * A * 0.7 + (drift * x) / w + (r() - 0.5) * 2]);
  return [smooth(fwd), smooth(back)];
}

/** A word underlined with a scribble, drawn once it scrolls into view. */
export function Scribble({ children, delay = 0, amp = 1, width = 2.6 }: { children: ReactNode; delay?: number; amp?: number; width?: number }) {
  const el = useRef<HTMLSpanElement>(null), [w, setW] = useState(0), [on, setOn] = useState(false);
  useEffect(() => {
    const e = el.current; if (!e) return;
    const ro = new ResizeObserver(() => setW(e.offsetWidth)); ro.observe(e);
    let t = 0;
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { t = window.setTimeout(() => setOn(true), delay); io.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(e);
    return () => { ro.disconnect(); io.disconnect(); clearTimeout(t); };
  }, [delay]);
  const d = useMemo(() => (w ? scribble(w, Math.round(w * 13), amp) : null), [w, amp]);
  return (
    <span ref={el} className={`scrib ${on ? 'on' : ''}`}>
      {children}
      {d && <svg className="scrib-svg" style={{ top: `calc(100% - ${Math.round(10 * amp - 4)}px)` }} width={w + 30} height={24 * amp} viewBox={`-10 ${-10 * amp} ${w + 30} ${24 * amp}`} aria-hidden="true">
        <path d={d[0]} pathLength={1} strokeWidth={width} /><path d={d[1]} pathLength={1} strokeWidth={width * 0.75} className="back" />
      </svg>}
    </span>
  );
}
