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
export function Mark({ children, type = 'underline', color = 'var(--pen)', delay = 0, padding = 4, multiline = true, strokeWidth = 2 }: { children: ReactNode; type?: RoughAnnotationType; color?: string; delay?: number; padding?: number; multiline?: boolean; strokeWidth?: number }) {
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
