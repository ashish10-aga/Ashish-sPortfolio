'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS, SKILLS } from '@/components/house/signal/data';
import { STAGE } from '@/content/stage';
import { Poster } from './Art';

gsap.registerPlugin(ScrollTrigger);

/** Big project rows. A preview follows the cursor and ripples (SVG displacement) each time it changes. */
export function Index({ onOpen }: { onOpen: (id: string) => void }) {
  const card = useRef<HTMLDivElement>(null), disp = useRef<SVGFEDisplacementMapElement>(null), list = useRef<HTMLOListElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches; if (!fine) return;
    const xTo = gsap.quickTo(card.current, 'x', { duration: 0.55, ease: 'power3.out' }), yTo = gsap.quickTo(card.current, 'y', { duration: 0.55, ease: 'power3.out' });
    const m = (e: PointerEvent) => { xTo(e.clientX + 24); yTo(e.clientY - 120); };
    addEventListener('pointermove', m, { passive: true }); return () => removeEventListener('pointermove', m);
  }, []);
  useEffect(() => {
    if (!hot || !disp.current) return;
    const o = { s: 70 }; gsap.to(o, { s: 0, duration: 0.8, ease: 'expo.out', onUpdate: () => disp.current?.setAttribute('scale', String(o.s)) });
  }, [hot]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.ix-row').forEach((r) => gsap.from(r, { yPercent: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: r, start: 'top 92%', once: true } }));
    }, list);
    return () => ctx.revert();
  }, []);
  return (
    <section id="work" className="ix">
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id="refract"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" /><feDisplacementMap ref={disp} in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter>
      </svg>
      <header className="sec-h"><span className="mono">02 · THE INDEX</span><h2>Everything I&apos;ve built, <em>in one list.</em></h2></header>
      <ol className="ix-list" ref={list} onPointerLeave={() => setHot(null)}>
        {DOSSIERS.map((d, i) => (
          <li key={d.id} className={`ix-row ${hot && hot !== d.id ? 'dim' : ''}`}>
            <button onClick={() => onOpen(d.id)} onPointerEnter={() => setHot(d.id)} onFocus={() => setHot(d.id)} data-cursor="OPEN">
              <span className="mono ix-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="ix-t">{d.title}</span>
              <span className="ix-tag">{d.tag}{d.demo ? ' · runs in your browser' : ''}{d.liveUrl ? ' · live site' : ''}</span>
              <span className="ix-a" aria-hidden="true">↗</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={card} className={`ix-card ${hot ? 'on' : ''}`} aria-hidden="true">{hot && <Poster id={hot} />}</div>
    </section>
  );
}

/** One cube per skill group. Grab it and spin it; it keeps turning with the speed you gave it. */
function Cube({ group, items, i }: { group: string; items: string[]; i: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = el.current; if (!c) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rx = -18, ry = 30 + i * 25, vx = 0, vy = reduced ? 0 : 0.12, down = false, lx = 0, ly = 0, raf = 0;
    const dn = (e: PointerEvent) => { down = true; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); };
    const mv = (e: PointerEvent) => { if (!down) return; vy = (e.clientX - lx) * 0.5; vx = -(e.clientY - ly) * 0.5; lx = e.clientX; ly = e.clientY; };
    const up = () => { down = false; };
    const key = (e: KeyboardEvent) => { const k: Record<string, [number, number]> = { ArrowLeft: [0, -6], ArrowRight: [0, 6], ArrowUp: [6, 0], ArrowDown: [-6, 0] }; if (k[e.key]) { e.preventDefault(); vx += k[e.key][0]; vy += k[e.key][1]; } };
    const tick = () => { rx += vx; ry += vy; if (!down) { vx *= 0.95; vy = vy * 0.95 + (reduced ? 0 : 0.12) * 0.05; } c.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; raf = requestAnimationFrame(tick); };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('keydown', key); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', dn); c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('keydown', key); };
  }, [i]);
  const faces = [group, ...Array.from({ length: 5 }, (_, f) => items.slice(f * 2, f * 2 + 2).join(' · ') || '·')];
  return (
    <figure className="cube-wrap">
      <div className="cube" ref={el} tabIndex={0} role="img" aria-label={`${group}: ${items.join(', ')}. Use arrow keys to spin.`} data-cursor="SPIN">
        {faces.map((f, k) => <div key={k} className={`face f${k} ${k === 0 ? 'title' : ''}`}>{f}</div>)}
      </div>
      <figcaption><b>{group}</b><span>{items.join(', ')}</span></figcaption>
    </figure>
  );
}

export function Skills() {
  return (
    <section id="skills" className="skills">
      <header className="sec-h"><span className="mono">03 · THE TOOLBOX</span><h2>Grab a cube. <em>Give it a spin.</em></h2></header>
      <div className="cubes">{SKILLS.map((s, i) => <Cube key={s.group} group={s.group} items={s.items} i={i} />)}</div>
    </section>
  );
}

/** Contact: moving the cursor stamps shapes that shrink away. */
export function Contact() {
  const cv = useRef<HTMLCanvasElement>(null), [copied, setCopied] = useState(false);
  useEffect(() => {
    const c = cv.current; if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio), cols = ['#FF5B2E', '#8FB3FF', '#FFB547', '#B794FF', '#5BD38A'];
    const shapes: { x: number; y: number; s: number; k: number; c: string; r: number }[] = [];
    let raf = 0, lx = 0, ly = 0, n = 0;
    const size = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; }; size();
    const mv = (e: PointerEvent) => {
      const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (Math.hypot(x - lx, y - ly) < 46) return; lx = x; ly = y;
      shapes.push({ x, y, s: 34 + Math.random() * 30, k: n % 3, c: cols[n++ % cols.length], r: Math.random() * Math.PI });
      if (shapes.length > 40) shapes.shift();
    };
    const tick = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, c.clientWidth, c.clientHeight);
      for (const s of shapes) {
        s.s *= 0.965; if (s.s < 1) continue; g.fillStyle = s.c; g.save(); g.translate(s.x, s.y); g.rotate(s.r); g.beginPath();
        if (s.k === 0) g.arc(0, 0, s.s / 2, 0, Math.PI * 2); else if (s.k === 1) g.rect(-s.s / 2, -s.s / 2, s.s, s.s); else { g.moveTo(0, -s.s / 2); g.lineTo(s.s / 2, s.s / 2); g.lineTo(-s.s / 2, s.s / 2); g.closePath(); }
        g.fill(); g.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    const sec = c.parentElement!; sec.addEventListener('pointermove', mv); addEventListener('resize', size); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); sec.removeEventListener('pointermove', mv); removeEventListener('resize', size); };
  }, []);
  const copy = () => { navigator.clipboard?.writeText(STAGE.email as string); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  return (
    <section id="contact" className="contact">
      <canvas ref={cv} className="ct-canvas" aria-hidden="true" />
      <div className="ct-in">
        <span className="mono">04 · SAY HELLO</span>
        <h2>Let&apos;s build something <em>that works.</em></h2>
        <div className="ctas">
          <button className="btn pri" onClick={copy} data-cursor="COPY">{copied ? 'Email copied' : `Copy ${STAGE.email}`}</button>
          <a className="btn" href={STAGE.github} target="_blank" rel="noreferrer" data-cursor="OPEN">GitHub ↗</a>
          {STAGE.resume && <a className="btn" href={STAGE.resume} target="_blank" rel="noreferrer">Résumé ↗</a>}
        </div>
        <p className="sr-live" aria-live="polite">{copied ? 'Email copied' : ''}</p>
      </div>
    </section>
  );
}
