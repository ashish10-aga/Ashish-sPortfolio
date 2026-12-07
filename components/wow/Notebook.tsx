'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS, type Dossier } from '@/components/house/signal/data';
import { Ink, inkRect, inkArrow, inkEllipse } from './ink';

gsap.registerPlugin(ScrollTrigger);

/** How each project works, as a hand sketch: boxes joined by arrows, one box circled as "the clever bit". */
const SKETCH: Record<string, { nodes: string[]; key: number; note: string }> = {
  'the-house': { nodes: ['you walk the floor', 'React Three Fiber world', 'pure TS game engines', 'crypto-secure RNG'], key: 2, note: 'rules tested apart from the 3D' },
  portfolio: { nodes: ['your cursor', 'roughjs ink layer', 'GSAP scroll + Motion', 'this page'], key: 1, note: 'every line is drawn, not styled' },
  'career-path-prediction': { nodes: ['Big Five scores', 'StandardScaler', 'KMeans, k = 4', 'career family'], key: 2, note: 'clusters → careers' },
  pixelpeek: { nodes: ['blurred photo', 'your guess', 'Gemini hint (server)', 'photo sharpens'], key: 2, note: 'keys never reach the browser' },
  'huffman-compression': { nodes: ['text', 'symbol counts', 'min-heap → tree', 'prefix-free codes'], key: 2, note: 'lossless round trip' },
  'airline-management': { nodes: ['flights', 'bookings', 'passengers', 'your SQL query'], key: 1, note: 'the join table' },
  'vibe-commerce': { nodes: ['React store', 'Express API', 'SQLite', 'server-priced checkout'], key: 3, note: 'client totals ignored' },
  'pdf-ai-scoper': { nodes: ['your PDF', 'pdf.js text', 'Groq LLM (proxy)', 'narration in 12+ languages'], key: 2, note: 'chat with the document' },
};

/** Lays the nodes out as a zigzag down the page and builds every stroke once. */
function useSketch(id: string) {
  return useMemo(() => {
    const s = SKETCH[id] ?? SKETCH.portfolio, W = 190, H = 58;
    const pos = s.nodes.map((_, i) => [i % 2 ? 250 : 30, 30 + i * 92] as [number, number]);
    const boxes = pos.map(([x, y], i) => inkRect(x, y, W, H, 10 + i * 7 + id.length, { roughness: 1.2, strokeWidth: 1.8 }));
    const arrows = pos.slice(1).map((p, i) => {
      const a = pos[i], fromRight = a[0] < p[0];
      return inkArrow([fromRight ? a[0] + W - 20 : a[0] + 20, a[1] + H + 4], [fromRight ? p[0] + 30 : p[0] + W - 30, p[1] - 4], 40 + i, fromRight ? -0.15 : 0.15);
    });
    const k = pos[s.key], circle = inkEllipse(k[0] + W / 2, k[1] + H / 2, W + 46, H + 40, 99 + id.length, { strokeWidth: 2.4 });
    return { s, pos, W, H, boxes, arrows, circle, height: 30 + s.nodes.length * 92 };
  }, [id]);
}

function Spread({ d, i, n, onOpen, on }: { d: Dossier; i: number; n: number; onOpen: (id: string) => void; on: boolean }) {
  const k = useSketch(d.id);
  return (
    <article className={`spread ${on ? 'on' : ''}`} aria-labelledby={`sp-${d.id}`}>
      <div className="page left">
        <span className="mono pg">p. {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
        <span className="mono tag">{d.tag}</span>
        <h3 id={`sp-${d.id}`}>{d.title}</h3>
        <p className="sum">{d.summary}</p>
        <ul className="facts">{(d.built ?? []).slice(0, 3).map((b, j) => <li key={j}><svg width="22" height="22" aria-hidden="true"><Ink d={inkArrow([2, 12], [18, 12], 3 + j, 0)} on={on} delay={0.6 + j * 0.2} speed={0.3} /></svg>{b}</li>)}</ul>
        <div className="sp-ctas">
          <button className="ink-link" onClick={() => onOpen(d.id)} data-cursor="open">Read the full story{d.demo ? ' and try it' : ''} →</button>
          <span className="hand stack">{d.stack.slice(0, 4).join(' · ')}</span>
        </div>
      </div>
      <div className="page right">
        <svg className="sketch" viewBox={`0 0 480 ${k.height + 40}`} role="img" aria-label={`How it works: ${k.s.nodes.join(', then ')}.`}>
          {k.boxes.map((b, j) => <Ink key={`b${j}`} d={b} on={on} delay={0.2 + j * 0.45} speed={0.35} />)}
          {k.arrows.map((a, j) => <Ink key={`a${j}`} d={a} on={on} delay={0.55 + j * 0.45} speed={0.3} className="ink thin" />)}
          {k.pos.map(([x, y], j) => <text key={`t${j}`} x={x + k.W / 2} y={y + k.H / 2 + 7} textAnchor="middle" className={`sk-t ${on ? 'on' : ''}`} style={{ transitionDelay: `${0.4 + j * 0.45}s` }}>{k.s.nodes[j]}</text>)}
          <Ink d={k.circle} on={on} delay={0.4 + k.s.nodes.length * 0.45} speed={0.6} className="ink pen" />
          <text x={k.pos[k.s.key][0] > 100 ? 18 : 262} y={k.pos[k.s.key][1] + 24} className={`sk-note ${on ? 'on' : ''}`} style={{ transitionDelay: `${0.9 + k.s.nodes.length * 0.45}s` }}>{k.s.note}</text>
        </svg>
      </div>
    </article>
  );
}

/** The notebook: one spread per project. On wide screens the pages turn sideways as you scroll. */
export function Notebook({ onOpen }: { onOpen: (id: string) => void }) {
  const sec = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set()), [pct, setPct] = useState(0);
  const order = useMemo(() => ['the-house', 'career-path-prediction', 'pixelpeek', 'vibe-commerce', 'pdf-ai-scoper', 'huffman-compression', 'airline-management', 'portfolio']
    .map((id) => DOSSIERS.find((d) => d.id === id)).filter(Boolean) as Dossier[], []);
  useEffect(() => {
    const el = sec.current, tr = track.current; if (!el || !tr) return;
    const mark = (i: number) => setSeen((s) => (s.has(i) ? s : new Set(s).add(i)));
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const dist = () => tr.scrollWidth - innerWidth;
      const tw = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
        onUpdate: (s) => { setPct(s.progress); mark(Math.min(order.length - 1, Math.round(s.progress * (order.length - 1) + 0.15))); } } });
      mark(0);
      return () => tw.scrollTrigger?.kill();
    });
    mm.add('(max-width: 899px), (prefers-reduced-motion: reduce)', () => {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(Number((e.target as HTMLElement).dataset.i)); }), { rootMargin: '0px 0px -25% 0px' });
      tr.querySelectorAll<HTMLElement>('.spread-wrap').forEach((s) => io.observe(s));
      return () => io.disconnect();
    });
    return () => mm.revert();
  }, [order.length]);
  return (
    <section id="notebook" ref={sec} className="nb">
      <header className="nb-head"><span className="mono">01 · THE NOTEBOOK</span><h2>Eight builds, <em>drawn out.</em></h2><span className="hand nb-hint">scroll — the pages turn sideways</span></header>
      <div className="nb-track" ref={track}>
        {order.map((d, i) => <div className="spread-wrap" data-i={i} key={d.id}><Spread d={d} i={i} n={order.length} onOpen={onOpen} on={seen.has(i)} /></div>)}
      </div>
      <div className="nb-progress" aria-hidden="true"><i style={{ transform: `scaleX(${pct})` }} /></div>
    </section>
  );
}
