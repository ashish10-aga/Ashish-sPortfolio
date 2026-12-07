'use client';
import { useEffect, useRef } from 'react';

/**
 * A pen-nib pointer that follows the mouse. No text: over something you can click or drag
 * it tips forward and grows a little. Fine pointers only; off with reduced motion.
 */
export function WowCursor() {
  const nib = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const n = nib.current; if (!n) return;
    n.hidden = false; document.documentElement.classList.add('wow-cursor');
    let x = -100, y = -100, raf = 0, hot = false;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      hot = !!(e.target as Element | null)?.closest('a, button, [role="button"], [data-cursor], input, textarea, canvas');
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; n.style.transform = `translate(${x}px,${y}px)`; n.classList.toggle('hot', hot); });
    };
    const down = () => n.classList.add('press'), up = () => n.classList.remove('press');
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); document.documentElement.classList.remove('wow-cursor'); };
  }, []);
  return (
    <div className="nib" ref={nib} aria-hidden="true" hidden>
      <svg width="28" height="28" viewBox="0 0 26 26"><path d="M2 2 L9 22 L13 13 L22 9 Z" fill="var(--ink)" stroke="var(--paper)" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="9.5" cy="9.5" r="1.6" fill="var(--pen)" /></svg>
    </div>
  );
}
