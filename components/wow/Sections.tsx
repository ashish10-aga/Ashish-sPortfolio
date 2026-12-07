'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS, SKILLS } from '@/components/house/signal/data';
import { STAGE } from '@/content/stage';
import { Poster } from './Art';
import { scribble, Mark, useInView } from './ink';

const UNDER = scribble(600, 77, 1.4);

gsap.registerPlugin(ScrollTrigger);

/** Big project rows. Hover draws a pen underline; a taped polaroid of the project follows the cursor. */
export function Index({ onOpen }: { onOpen: (id: string) => void }) {
  const card = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches; if (!fine) return;
    const xTo = gsap.quickTo(card.current, 'x', { duration: 0.55, ease: 'power3.out' }), yTo = gsap.quickTo(card.current, 'y', { duration: 0.55, ease: 'power3.out' });
    const m = (e: PointerEvent) => { xTo(e.clientX + 24); yTo(e.clientY - 120); };
    addEventListener('pointermove', m, { passive: true }); return () => removeEventListener('pointermove', m);
  }, []);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.ix-row').forEach((r) => gsap.from(r, { yPercent: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: r, start: 'top 92%', once: true } }));
    }, list);
    return () => ctx.revert();
  }, []);
  return (
    <section id="work" className="ix">
      <header className="sec-h"><span className="mono">02 · THE INDEX</span><h2>The short version, <em>for busy people.</em></h2></header>
      <ol className="ix-list" ref={list} onPointerLeave={() => setHot(null)}>
        {DOSSIERS.map((d, i) => (
          <li key={d.id} className={`ix-row ${hot && hot !== d.id ? 'dim' : ''}`}>
            <button onClick={() => onOpen(d.id)} onPointerEnter={() => setHot(d.id)} onFocus={() => setHot(d.id)} data-cursor="OPEN">
              <span className="mono ix-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="ix-t">{d.title}<svg className="ix-u" viewBox="-10 -10 630 26" preserveAspectRatio="none" aria-hidden="true">{UNDER.map((p, k) => <path key={k} d={p} pathLength={1} vectorEffect="non-scaling-stroke" className={k ? "back" : ""} />)}</svg></span>
              <span className="ix-tag">{d.tag}{d.demo ? ' · runs in your browser' : ''}{d.liveUrl ? ' · live site' : ''}</span>
              <span className="ix-a" aria-hidden="true">↗</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={card} className={`ix-card ${hot ? 'on' : ''}`} aria-hidden="true"><i className="tape" />{hot && <Poster id={hot} />}</div>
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
      <header className="sec-h"><span className="mono">03 · THE TOOLBOX</span><h2>Grab a cube. <em>Give it a spin.</em></h2><span className="hand">paper cubes, one per toolbox. drag to turn.</span></header>
      <div className="cubes">{SKILLS.map((s, i) => <Cube key={s.group} group={s.group} items={s.items} i={i} />)}</div>
    </section>
  );
}

/** My name, written out left to right when it comes into view. */
function Signature() {
  const [ref, on] = useInView<HTMLSpanElement>();
  return <span ref={ref} className={`sig ${on ? 'on' : ''}`} aria-label="Signed, Ashish">— Ashish</span>;
}

/** Contact: your cursor draws in pen across the page, and the ink fades away. */
export function Contact() {
  const cv = useRef<HTMLCanvasElement>(null), [copied, setCopied] = useState(false);
  useEffect(() => {
    const c = cv.current; if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio);
    const pts: { x: number; y: number; t: number }[] = [];
    let raf = 0;
    const size = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; }; size();
    const mv = (e: PointerEvent) => { const b = c.getBoundingClientRect(); pts.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() }); };
    const tick = () => {
      const now = performance.now(), pen = getComputedStyle(c).color;
      while (pts.length && now - pts[0].t > 1800) pts.shift();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, c.clientWidth, c.clientHeight); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = pen;
      for (let i = 2; i < pts.length; i++) {
        const a = pts[i - 2], b = pts[i - 1], q = pts[i], age = (now - q.t) / 1800;
        g.globalAlpha = Math.max(0, 1 - age); g.lineWidth = 2.4 + Math.sin(i * 0.7) * 0.6;
        g.beginPath(); g.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); g.quadraticCurveTo(b.x, b.y, (b.x + q.x) / 2, (b.y + q.y) / 2); g.stroke();
      }
      g.globalAlpha = 1; raf = requestAnimationFrame(tick);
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
        <h2>Let&apos;s build something that <Mark type="circle" padding={10} strokeWidth={3}><em>works.</em></Mark></h2>
        <Signature />
        <span className="hand">(you can doodle here, by the way)</span>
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
