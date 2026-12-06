'use client';
import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/** Heading glitch: an RGB-split slice that fires on a slow random timer and on hover. Short, and never on body copy. */
export function Glitch({ text, as: Tag = 'span', className = '' }: { text: string; as?: ElementType; className?: string }) {
  const [on, setOn] = useState(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let alive = true; const fire = () => { if (!alive) return; setOn(true); setTimeout(() => alive && setOn(false), 420); timer.current = setTimeout(fire, 3800 + Math.random() * 6200); };
    timer.current = setTimeout(fire, 1200 + Math.random() * 2500); return () => { alive = false; clearTimeout(timer.current); };
  }, []);
  return <Tag className={`gl ${on ? 'on' : ''} ${className}`} data-t={text} onMouseEnter={() => { setOn(true); setTimeout(() => setOn(false), 420); }}>{text}</Tag>;
}

const CH = '!<>-_\\/[]{}=+*^?#01';
/** Mono label that decrypts when hovered or when it first appears. */
export function Scramble({ text, children, className = '' }: { text: string; children?: ReactNode; className?: string }) {
  const [out, setOut] = useState(text), raf = useRef(0);
  const run = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; cancelAnimationFrame(raf.current); const t0 = performance.now(), dur = 480;
    const tick = () => { const p = Math.min(1, (performance.now() - t0) / dur); setOut(text.split('').map((c, i) => (c === ' ' || i < p * text.length ? c : CH[Math.floor(Math.random() * CH.length)])).join('')); if (p < 1) raf.current = requestAnimationFrame(tick); };
    tick();
  };
  useEffect(() => { run(); return () => cancelAnimationFrame(raf.current); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [text]);
  return <span className={className} onMouseEnter={run} aria-label={text}>{out}{children}</span>;
}
