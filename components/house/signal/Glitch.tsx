'use client';
import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/** Heading glitch: a short RGB-split slice on hover. Never on body copy. */
export function Glitch({ text, as: Tag = 'span', className = '' }: { text: string; as?: ElementType; className?: string }) {
  const [on, setOn] = useState(false), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  // Hover only: the glitch answers the visitor, it never fires on its own.
  const fire = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; setOn(true); clearTimeout(t.current); t.current = setTimeout(() => setOn(false), 420); };
  return <Tag className={`gl ${on ? 'on' : ''} ${className}`} data-t={text} onMouseEnter={fire}>{text}</Tag>;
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
  useEffect(() => { run(); return () => cancelAnimationFrame(raf.current); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className={className} onMouseEnter={run} aria-label={text}>{out}{children}</span>;
}
