'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { fx, live } from '@/lib/live';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';
import { getLenis } from '@/lib/scroll';

/** Doors + chip-stack loader + sound choice. The click satisfies the browser's audio rule. */
export function Gate() {
  const [n, setN] = useState(0), [ready, setReady] = useState(false), [gone, setGone] = useState(false);
  const entered = useHouse((s) => s.entered), reduced = useHouse((s) => s.reduced);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = { v: 0 };
    gsap.to(o, { v: 100, duration: reduced ? 0.2 : 1.4, ease: 'power1.inOut', onUpdate: () => setN(Math.round(o.v)), onComplete: () => setReady(true) });
  }, [reduced]);
  useEffect(() => { if (entered && !root.current?.dataset.run) { /* entered via ?at= */ live.gate = 1; live.signT = 0; setGone(true); } }, [entered]);
  const enter = (sound: boolean) => {
    audio.init(sound); useHouse.setState({ sound }); audio.chip();
    const d = reduced ? 0.4 : 1.6, tl = gsap.timeline({ onComplete: () => { setGone(true); useHouse.setState({ entered: true }); } });
    root.current!.dataset.run = '1';
    tl.to('.gate-center', { opacity: 0, duration: 0.3 });
    if (reduced) { tl.to('.gate', { opacity: 0, duration: 0.4 }, 0.1); live.gate = 1; }
    else {
      tl.to('.door-l', { xPercent: -100, duration: d, ease: 'power3.inOut' }, 0.2).to('.door-r', { xPercent: 100, duration: d, ease: 'power3.inOut' }, 0.2);
      tl.to(live, { gate: 1, duration: 1.9, ease: 'power3.inOut' }, 0.2);
    }
    tl.add(() => { live.signT = 0; getLenis()?.start(); document.documentElement.classList.remove('locked'); useHouse.getState().award('gate', 25, 'welcome bonus'); if (useHouse.getState().view === 'play') fx.startPlay(); }, reduced ? 0.4 : 1.6);
  };
  if (gone) return null;
  return (
    <div className="gate" ref={root} role="dialog" aria-label="Enter The House">
      <div className="door door-l" /><div className="door door-r" />
      <div className="gate-center">
        <div className="chipstack" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ opacity: n >= (i + 1) * 10 ? 1 : 0.12, transform: `translateY(${-i * 7}px)` }} />)}</div>
        <p className="gate-title">THE HOUSE</p>
        <p className="gate-count" aria-live="polite">{ready ? 'The doors are open.' : `${n}`}</p>
        <div className="gate-btns" style={{ opacity: ready ? 1 : 0, pointerEvents: ready ? 'auto' : 'none' }}>
          <button className="btn rose" onClick={() => enter(true)} data-cursor="ENTER">Enter with sound</button>
          <button className="btn ghost" onClick={() => enter(false)} data-cursor="ENTER">Enter silently</button>
        </div>
      </div>
    </div>
  );
}
