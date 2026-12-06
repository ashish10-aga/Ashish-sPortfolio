'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import { NAV, STAGE } from '@/content/stage';
import { fx, live } from '@/lib/live';
import { scrollToTrack } from '@/lib/scroll';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';

const PLAY_NAV = [{ label: 'Roulette', k: 0 }, { label: 'Slots', k: 1 }, { label: 'Blackjack', k: 2 }, { label: 'Cashier', k: 3 }];

export function Hud() {
  const { chips, sound, reduced, toast, set, view } = useHouse();
  const play = view === 'play';
  const [shown, setShown] = useState(0), [hide, setHide] = useState(false), [open, setOpen] = useState(false);
  const last = useRef(0), cur = useRef({ v: 0 });
  useEffect(() => { gsap.to(cur.current, { v: chips, duration: 0.9, ease: 'power2.out', onUpdate: () => setShown(Math.round(cur.current.v)) }); }, [chips]);
  useEffect(() => { if (play) return; const f = () => { const y = window.scrollY; setHide(y > last.current + 4 && y > 200 ? true : y < last.current - 4 ? false : hide); last.current = y; }; window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, [hide, play]);
  const goTrack = (t: number) => { setOpen(false); scrollToTrack(t, 0.3); };
  const goSeat = (k: number) => { setOpen(false); if (live.mode === 'explore') fx.sit(k); };
  const active = Math.floor(live.track / 2) * 2;
  const swap = (v: 'portfolio' | 'play') => { audio.set(false); set({ view: v, entered: true, mode: 'tour', seat: -1 }); };
  return (
    <>
      <motion.header className={`hud ${hide ? 'hide' : ''}`} initial={{ y: -70, opacity: 0 }} animate={{ y: hide ? -90 : 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }}>
        <a className="mark" href="#" onClick={(e) => { e.preventDefault(); if (!play) scrollToTrack(0, 0); }}>THE HOUSE</a>
        <nav className={open ? 'open' : ''} aria-label="Primary">
          {play ? PLAY_NAV.map((n) => <button key={n.label} onClick={() => goSeat(n.k)} data-cursor="GO">{n.label}</button>)
            : NAV.map((n) => <button key={n.label} onClick={() => goTrack(n.track)} aria-current={active === n.track ? 'true' : undefined} data-cursor="GO">{n.label}</button>)}
          {play ? <button className="skip" onClick={() => { audio.set(false); set({ view: 'portfolio', entered: false, mode: 'tour', seat: -1 }); }} data-cursor="PORTFOLIO">Portfolio</button>
            : <button className="skip" onClick={() => swap('play')} data-cursor="PLAY">Play the games</button>}
          {!play && <button className="skip" onClick={() => { audio.set(false); set({ view: 'simple', entered: false }); }}>Simple version</button>}
        </nav>
        <div className="tools">
          {play && <div className="chips" aria-live="polite" aria-label={`${chips} chips`}><i className="coin" />{shown.toLocaleString('en-IN')}</div>}
          <button className="icon" aria-pressed={sound} aria-label={sound ? 'Mute sound' : 'Turn sound on'} onClick={() => { audio.init(!sound); audio.set(!sound); set({ sound: !sound }); }}>{sound ? 'Sound on' : 'Sound off'}</button>
          <button className="icon" aria-pressed={reduced} aria-label="Reduce motion" onClick={() => { live.reduced = !reduced; set({ reduced: !reduced }); }}>{reduced ? 'Motion off' : 'Motion on'}</button>
          <button className="menu" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>Menu</button>
        </div>
      </motion.header>
      <div className="toast" role="status">{toast}</div>
      <div id="rail" className="rail" aria-hidden="true" style={{ display: play ? 'none' : undefined }}>{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</div>
    </>
  );
}
void STAGE;
