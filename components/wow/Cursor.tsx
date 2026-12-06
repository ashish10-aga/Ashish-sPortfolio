'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * A soft cursor: a dot, a lagging ring and a short fading trail.
 * Elements with data-cursor="DRAG" (or OPEN, PLAY…) make the ring grow and show that word.
 * Only on devices with a fine pointer, and never with reduced motion.
 */
export function WowCursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const [label, setLabel] = useState(''), [on, setOn] = useState(false);

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setOn(true); document.documentElement.classList.add('wow-cursor');
    const c = cv.current!, g = c.getContext('2d')!;
    const pts: { x: number; y: number; t: number }[] = [];
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, raf = 0, dpr = Math.min(2, devicePixelRatio);
    const size = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; };
    size();
    const move = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY; pts.push({ x: mx, y: my, t: performance.now() });
      const t = (e.target as Element | null)?.closest<HTMLElement>('[data-cursor]');
      setLabel(t?.dataset.cursor ?? '');
    };
    const tick = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      if (dot.current) dot.current.style.transform = `translate(${mx}px,${my}px)`;
      if (ring.current) ring.current.style.transform = `translate(${rx}px,${ry}px)`;
      const now = performance.now();
      while (pts.length && now - pts[0].t > 260) pts.shift();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = 1; i < pts.length; i++) {
        const a = 1 - (now - pts[i].t) / 260;
        g.strokeStyle = `rgba(255,91,46,${a * 0.5})`; g.lineWidth = a * 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true }); addEventListener('resize', size); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('resize', size); document.documentElement.classList.remove('wow-cursor'); };
  }, []);

  if (!on) return <canvas ref={cv} hidden />;
  return (
    <div className="wc" aria-hidden="true">
      <canvas ref={cv} className="wc-trail" />
      <div ref={ring} className={`wc-ring ${label ? 'big' : ''}`}><span>{label}</span></div>
      <div ref={dot} className="wc-dot" />
    </div>
  );
}
