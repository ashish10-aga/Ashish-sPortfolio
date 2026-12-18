'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Poster } from './Art';
import { Mark, InkBox, Ink, inkArrow, Scribble } from './ink';
import { STAGE } from '@/content/stage';
import { Doodles } from './Doodles';

/** Letters swell (variable weight and softness) as the pen, I mean cursor, gets close. */
function Name() {
  const root = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = root.current; if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
    const letters = Array.from(h.querySelectorAll<HTMLSpanElement>('.nm-c'));
    let mx = -9999, my = -9999, raf = 0, dirty = false;
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; dirty = true; };
    const tick = () => {
      if (dirty) {
        dirty = false;
        for (const l of letters) {
          const b = l.getBoundingClientRect(), k = Math.max(0, 1 - Math.hypot(b.left + b.width / 2 - mx, b.top + b.height / 2 - my) / 300);
          const base = l.dataset.it ? 520 : 280;
          l.style.fontVariationSettings = `"wght" ${Math.round(base + (860 - base) * k)}, "SOFT" ${Math.round(100 * k)}, "WONK" 1`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true }); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  const word = (w: string, it: boolean, d0: number) => <span className="nm-mask">{w.split('').map((c, j) => (
    <motion.span key={j} className="nm-c" data-it={it ? '1' : undefined} initial={{ y: '105%' }} animate={{ y: '0%' }} transition={{ delay: d0 + j * 0.035, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>{c}</motion.span>
  ))}</span>;
  return (
    <h1 ref={root} className="nm" aria-label={STAGE.name}>
      <span className="nm-l" aria-hidden="true">{word('Ashish', false, 0.1)}</span>
      <span className="nm-l it" aria-hidden="true"><Scribble delay={1300} amp={2.2} width={4}>{word('Agarwal', true, 0.3)}</Scribble></span>
    </h1>
  );
}

/** Something on the page you can pick up and throw. A tap (not a drag) runs onOpen. */
function Thing({ children, x, y, mx, my, r, delay, area, onOpen, label, cls = '' }: { children: ReactNode; x: string; y: string; mx: string; my: string; r: number; delay: number; area: React.RefObject<HTMLDivElement | null>; onOpen?: () => void; label: string; cls?: string }) {
  const dragged = useRef(false);
  return (
    <motion.div
      className={`thing ${cls}`} style={{ ['--x' as string]: x, ['--y' as string]: y, ['--mx' as string]: mx, ['--my' as string]: my }} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : -1} aria-label={label}
      data-cursor={onOpen ? 'drag or open' : 'drag me'}
      drag dragConstraints={area} dragElastic={0.15} dragTransition={{ power: 0.3, timeConstant: 260 }}
      initial={{ opacity: 0, y: -60, rotate: r - 14 }} animate={{ opacity: 1, y: 0, rotate: r }} transition={{ delay, type: 'spring', stiffness: 140, damping: 16 }}
      whileHover={{ rotate: r * 0.5, scale: 1.03 }} whileDrag={{ scale: 1.08, rotate: r + 5, zIndex: 30 }}
      onDragStart={() => { dragged.current = true; }} onPointerDown={() => { dragged.current = false; }}
      onClick={() => { if (!dragged.current) onOpen?.(); }} onKeyDown={(e) => { if (onOpen && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(); } }}
    ><i className="tape" aria-hidden="true" />{children}</motion.div>
  );
}

/** A handwritten margin note with its own drawn arrow. */
function Note({ text, arrow, w, h, style, delay }: { text: string; arrow: [[number, number], [number, number]]; w: number; h: number; style: React.CSSProperties; delay: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), delay * 1000); return () => clearTimeout(t); }, [delay]);
  const d = useMemo(() => inkArrow(arrow[0], arrow[1], 7, 0.3), [arrow]);
  return (
    <div className="hn" style={style} aria-hidden="true">
      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>{text}</motion.span>
      <svg width={w} height={h} className="hn-svg"><Ink d={d} on={on} delay={0.2} speed={0.45} /></svg>
    </div>
  );
}

/** Scratch the foil to reveal my email. A button does the same for keyboards. */
function Scratch() {
  const cv = useRef<HTMLCanvasElement>(null), [done, setDone] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr; g.scale(dpr, dpr);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#B7B0A3'); grd.addColorStop(0.5, '#DDD6C8'); grd.addColorStop(1, '#A49D90');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4E493F'; g.font = '600 22px Caveat, cursive'; g.textAlign = 'center'; g.fillText('scratch me', w / 2, h / 2 + 7);
    g.globalCompositeOperation = 'destination-out';
    let down = false, n = 0;
    const scratch = (e: PointerEvent) => {
      if (!down) return; const r = c.getBoundingClientRect(); g.beginPath(); g.arc(e.clientX - r.left, e.clientY - r.top, 18, 0, Math.PI * 2); g.fill();
      if (++n % 12 === 0) { const px = g.getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < px.length; i += 64) if (px[i] === 0) clear++; if (clear / (px.length / 64) > 0.45) setDone(true); }
    };
    const dn = (e: PointerEvent) => { down = true; c.setPointerCapture(e.pointerId); scratch(e); }, up = () => { down = false; };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', scratch); c.addEventListener('pointerup', up);
    return () => { c.removeEventListener('pointerdown', dn); c.removeEventListener('pointermove', scratch); c.removeEventListener('pointerup', up); };
  }, []);
  const copy = () => { const done = (ok: boolean) => { setCopied(ok); setTimeout(() => setCopied(false), 1600); }; navigator.clipboard?.writeText(STAGE.email as string).then(() => done(true), () => done(false)) ?? done(false); };
  return (
    <div className="scratch no-pen" data-cursor="scratch">
      <span className="hand s-k">lucky card — everyone wins</span>
      <div className="s-win">
        <div className="s-under"><span className="mono">A CONVERSATION WITH</span><b>{STAGE.email}</b><button className="s-copy" onClick={copy}>{copied ? 'Copied' : 'Copy email'}</button></div>
        <canvas ref={cv} className={done ? 'gone' : ''} aria-hidden="true" />
      </div>
      {!done && <button className="s-reveal" onClick={() => setDone(true)}>Reveal without scratching</button>}
    </div>
  );
}

/** A margin note with the time where I am. */
function Clock() {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = () => setT(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()));
    f(); const id = setInterval(f, 30000); return () => clearInterval(id);
  }, []);
  return <p className="hand hero-margin">portfolio, vol. 26{t && <> · {t} in India</>}</p>;
}

export function Hero({ onOpen, onPlay }: { onOpen: (id: string) => void; onPlay: () => void }) {
  const area = useRef<HTMLDivElement>(null);
  return (
    <section id="top" className="hero">
      <Doodles />
      <Clock />
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="mono kick">SOFTWARE ENGINEER · FULL-STACK + ML</p>
          <Name />
          <p className="lede">I build <Scribble delay={1700} amp={0.7}>full-stack web apps</Scribble> and practical <Mark type="circle" delay={2100} padding={[2, 5]}>machine learning</Mark>. Four of the projects below run right here in your browser.</p>
          <div className="ctas">
            <a className="btn pri" href="#river" data-cursor="float down"><InkBox seed={11}>See the work ↓</InkBox></a>
            <button className="btn" onClick={onPlay} data-cursor="play"><InkBox seed={23}>Enter THE HOUSE ↗</InkBox></button>
          </div>
        </div>
        <div className="hero-desk" ref={area}>
          <Thing area={area} x="0%" y="8%" mx="0%" my="2%" r={-7} delay={0.8} label="Open THE HOUSE project" onOpen={() => onOpen('the-house')} cls="pol"><Poster id="the-house" /><span className="cap">the house</span></Thing>
          <Thing area={area} x="34%" y="0%" mx="50%" my="0%" r={5} delay={0.95} label="Open Career Prediction project" onOpen={() => onOpen('career-path-prediction')} cls="pol"><Poster id="career-path-prediction" /><span className="cap">career ml</span></Thing>
          <Thing area={area} x="70%" y="6%" mx="50%" my="33%" r={4} delay={1.05} label="Note" cls="sticky"><span className="hand">now building:</span><p>Python models that coach you at the casino tables.</p></Thing>
          <Thing area={area} x="18%" y="46%" mx="3%" my="36%" r={-3} delay={1.15} label="Open PixelPeek project" onOpen={() => onOpen('pixelpeek')} cls="pol"><Poster id="pixelpeek" /><span className="cap">pixelpeek</span></Thing>
          <Thing area={area} x="52%" y="40%" mx="2%" my="65%" r={2} delay={1.3} label="A note about me, written as code" cls="code"><i className="clip" aria-hidden="true" />
            <pre><span className="tk">const</span> ashish = {'{'}{'\n'}  builds: [<span className="ts">&apos;web apps&apos;</span>, <span className="ts">&apos;ML&apos;</span>],{'\n'}  shipped: <span className="tn">8</span>,{'\n'}  stack: [<span className="ts">&apos;TS&apos;</span>, <span className="ts">&apos;Python&apos;</span>],{'\n'}  coffee: <span className="tn">Infinity</span>,{'\n'}{'}'};</pre>
          </Thing>
          <Thing area={area} x="0%" y="80%" mx="36%" my="86%" r={-4} delay={1.45} label="Ticket to THE HOUSE" onOpen={onPlay} cls="tix"><span className="mono">ADMIT ONE</span><b>THE HOUSE</b><span className="mono">3D CASINO ↗</span></Thing>
          <Note text="go on, throw them" arrow={[[60, 6], [10, 56]]} w={90} h={70} style={{ left: '66%', top: '-12%' }} delay={1.9} />
        </div>
      </div>
      <Scratch />
    </section>
  );
}
