'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import rough from 'roughjs';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS, type Dossier } from '@/components/house/signal/data';
import { Ink, inkRect, inkArrow, inkEllipse, useInView, Scribble } from './ink';

gsap.registerPlugin(ScrollTrigger);

/**
 * The river. A hand-drawn river winds down the page; each project is a paper raft floating by
 * on alternating banks, bobbing gently and drifting with the current as you scroll. A paper boat
 * travels the river with your scroll position and, at the end, lands on a small island: the
 * destination. The page scrolls normally the whole time.
 */

const SKETCH: Record<string, { nodes: string[]; key: number; note: string }> = {
  'the-house': { nodes: ['you walk the floor', 'React Three Fiber', 'TS game engines', 'secure RNG'], key: 2, note: 'rules tested apart from 3D' },
  portfolio: { nodes: ['your cursor', 'roughjs ink', 'GSAP + Motion', 'this page'], key: 1, note: 'every line is drawn' },
  'career-path-prediction': { nodes: ['Big Five scores', 'StandardScaler', 'KMeans, k = 4', 'career family'], key: 2, note: 'clusters → careers' },
  pixelpeek: { nodes: ['blurred photo', 'your guess', 'Gemini (server)', 'photo sharpens'], key: 2, note: 'key stays on server' },
  'huffman-compression': { nodes: ['text', 'symbol counts', 'min-heap → tree', 'prefix codes'], key: 2, note: 'lossless round trip' },
  'airline-management': { nodes: ['flights', 'bookings', 'passengers', 'your SQL'], key: 1, note: 'the join table' },
  'vibe-commerce': { nodes: ['React store', 'Express API', 'SQLite', 'server checkout'], key: 3, note: 'client totals ignored' },
  'pdf-ai-scoper': { nodes: ['your PDF', 'pdf.js text', 'Groq (proxy)', '12+ languages'], key: 2, note: 'chat with the doc' },
};

/** A small left-to-right sketch of how the project works: four boxes, arrows, the key one circled. */
function Sketch({ id, on }: { id: string; on: boolean }) {
  const k = useMemo(() => {
    const s = SKETCH[id] ?? SKETCH.portfolio, W = 118, H = 46, gap = 26;
    const pos = s.nodes.map((_, i) => [6 + (i % 2) * (W + gap), 8 + Math.floor(i / 2) * (H + 34)] as [number, number]);
    const boxes = pos.map(([x, y], i) => inkRect(x, y, W, H, 10 + i * 7 + id.length, { roughness: 1.1, strokeWidth: 1.5 }));
    const arrows = [inkArrow([pos[0][0] + W + 2, pos[0][1] + H / 2], [pos[1][0] - 4, pos[1][1] + H / 2], 41, -0.2),
      inkArrow([pos[1][0] + W / 2, pos[1][1] + H + 3], [pos[2][0] + W / 2 + 10, pos[2][1] - 4], 42, 0.1),
      inkArrow([pos[2][0] + W + 2, pos[2][1] + H / 2], [pos[3][0] - 4, pos[3][1] + H / 2], 43, -0.2)];
    const c = pos[s.key], circle = inkEllipse(c[0] + W / 2, c[1] + H / 2, W + 26, H + 24, 99 + id.length, { strokeWidth: 2 });
    return { s, pos, W, H, boxes, arrows, circle };
  }, [id]);
  return (
    <svg className="raft-sketch" viewBox="-14 -12 300 170" role="img" aria-label={`How it works: ${k.s.nodes.join(', then ')}.`}>
      {k.boxes.map((b, j) => <Ink key={`b${j}`} d={b} on={on} delay={0.15 + j * 0.3} speed={0.3} />)}
      {k.arrows.map((a, j) => <Ink key={`a${j}`} d={a} on={on} delay={0.35 + j * 0.3} speed={0.25} className="ink thin" />)}
      {k.pos.map(([x, y], j) => <text key={j} x={x + k.W / 2} y={y + k.H / 2 + 6} textAnchor="middle" className={`sk-t ${on ? 'on' : ''}`} style={{ transitionDelay: `${0.3 + j * 0.3}s` }}>{k.s.nodes[j]}</text>)}
      <Ink d={k.circle} on={on} delay={1.4} speed={0.5} className="ink pen" />
      <text x="143" y="160" textAnchor="middle" className={`sk-note ${on ? 'on' : ''}`} style={{ transitionDelay: '1.8s' }}>{k.s.note}</text>
    </svg>
  );
}

function Raft({ d, i, onOpen }: { d: Dossier; i: number; onOpen: (id: string) => void }) {
  const [ref, on] = useInView<HTMLElement>('0px 0px -20% 0px');
  return (
    <article ref={ref} className="raft" style={{ ['--bob' as string]: `${5.5 + (i % 3) * 0.9}s`, ['--bob-d' as string]: `${-i * 1.3}s`, ['--tilt' as string]: `${i % 2 ? 1.2 : -1.2}deg` }} aria-labelledby={`rf-${d.id}`}>
      <i className="tape" aria-hidden="true" />
      <div className="raft-top"><span className="mono">No. {String(i + 1).padStart(2, '0')}</span><span className="mono tag">{d.tag}</span></div>
      <h3 id={`rf-${d.id}`}>{d.title}</h3>
      <p className="sum">{d.summary}</p>
      <Sketch id={d.id} on={on} />
      <div className="raft-foot">
        <button className="ink-link" onClick={() => onOpen(d.id)} data-cursor="open">Read the story{d.demo ? ' & try it' : ''} →</button>
        <span className="hand stack">{d.stack.slice(0, 3).join(' · ')}</span>
      </div>
    </article>
  );
}

/** A folded paper boat, drawn in ink. */
function Boat() {
  return (
    <g className="boat-g">
      <path d="M-42 2 L42 2 L28 22 L-28 22 Z" className="boat-hull" />
      <path d="M-26 2 L0 -38 L26 2 Z" className="boat-sail" />
      <path d="M0 -38 L0 2 M-28 22 L-14 8 M28 22 L14 8" className="boat-line" />
    </g>
  );
}

const gen = rough.generator();
type Isle = { x: number; y: number; s: number; fill: string; sand: string[]; rings: string[]; trunk: string; leaves: string[]; pole: string; flag: string; mark: string[] };
/** The island at the river mouth: sand, one palm, a flag that goes up when the boat lands. */
function island(x: number, y: number, s: number): Isle {
  const rx = 150 * s, ry = 44 * s, pts: [number, number][] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, n = 1 + Math.sin(i * 2.3) * 0.07 + Math.cos(i * 1.1) * 0.05; pts.push([x + Math.cos(a) * rx * n, y + Math.sin(a) * ry * n]); }
  const fill = smooth([...pts, pts[0]]) + ' Z';
  const sand = gen.toPaths(gen.curve([...pts, pts[0], pts[1]], { seed: 8, roughness: 1.2, strokeWidth: 2 })).map((q) => q.d);
  const rings = [1.35, 1.7].flatMap((k, j) => gen.toPaths(gen.ellipse(x, y + 6 * s, rx * 2 * k, ry * 2 * k, { seed: 30 + j, roughness: 1.6, strokeWidth: 1.2 })).map((q) => q.d));
  const bx = x + 96 * s, by = y - 4 * s, tx = x + 70 * s, ty = y - 126 * s;
  const trunk = `M${bx} ${by} Q${x + 112 * s} ${y - 66 * s} ${tx} ${ty}`;
  const leaves = [[-74, 12], [-44, -18], [8, -30], [52, -10], [80, 20], [-20, 30]].map(([dx, dy]) => `M${tx} ${ty} q${dx * 0.5 * s} ${(dy - 34) * s} ${dx * s} ${(dy + 6) * s}`);
  const px = x - 96 * s, py = y + 4 * s;
  return { x, y, s, fill, sand, rings, trunk, leaves, pole: `M${px} ${py} L${px} ${py - 92 * s}`, flag: `M${px} ${py - 92 * s} l${38 * s} ${11 * s} l${-38 * s} ${11 * s} Z`,
    mark: [`M${x - 2 * s} ${y + 6 * s} l${18 * s} ${14 * s}`, `M${x + 16 * s} ${y + 6 * s} l${-18 * s} ${14 * s}`] };
}
function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

export function River({ onOpen }: { onOpen: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), center = useRef<SVGPathElement>(null), boat = useRef<SVGGElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; c: string; banks: string[]; water: string[]; ripples: string[]; narrow: boolean; isle: Isle } | null>(null);
  const order = useMemo(() => ['the-house', 'career-path-prediction', 'pixelpeek', 'vibe-commerce', 'pdf-ai-scoper', 'huffman-compression', 'airline-management', 'portfolio']
    .map((id) => DOSSIERS.find((d) => d.id === id)).filter(Boolean) as Dossier[], []);

  // Lay the river out from where the rafts actually sit, so it always bends away from the bank a raft is on.
  useEffect(() => {
    const el = box.current; if (!el) return;
    const build = () => {
      const w = el.clientWidth, h = el.clientHeight, narrow = w < 900;
      const rafts = Array.from(el.querySelectorAll<HTMLElement>('.raft-wrap')); // list items: their offsetTop is measured from the river body
      const mid = narrow ? 30 : w / 2, A = narrow ? 12 : Math.min(150, w * 0.09);
      const pts: [number, number][] = [[mid, 0]];
      rafts.forEach((r, i) => { const y = r.offsetTop + r.offsetHeight / 2; pts.push([mid + (narrow ? (i % 2 ? A : -A) : i % 2 ? -A : A), y]); });
      // The river runs out at the island's north shore.
      const ie = el.querySelector<HTMLElement>('.rv-isle'), is = narrow ? 0.62 : 1;
      const ix = narrow ? w / 2 : mid, iy = ie ? ie.offsetTop + ie.offsetHeight * 0.62 : h - 120;
      pts.push([(ix + pts[pts.length - 1][0]) / 2, iy - 170 * is], [ix, iy - 58 * is]);
      const hw = narrow ? 14 : 34, seed = 17;
      const bank = (dx: number, s: number) => gen.toPaths(gen.curve(pts.map(([x, y]) => [x + dx, y] as [number, number]), { seed: s, roughness: 1.3, bowing: 1, strokeWidth: 2 })).map((p) => p.d);
      const ripples: string[] = [];
      for (let i = 1; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (k + 1) / 4, x = x0 + (x1 - x0) * t + (k - 1) * hw * 0.35, y = y0 + (y1 - y0) * t;
        ripples.push(`M${x - 9} ${y} q4.5 -4 9 0 t9 0`);
      }
      // Hand-hatched water between the banks.
      const dense: [number, number][] = [];
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6, [x0, y0] = pts[i], [x1, y1] = pts[i + 1], e = (1 - Math.cos(t * Math.PI)) / 2; dense.push([x0 + (x1 - x0) * e, y0 + (y1 - y0) * t]); }
      dense.push(pts[pts.length - 1]);
      const poly = [...dense.map(([x, y]) => [x - hw + 4, y] as [number, number]), ...dense.slice().reverse().map(([x, y]) => [x + hw - 4, y] as [number, number])];
      const water = gen.toPaths(gen.polygon(poly, { seed: 5, stroke: 'none', fill: 'x', fillStyle: 'hachure', hachureGap: narrow ? 6 : 9, hachureAngle: -35, fillWeight: 1.1, roughness: 1.4 })).map((p) => p.d);
      setGeo({ w, h, c: smooth(pts), banks: [...bank(-hw, seed), ...bank(hw, seed + 5)], water, ripples, narrow, isle: island(ix, iy, is) });
    };
    build();
    const ro = new ResizeObserver(build); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scroll draws the river and floats the boat; rafts drift with the current.
  useEffect(() => {
    const el = box.current, c = center.current, b = boat.current; if (!el || !c || !b || !geo) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const banks = el.querySelectorAll<SVGPathElement>('.rv-bank path'), rip = el.querySelectorAll<SVGPathElement>('.rv-rip path');
    const flow = el.querySelector<SVGRectElement>('.rv-flow'), isle = el.querySelector<SVGGElement>('.rv-isle-g');
    const L = c.getTotalLength(); let p = reduced ? 1 : 0, shown = p, t0 = performance.now();
    const place = () => {
      shown += (p - shown) * 0.12;
      banks.forEach((pa) => { pa.style.strokeDashoffset = String(1 - shown); });
      if (flow) flow.setAttribute('height', String(Math.max(0, shown * geo.h)));
      rip.forEach((pa, i) => { pa.style.opacity = i / rip.length < shown ? '1' : '0'; });
      // The island draws itself in as the boat nears it; the flag goes up when it lands.
      isle?.classList.toggle('near', shown > 0.8); isle?.classList.toggle('landed', shown > 0.985);
      const at = c.getPointAtLength(Math.max(0.001, shown) * L), ah = c.getPointAtLength(Math.min(L, shown * L + 2));
      const ang = Math.atan2(ah.y - at.y, ah.x - at.x) * 180 / Math.PI - 90, bob = reduced ? 0 : Math.sin((performance.now() - t0) / 500) * 3;
      b.setAttribute('transform', `translate(${at.x} ${at.y + bob}) rotate(${Math.max(-25, Math.min(25, ang * 0.35)) * Math.min(1, (1 - shown) * 8) + bob}) scale(${geo.narrow ? 0.45 : 1})`);
    };
    const st = ScrollTrigger.create({ trigger: el, start: 'top 75%', end: 'bottom 70%', onUpdate: (s) => { p = s.progress; } });
    gsap.ticker.add(place); place();
    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.utils.toArray<HTMLElement>('.raft-wrap').forEach((w, i) => {
        const from = i % 2 ? 1 : -1;
        gsap.fromTo(w, { x: from * 90, rotate: from * 5, opacity: 0 }, { x: 0, rotate: 0, opacity: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: w, start: 'top 88%', once: true } });
        gsap.fromTo(w.querySelector('.raft'), { xPercent: from * -4 }, { xPercent: from * 4, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: 1 } });
      });
    }, el);
    return () => { st.kill(); gsap.ticker.remove(place); ctx.revert(); };
  }, [geo]);

  return (
    <section id="river" className="rv">
      <header className="rv-head">
        <span className="mono">01 · DOWNSTREAM</span>
        <h2>Eight builds, <em>floating by.</em></h2>
        <span className="hand">keep scrolling — they drift past on the current</span>
      </header>
      <div className="rv-body" ref={box}>
        {geo && (
          <svg className="rv-svg" width={geo.w} height={geo.h} aria-hidden="true">
            <path ref={center} d={geo.c} className="rv-center" />
            <defs><clipPath id="rv-flow"><rect className="rv-flow" x="0" y="0" width={geo.w} height={geo.h} /></clipPath></defs>
            <g className="rv-water" clipPath="url(#rv-flow)">{geo.water.map((d, i) => <path key={i} d={d} />)}</g>
            <g className="rv-bank">{geo.banks.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
            <g className="rv-rip">{geo.ripples.map((d, i) => <path key={i} d={d} />)}</g>
            <g className="rv-isle-g">
              <g className="isle-rings">{geo.isle.rings.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
              <path className="isle-fill" d={geo.isle.fill} />
              <g className="isle-sand">{geo.isle.sand.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
              <path className="isle-trunk" d={geo.isle.trunk} pathLength={1} />
              <g className="isle-leaves" style={{ transformOrigin: `${geo.isle.x + 70 * geo.isle.s}px ${geo.isle.y - 126 * geo.isle.s}px` }}>{geo.isle.leaves.map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${0.5 + i * 0.08}s` }} />)}</g>
              <g className="isle-mark">{geo.isle.mark.map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${0.3 + i * 0.2}s` }} />)}</g>
              <path className="isle-pole" d={geo.isle.pole} pathLength={1} />
              <path className="isle-flag" d={geo.isle.flag} />
              <text className="isle-ho" x={geo.isle.x + (geo.narrow ? 120 : -102) * geo.isle.s} y={geo.isle.y - (geo.narrow ? 40 : 100) * geo.isle.s} textAnchor={geo.narrow ? 'start' : 'end'}>land ho!</text>
            </g>
            <g ref={boat}><Boat /></g>
          </svg>
        )}
        <ol className="rv-list">
          {order.map((d, i) => <li key={d.id} className={`raft-wrap ${i % 2 ? 'r' : 'l'}`}><Raft d={d} i={i} onOpen={onOpen} /></li>)}
        </ol>
        <div className="rv-isle" aria-hidden="true" />
        <p className="rv-end hand"><Scribble amp={1.2}>that&apos;s the whole river,</Scribble> and the boat made it. the short list is just below ↓</p>
      </div>
    </section>
  );
}
