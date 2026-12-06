'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const WHO = [{ n: 'recruiter_41', c: '#7AA2FF' }, { n: 'arjun.dev', c: '#B58CFF' }, { n: 'founder@seed', c: '#FF5B2E' }, { n: 'lead.eng', c: '#59E0C0' }, { n: 'anon', c: '#E8ECF4' }];
/** Decorative ghost cursors. They drift on their own, never touch the real pointer and never block a click. */
export function Ghosts() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer:coarse)').matches) return;
    let alive = true; const tw: gsap.core.Tween[] = [];
    refs.current.forEach((el, i) => {
      if (!el) return; gsap.set(el, { x: Math.random() * innerWidth, y: Math.random() * innerHeight, opacity: 0 });
      const hop = () => { if (!alive) return; const x = 40 + Math.random() * (innerWidth - 120), y = 70 + Math.random() * (innerHeight - 140);
        const t = gsap.to(el, { x, y, opacity: 0.85, duration: 1.4 + Math.random() * 1.8, ease: 'power3.inOut', onComplete: () => { if (Math.random() < 0.4) { const rp = el.querySelector('.rp') as HTMLElement; gsap.fromTo(rp, { scale: 0.2, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.7 }); } gsap.delayedCall(0.4 + Math.random() * 2.2, hop); } }); tw.push(t); };
      gsap.delayedCall(i * 0.9, hop);
    });
    return () => { alive = false; tw.forEach((t) => t.kill()); gsap.killTweensOf(refs.current); };
  }, []);
  return (<div className="sg-ghosts" aria-hidden="true">{WHO.map((w, i) => (
    <div key={w.n} className="ghost" ref={(r) => { refs.current[i] = r; }} style={{ ['--c' as string]: w.c }}>
      <svg width="18" height="22" viewBox="0 0 18 22"><path d="M1 1l14 9-6.2 1.6L6 18z" fill={w.c} stroke="#06070A" strokeWidth="1.2" /></svg><span className="gtag">{w.n}</span><i className="rp" />
    </div>))}</div>);
}
