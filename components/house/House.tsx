'use client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/bodoni-moda';
import '@fontsource/monoton';
import '@/app/house.css';
import '@/app/glass.css';
import '@/app/signal.css';
import '@fontsource-variable/space-grotesk';
import { initLiquid } from '@/lib/liquid';
import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { TOTAL, TRACKS, STARTS } from '@/lib/tracks';
import { fx, live } from '@/lib/live';
import { setLenis, scrollToTrack } from '@/lib/scroll';
import { hydrateChips, useHouse, type Tier } from '@/lib/store';
import { audio } from '@/lib/audio';
import { Gate } from './ui/Gate';
import { Hud } from './ui/Hud';
import { Overlays } from './ui/Overlays';
import { Cursor } from './ui/Cursor';
import Wow from '@/components/wow/Wow';
import { PlayUI } from './ui/PlayUI';
import { Joystick } from './ui/Joystick';

gsap.registerPlugin(ScrollTrigger);
const Stage = dynamic(() => import('./stage/Stage'), { ssr: false });

function detect(): Tier {
  try { const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return 'none'; } catch { return 'none'; }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return 'high';
}

/** If WebGL fails mid-game, say so and offer the portfolio instead of a blank screen. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? (<div className="nf"><div><h1>3D</h1><p>THE CASINO COULD NOT START ON THIS DEVICE</p><button className="sg-btn pri" onClick={() => useHouse.setState({ view: 'portfolio' })}>Open the portfolio</button></div></div>) : this.props.children; }
}

export default function House({ children }: { children?: ReactNode }) {
  const router = useRouter(), tier = useHouse((s) => s.tier), view = useHouse((s) => s.view);
  const [mounted, setMounted] = useState(false), eggs = useRef(0), pt = useRef({ x: 0, y: 0 });

  // once: detect the device, restore chips, read the URL
  useEffect(() => {
    hydrateChips(); initLiquid();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; live.reduced = reduced;
    useHouse.setState({ tier: detect(), reduced }); setMounted(true);
    const q = new URLSearchParams(location.search), at = q.get('at'); live.snap = q.get('snap') === '1'; live.lite = q.get('lite') === '1'; live.crowd = Number(q.get('crowd') || 1);
    if (q.get('fps') === '1') { const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:999;font:700 13px monospace;color:#9f9;background:#000a;padding:4px 8px;border-radius:6px'; document.body.appendChild(el); let n = 0, t0 = performance.now(); const tk = () => { n++; const t = performance.now(); if (t - t0 > 500) { el.textContent = Math.round((n * 1000) / (t - t0)) + ' fps'; n = 0; t0 = t; } }; gsap.ticker.add(tk); }
    if (live.snap) { const w = window as unknown as { __live: unknown; __fx: unknown }; w.__live = live; w.__fx = fx; }
    const qv = q.get('view'); if (qv === 'simple' || qv === 'portfolio') useHouse.setState({ view: 'portfolio' }); else if (qv === 'play') useHouse.setState({ view: 'play' });
    if (at === 'floor') { const last = sessionStorage.getItem('house-last'); useHouse.setState({ view: last === 'play' ? 'play' : 'portfolio', entered: last === 'play' }); }
  }, []);
  useEffect(() => { try { sessionStorage.setItem('house-last', view); } catch {} }, [view]);

  // the casino engine only exists while you are in the casino
  // Play mode: no scrolling at all. You walk.
  useEffect(() => {
    if (view !== 'play') return;
    live.app = 'play'; live.track = 0; live.trackP = 0; audio.set(useHouse.getState().sound); gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add('locked'); window.scrollTo(0, 0);
    const pm = (e: PointerEvent) => { live.px = (e.clientX / innerWidth) * 2 - 1; live.py = -((e.clientY / innerHeight) * 2 - 1); pt.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('pointermove', pm);
    return () => { window.removeEventListener('pointermove', pm); document.documentElement.classList.remove('locked'); live.mode = 'tour'; live.seat = -1; live.gate = 0; live.signT = -1; useHouse.setState({ mode: 'tour', seat: -1 }); audio.set(false); };
  }, [view]);

  const onOpen = useCallback((id: string) => {
    useHouse.getState().award('open:' + id, 40, 'opened a hand'); audio.chip();
    if (live.reduced) { router.push(`/projects/${id}`); return; }
    const w = document.createElement('div'); w.className = 'wipe'; w.style.clipPath = `circle(0px at ${pt.current.x}px ${pt.current.y}px)`; document.body.appendChild(w);
    gsap.to(w, { clipPath: `circle(150vmax at ${pt.current.x}px ${pt.current.y}px)`, duration: 0.7, ease: 'power3.inOut', onComplete: () => { router.push(`/projects/${id}`); setTimeout(() => w.remove(), 1200); } });
  }, [router]);
  const onEgg = useCallback(() => { eggs.current++; audio.chip(); if (eggs.current >= 3) useHouse.getState().award('egg:ace', 100, 'found the ace'); }, []);

  const casino = view === 'play' && mounted && tier !== 'none';
  // Always-visible way out of the casino, even before the doors open or if 3D is unavailable.
  const leave = useCallback(() => {
    audio.set(false); document.exitPointerLock?.(); document.documentElement.classList.remove('locked');
    useHouse.setState({ view: 'portfolio', entered: false, mode: 'tour', seat: -1 }); window.scrollTo(0, 0);
  }, []);
  return (
    <div className="house-root">
      {view === 'portfolio' && <Wow />}
      {casino && (<>
        <Guard><Stage onOpen={onOpen} onEgg={onEgg} play /></Guard>
        <Overlays onOpen={onOpen} /><PlayUI /><Hud /><Cursor /><Joystick /><Gate />
      </>)}
      {view === 'play' && <button className="back-home" onClick={leave} data-cursor="BACK">← Back to the portfolio</button>}
      {view === 'play' && mounted && tier === 'none' && <p className="back-note">THE HOUSE needs WebGL, which this browser has turned off.</p>}
      {!mounted && <div className="sr-only">{children}</div>}
      <noscript><p style={{ position: 'fixed', top: 0, color: '#fff' }}>This portfolio needs JavaScript for its drawings and 3D. The project write-ups are linked below.</p></noscript>
    </div>
  );
}
