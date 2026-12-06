'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useHouse } from '@/lib/store';

export function Cursor() {
  const el = useRef<HTMLDivElement>(null), [label, setLabel] = useState<string | null>(null), hover = useHouse((s) => s.hoverLabel);
  const fine = typeof window !== 'undefined' && window.matchMedia('(pointer:fine)').matches;
  useEffect(() => {
    if (!fine || !el.current) return;
    const x = gsap.quickTo(el.current, 'x', { duration: 0.25, ease: 'power3' }), y = gsap.quickTo(el.current, 'y', { duration: 0.25, ease: 'power3' });
    const mv = (e: PointerEvent) => { x(e.clientX); y(e.clientY); const t = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null; setLabel(t?.dataset.cursor ?? null); };
    window.addEventListener('pointermove', mv); return () => window.removeEventListener('pointermove', mv);
  }, [fine]);
  if (!fine) return null;
  const l = label ?? hover;
  return <div ref={el} className={`cursor ${l ? 'big' : ''}`} aria-hidden="true"><span>{l}</span></div>;
}
