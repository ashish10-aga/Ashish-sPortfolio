'use client';
import { useEffect, useRef, useState } from 'react';
import { live } from '@/lib/live';
import { useHouse } from '@/lib/store';

/** Touch joystick for walking. Drag anywhere else on the scene to look. */
export function Joystick() {
  const mode = useHouse((s) => s.mode), knob = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null);
  const [touch, setTouch] = useState(false);
  useEffect(() => { setTouch(matchMedia('(pointer:coarse)').matches); }, []);
  useEffect(() => {
    const b = base.current; if (!b) return; let id = -1;
    const set = (e: PointerEvent) => { const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / 45), a = Math.atan2(dy, dx); live.joy.x = Math.cos(a) * m; live.joy.y = -Math.sin(a) * m; if (knob.current) knob.current.style.transform = `translate(${Math.cos(a) * m * 40}px,${Math.sin(a) * m * 40}px)`; };
    const down = (e: PointerEvent) => { id = e.pointerId; b.setPointerCapture(id); set(e); e.stopPropagation(); };
    const move = (e: PointerEvent) => { if (e.pointerId === id) set(e); };
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; live.joy.x = live.joy.y = 0; if (knob.current) knob.current.style.transform = 'translate(0,0)'; };
    b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    return () => { b.removeEventListener('pointerdown', down); b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); };
  }, [touch, mode]);
  if (!touch || mode !== 'explore') return null;
  return <div className="joy" ref={base} aria-hidden="true"><div className="joyknob" ref={knob} /></div>;
}
