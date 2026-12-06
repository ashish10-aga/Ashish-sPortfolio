'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Poster } from './Art';
import { STAGE } from '@/content/stage';

/** Letters swell (variable weight) and lift as the cursor gets close. */
function Headline({ lines }: { lines: string[] }) {
  const root = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = root.current; if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
    const letters = Array.from(h.querySelectorAll<HTMLSpanElement>('.hl-c'));
    let mx = -9999, my = -9999, raf = 0, dirty = true;
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; dirty = true; };
    const tick = () => {
      if (dirty) {
        dirty = false;
        for (const l of letters) {
          const b = l.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - mx, b.top + b.height / 2 - my);
          const k = Math.max(0, 1 - d / 320);
          l.style.fontVariationSettings = `"wght" ${Math.round(300 + 500 * k)}`;
          l.style.transform = `translateY(${(-k * 0.06).toFixed(3)}em)`;
          l.style.color = k > 0.55 ? 'var(--w-accent)' : '';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true }); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return (
    <h1 ref={root} className="hl" aria-label={lines.join(' ')}>
      {lines.map((ln, i) => (
        <span key={ln} className="hl-line" aria-hidden="true">
          {ln.split('').map((ch, j) => <motion.span key={j} className="hl-c" initial={{ y: '110%' }} animate={{ y: '0%' }} transition={{ delay: 0.15 + i * 0.12 + j * 0.03, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>{ch}</motion.span>)}
        </span>
      ))}
    </h1>
  );
}

/** A thing on the desk you can pick up and throw. A tap (not a drag) runs onOpen. */
function Thing({ children, x, y, r, delay, area, onOpen, label, cls = '' }: { children: ReactNode; x: string; y: string; r: number; delay: number; area: React.RefObject<HTMLDivElement | null>; onOpen?: () => void; label: string; cls?: string }) {
  const dragged = useRef(false);
  return (
    <motion.div
      className={`thing ${cls}`} style={{ left: x, top: y }} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : -1} aria-label={label}
      data-cursor={onOpen ? 'DRAG · OPEN' : 'DRAG'}
      drag dragConstraints={area} dragElastic={0.18} dragTransition={{ power: 0.35, timeConstant: 260 }}
      initial={{ opacity: 0, y: -120, rotate: r - 25 }} animate={{ opacity: 1, y: 0, rotate: r }} transition={{ delay, type: 'spring', stiffness: 120, damping: 14 }}
      whileHover={{ scale: 1.04, rotate: r * 0.4 }} whileDrag={{ scale: 1.1, rotate: r + 6, zIndex: 30, boxShadow: '0 40px 80px rgba(0,0,0,.55)' }}
      onDragStart={() => { dragged.current = true; }} onPointerDown={() => { dragged.current = false; }}
      onClick={() => { if (!dragged.current) onOpen?.(); }} onKeyDown={(e) => { if (onOpen && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(); } }}
    >{children}</motion.div>
  );
}

/** A keychain hanging from the top edge. Moving the cursor past it makes it swing (a damped pendulum). */
function Keychain({ onOpen }: { onOpen: () => void }) {
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const b = el.current; if (!b) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let a = 0.25, v = 0, lx = 0, raf = 0;
    const move = (e: PointerEvent) => {
      const r = b.getBoundingClientRect(), near = Math.abs(e.clientX - (r.left + r.width / 2)) < 140 && e.clientY < r.bottom + 60;
      if (near && !reduced) v += (e.clientX - lx) * 0.0016; lx = e.clientX;
    };
    const tick = () => { v += -a * 0.035; v *= 0.975; a += v; b.style.transform = `rotate(${a}rad)`; raf = requestAnimationFrame(tick); };
    addEventListener('pointermove', move, { passive: true }); if (!reduced) raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return (
    <button ref={el} className="key" onClick={onOpen} data-cursor="PLAY" aria-label="Enter THE HOUSE, my 3D casino">
      <span className="key-string" /><span className="key-ring" />
      <span className="key-chip"><b>♠</b><i>THE HOUSE</i></span>
    </button>
  );
}

/** Scratch the grey foil to reveal my email. A button does the same for keyboards. */
function Scratch() {
  const cv = useRef<HTMLCanvasElement>(null), [done, setDone] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr; g.scale(dpr, dpr);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#B9B4AA'); grd.addColorStop(0.5, '#E3DED3'); grd.addColorStop(1, '#A7A296');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5F5A52'; g.font = '600 13px "JetBrains Mono Variable", monospace'; g.textAlign = 'center';
    g.fillText('SCRATCH TO REVEAL', w / 2, h / 2 + 4);
    g.globalCompositeOperation = 'destination-out';
    let down = false, n = 0;
    const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const scratch = (e: PointerEvent) => {
      if (!down) return; const [x, y] = at(e); g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fill();
      if (++n % 12 === 0) { const d = g.getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++; if (clear / (d.length / 64) > 0.45) setDone(true); }
    };
    const dn = (e: PointerEvent) => { down = true; c.setPointerCapture(e.pointerId); scratch(e); }, up = () => { down = false; };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', scratch); c.addEventListener('pointerup', up);
    return () => { c.removeEventListener('pointerdown', dn); c.removeEventListener('pointermove', scratch); c.removeEventListener('pointerup', up); };
  }, []);
  const copy = () => { navigator.clipboard?.writeText(STAGE.email as string); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  return (
    <div className="scratch" data-cursor="SCRATCH">
      <span className="mono s-k">LUCKY CARD · NO PURCHASE NEEDED</span>
      <div className="s-win">
        <div className="s-under"><span className="mono">YOU WIN A CONVERSATION WITH</span><b>{STAGE.email}</b>
          <button className="s-copy" onClick={copy}>{copied ? 'Copied' : 'Copy email'}</button></div>
        <canvas ref={cv} className={done ? 'gone' : ''} aria-hidden="true" />
      </div>
      {!done && <button className="s-reveal mono" onClick={() => setDone(true)}>Reveal without scratching</button>}
    </div>
  );
}

export function Hero({ onOpen, onPlay }: { onOpen: (id: string) => void; onPlay: () => void }) {
  const area = useRef<HTMLDivElement>(null), [spin, setSpin] = useState(false);
  return (
    <section id="top" className="hero">
      <div className="hero-area" ref={area}>
        <Keychain onOpen={onPlay} />
        <Thing area={area} x="6%" y="16%" r={-8} delay={0.9} label="Open THE HOUSE project" onOpen={() => onOpen('the-house')} cls="pol"><Poster id="the-house" /><span className="cap">the house, 2026</span></Thing>
        <Thing area={area} x="74%" y="12%" r={7} delay={1.0} label="Open Career Prediction project" onOpen={() => onOpen('career-path-prediction')} cls="pol"><Poster id="career-path-prediction" /><span className="cap">career ml</span></Thing>
        <Thing area={area} x="80%" y="58%" r={-5} delay={1.1} label="Open PixelPeek project" onOpen={() => onOpen('pixelpeek')} cls="pol sm-hide"><Poster id="pixelpeek" /><span className="cap">pixelpeek</span></Thing>
        <Thing area={area} x="3%" y="56%" r={10} delay={1.2} label="Open Vibe Commerce project" onOpen={() => onOpen('vibe-commerce')} cls="pol sm-hide"><Poster id="vibe-commerce" /><span className="cap">vibe commerce</span></Thing>
        <Thing area={area} x="64%" y="80%" r={-4} delay={1.3} label="Record. Tap to spin" onOpen={() => setSpin((s) => !s)} cls={`rec ${spin ? 'spin' : ''}`}>
          <span className="rec-disc"><span className="rec-label"><b>THE HOUSE</b><i>original score · side A</i></span></span>
        </Thing>
        <Thing area={area} x="20%" y="8%" r={-3} delay={1.4} label="Note" cls="note"><span className="mono">NOW BUILDING</span><p>Python models that coach you at the casino tables.</p></Thing>
        <Thing area={area} x="15%" y="86%" r={5} delay={1.5} label="Ticket to THE HOUSE" onOpen={onPlay} cls="tix"><span className="mono">ADMIT ONE</span><b>THE HOUSE</b><span className="mono">TAP TO ENTER ↗</span></Thing>
      </div>
      <div className="hero-copy">
        <p className="mono kick">SOFTWARE ENGINEER · FULL-STACK + MACHINE LEARNING</p>
        <Headline lines={['ASHISH', 'AGARWAL']} />
        <p className="lede">I build web apps and machine-learning tools that people can actually use. Everything on this desk moves. Go on, throw something.</p>
        <div className="ctas"><a className="btn pri" href="#studio" data-cursor="SCROLL">Step into the studio ↓</a><button className="btn" onClick={onPlay} data-cursor="PLAY">Enter THE HOUSE ↗</button></div>
      </div>
      <Scratch />
    </section>
  );
}
