'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * A pen nib for a cursor, with a small handwritten label when it is over something you can use
 * (elements with data-cursor="open", "drag me"…). Fine pointers only; off with reduced motion.
 */
export function WowCursor() {
  const nib = useRef<HTMLDivElement>(null), [label, setLabel] = useState(''), [on, setOn] = useState(false);
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setOn(true); document.documentElement.classList.add('wow-cursor');
    let x = 0, y = 0, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = (e.target as Element | null)?.closest<HTMLElement>('[data-cursor]');
      const text = (e.target as Element | null)?.closest('p, h1, h2, h3, li, .lede');
      setLabel(t?.dataset.cursor ?? (text ? 'select to underline' : ''));
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (nib.current) nib.current.style.transform = `translate(${x}px,${y}px)`; });
    };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); document.documentElement.classList.remove('wow-cursor'); };
  }, []);
  if (!on) return null;
  return (
    <div className="nib" ref={nib} aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 26 26"><path d="M2 2 L9 22 L13 13 L22 9 Z" fill="var(--ink)" stroke="var(--paper)" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="9.5" cy="9.5" r="1.6" fill="var(--pen)" /></svg>
      <span className={label ? 'on' : ''}>{label}</span>
    </div>
  );
}
