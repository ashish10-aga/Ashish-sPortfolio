'use client';
import { useEffect, useRef } from 'react';

/** The red margin line down the left of the page, drawn in pencil as you read; it shows how far down you are. */
export function Margin() {
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const set = () => { raf = 0; const h = document.documentElement.scrollHeight - innerHeight; if (line.current) line.current.style.transform = `scaleY(${h > 0 ? scrollY / h : 0})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(set); };
    set(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return <div className="margin-rail" aria-hidden="true"><div ref={line} className="margin-ink" /></div>;
}
