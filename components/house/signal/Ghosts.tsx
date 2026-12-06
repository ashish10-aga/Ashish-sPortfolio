'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const WHO = [{ n: 'recruiter_41', c: '#7AA2FF' }, { n: 'lead.eng', c: '#59E0C0' }, { n: 'founder@seed', c: '#FF5B2E' }];
const LIFETIME_MS = 9000;
/**
 * Three ghost cursors that briefly suggest other people browsing, right after the intro.
 * They stay in the hero, leave on their own after a few seconds or as soon as you scroll,
 * never follow or touch your real pointer, and never take clicks.
 */
export function Ghosts({ active }: { active: boolean }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]), [gone, setGone] = useState(false);
  useEffect(() => {
    if (!active || gone || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer:coarse)').matches) return;
    let alive = true; const els = refs.current.filter(Boolean) as HTMLDivElement[];
    const leave = () => { if (!alive) return; alive = false; gsap.to(els, { opacity: 0, duration: 0.6, onComplete: () => setGone(true) }); };
    els.forEach((el, i) => {
      gsap.set(el, { x: innerWidth * (0.45 + Math.random() * 0.4), y: innerHeight * (0.35 + Math.random() * 0.45), opacity: 0 });
      const hop = () => { if (!alive) return; gsap.to(el, { x: innerWidth * (0.42 + Math.random() * 0.48), y: innerHeight * (0.3 + Math.random() * 0.55), opacity: 0.8, duration: 1.6 + Math.random() * 1.4, ease: 'power3.inOut', onComplete: () => gsap.delayedCall(0.5 + Math.random() * 1.5, hop) }); };
      gsap.delayedCall(0.4 + i * 0.7, hop);
    });
    const timer = setTimeout(leave, LIFETIME_MS), sc = () => { if (scrollY > innerHeight * 0.4) leave(); };
    addEventListener('scroll', sc, { passive: true });
    return () => { alive = false; clearTimeout(timer); removeEventListener('scroll', sc); gsap.killTweensOf(els); };
  }, [active, gone]);
  if (gone) return null;
  return (<div className="sg-ghosts" aria-hidden="true">{WHO.map((w, i) => (
    <div key={w.n} className="ghost" ref={(r) => { refs.current[i] = r; }} style={{ ['--c' as string]: w.c, opacity: 0 }}>
      <svg width="18" height="22" viewBox="0 0 18 22"><path d="M1 1l14 9-6.2 1.6L6 18z" fill={w.c} stroke="#06070A" strokeWidth="1.2" /></svg><span className="gtag">{w.n}</span>
    </div>))}</div>);
}
