'use client';
import { RESUME } from '@/content/journey';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS } from '@/components/house/signal/data';
import { STAGE } from '@/content/stage';
import { Poster } from './Art';
import { Books } from './Books';
import { scribble, Mark, useInView, InkBox } from './ink';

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

export function Skills({ theme }: { theme: string }) {
  return (
    <section id="skills" className="skills">
      <header className="sec-h"><span className="mono">03 · THE TOOLBOX</span><h2>Four notebooks. <em>Turn the pages.</em></h2><span className="hand">one book per toolbox: languages, web, data and the fundamentals.</span></header>
      <Books theme={theme} />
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
  const cv = useRef<HTMLCanvasElement>(null), [copied, setCopiedState] = useState<'' | 'yes' | 'no'>('');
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
  const copy = () => { const done = (ok: boolean) => { setCopiedState(ok ? 'yes' : 'no'); setTimeout(() => setCopiedState(''), 1800); };
    navigator.clipboard?.writeText(STAGE.email as string).then(() => done(true), () => done(false)) ?? done(false); };
  return (
    <section id="contact" className="contact">
      <canvas ref={cv} className="ct-canvas" aria-hidden="true" />
      <div className="ct-in">
        <span className="mono">04 · SAY HELLO</span>
        <h2>Let&apos;s build something that <Mark type="circle" padding={[4, 10]} strokeWidth={3}><em>works.</em></Mark></h2>
        <Signature />
        <span className="hand">(you can doodle here, by the way)</span>
        <div className="ctas">
          <a className="btn pri" href={`mailto:${STAGE.email}`} data-cursor="WRITE"><InkBox seed={31}>Email me ↗</InkBox></a>
          {RESUME && <a className="btn" href={RESUME} target="_blank" rel="noopener noreferrer" data-cursor="READ"><InkBox seed={37}>Résumé (PDF) ↗</InkBox></a>}
          <a className="btn" href={STAGE.github} target="_blank" rel="noopener noreferrer" data-cursor="OPEN"><InkBox seed={41}>GitHub ↗</InkBox></a>
        </div>
        <p className="ct-mail"><span className="mono">{STAGE.email}</span><button className="ct-copy" onClick={copy} data-cursor="COPY">{copied === 'yes' ? 'copied ✓' : copied === 'no' ? 'copy blocked: select it' : 'copy'}</button></p>
        <p className="sr-live" aria-live="polite">{copied === 'yes' ? 'Email address copied' : copied === 'no' ? 'Copying is blocked in this browser' : ''}</p>
      </div>
    </section>
  );
}
