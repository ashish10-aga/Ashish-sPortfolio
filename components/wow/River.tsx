'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import rough from 'roughjs';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DOSSIERS, type Dossier } from '@/components/house/signal/data';
import { JOURNEY, stretch, type Stop } from '@/content/journey';
import { Ink, inkRect, inkArrow, inkEllipse, useInView, Scribble } from './ink';

gsap.registerPlugin(ScrollTrigger);

/**
 * The river: everything, in the order it happened. Each stop is a paper raft on alternating banks;
 * signposts mark the years. A paper boat travels the river with your scroll position; rafts drift
 * in from upstream as it approaches and are tied to the bank as it passes. The river runs out at an
 * island (today) with a working lighthouse. The page scrolls normally the whole time.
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
  'python-internship': { nodes: ['pandas + plots', 'regression', 'voice + NLP', 'speech → image'], key: 3, note: 'seven projects, two levels' },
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

function Raft({ stop, d, n, nb, onOpen }: { stop: Stop; d?: Dossier; n: number; nb: number; onOpen: (id: string) => void }) {
  const [ref, on] = useInView<HTMLElement>('0px 0px -20% 0px');
  const work = stop.kind !== 'build', title = d?.title ?? stop.title ?? '', tag = d?.tag ?? stop.org ?? '';
  return (
    <article ref={ref} className={`raft ${work ? `work ${stop.kind}` : ''}`} style={{ ['--bob' as string]: `${5.5 + (n % 3) * 0.9}s`, ['--bob-d' as string]: `${-n * 1.3}s`, ['--tilt' as string]: `${n % 2 ? 1.2 : -1.2}deg` }} aria-labelledby={`rf-${stop.id}`}>
      <i className="tape" aria-hidden="true" />
      <div className="raft-top"><span className="mono">{work ? ({ work: 'EXPERIENCE', study: 'EDUCATION', lead: 'LEADERSHIP' } as const)[stop.kind as 'work' | 'study' | 'lead'] : `No. ${String(nb).padStart(2, '0')}`} · <time>{stop.when}</time></span><span className="mono tag">{tag}</span></div>
      <h3 id={`rf-${stop.id}`}>{title}</h3>
      <p className="sum">{d?.summary ?? stop.summary}</p>
      {work && stop.points && <ul className="raft-pts">{stop.points.map((t) => <li key={t}>{t}</li>)}</ul>}
      {SKETCH[stop.id] && <Sketch id={stop.id} on={on} />}
      <div className="raft-foot">
        {d ? <button className="ink-link" onClick={() => onOpen(d.id)} data-cursor="open">Read the story{d.demo ? ' & try it' : ''} →</button>
          : stop.link ? <a className="ink-link" href={stop.link.href} target="_blank" rel="noopener noreferrer">{stop.link.label} ↗</a> : null}
        <span className="hand stack">{(d?.stack ?? []).slice(0, 3).join(' · ')}</span>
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
type Isle = { x: number; y: number; s: number; fill: string; sand: string[]; rings: string[]; trunk: string; leaves: string[]; mark: string[];
  lh: { tower: string; towerInk: string[]; bands: string[]; gallery: string[]; lantern: string; panes: string; roof: string; door: string; lx: number; ly: number; beamR: string; beamL: string } };
/** The island at the river mouth: sand, a palm, an X, and a lighthouse whose lamp turns as the boat comes in. */
function island(x: number, y: number, s: number): Isle {
  const rx = 160 * s, ry = 46 * s, pts: [number, number][] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, n = 1 + Math.sin(i * 2.3) * 0.07 + Math.cos(i * 1.1) * 0.05; pts.push([x + Math.cos(a) * rx * n, y + Math.sin(a) * ry * n]); }
  const fill = smooth([...pts, pts[0]]) + ' Z';
  const sand = gen.toPaths(gen.curve([...pts, pts[0], pts[1]], { seed: 8, roughness: 1.2, strokeWidth: 2 })).map((q) => q.d);
  const rings = [1.3, 1.62].flatMap((k, j) => gen.toPaths(gen.ellipse(x, y + 6 * s, rx * 2 * k, ry * 2 * k, { seed: 30 + j, roughness: 1.6, strokeWidth: 1.2 })).map((q) => q.d));
  // the palm, to the east
  const bx = x + 112 * s, by = y - 2 * s, tx = x + 88 * s, ty = y - 118 * s;
  const trunk = `M${bx} ${by} Q${x + 128 * s} ${y - 62 * s} ${tx} ${ty}`;
  const leaves = [[-70, 12], [-42, -18], [8, -30], [50, -10], [76, 20], [-18, 30]].map(([dx, dy]) => `M${tx} ${ty} q${dx * 0.5 * s} ${(dy - 34) * s} ${dx * s} ${(dy + 6) * s}`);
  // the lighthouse, to the west: a tapered striped tower, a gallery, a glass lantern and a roof
  const cx = x - 96 * s, base = y + 2 * s, H = 128 * s, b2 = 24 * s, t2 = 15 * s, top = base - H;
  const at = (f: number) => b2 + (t2 - b2) * f; // half-width at a height fraction
  const tower = `M${cx - b2} ${base} L${cx - t2} ${top} L${cx + t2} ${top} L${cx + b2} ${base} Z`;
  const towerInk = gen.toPaths(gen.linearPath([[cx - b2, base], [cx - t2, top], [cx + t2, top], [cx + b2, base]], { seed: 61, roughness: 0.9, strokeWidth: 2 })).map((q) => q.d);
  const bands = [0.16, 0.5].map((f) => { const f2 = f + 0.17, y1 = base - H * f, y2 = base - H * f2; return `M${cx - at(f)} ${y1} L${cx - at(f2)} ${y2} L${cx + at(f2)} ${y2} L${cx + at(f)} ${y1} Z`; });
  const gy = top - 4 * s;
  const gallery = [
    ...gen.toPaths(gen.linearPath([[cx - 24 * s, top], [cx + 24 * s, top]], { seed: 62, roughness: 0.8, strokeWidth: 2.4 })).map((q) => q.d),
    `M${cx - 22 * s} ${top} L${cx - 22 * s} ${gy - 8 * s} L${cx + 22 * s} ${gy - 8 * s} L${cx + 22 * s} ${top}`,
    ...[-11, 0, 11].map((k) => `M${cx + k * s} ${top} L${cx + k * s} ${gy - 8 * s}`),
  ];
  const ly = gy - 22 * s, lw = 11 * s;
  const lantern = `M${cx - lw} ${gy - 8 * s} L${cx - lw} ${ly - 12 * s} L${cx + lw} ${ly - 12 * s} L${cx + lw} ${gy - 8 * s} Z`;
  const panes = `M${cx} ${gy - 8 * s} L${cx} ${ly - 12 * s} M${cx - lw} ${ly} L${cx + lw} ${ly}`;
  const roof = `M${cx - 16 * s} ${ly - 12 * s} Q${cx} ${ly - 40 * s} ${cx + 16 * s} ${ly - 12 * s} Z M${cx} ${ly - 32 * s} L${cx} ${ly - 42 * s}`;
  const door = `M${cx - 6 * s} ${base} L${cx - 6 * s} ${base - 14 * s} Q${cx} ${base - 21 * s} ${cx + 6 * s} ${base - 14 * s} L${cx + 6 * s} ${base}`;
  const reach = 380 * s, spread = 46 * s;
  const beamR = `M${cx} ${ly} L${cx + reach} ${ly - spread} L${cx + reach} ${ly + spread * 0.9} Z`;
  const beamL = `M${cx} ${ly} L${cx - reach} ${ly - spread} L${cx - reach} ${ly + spread * 0.9} Z`;
  return { x, y, s, fill, sand, rings, trunk, leaves,
    mark: [`M${x - 2 * s} ${y + 8 * s} l${18 * s} ${14 * s}`, `M${x + 16 * s} ${y + 8 * s} l${-18 * s} ${14 * s}`],
    lh: { tower, towerInk, bands, gallery, lantern, panes, roof, door, lx: cx, ly, beamR, beamL } };
}
function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

type Geo = { w: number; h: number; c: string; banks: string[]; water: string[]; wash: string; flows: string[]; ripples: string[]; ropes: { d: string; stake: string; y: number }[]; narrow: boolean; isle: Isle };

export function River({ onOpen }: { onOpen: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), center = useRef<SVGPathElement>(null), boat = useRef<SVGGElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  // The list, oldest first, with a signpost wherever a new year (or the coursework) begins.
  const items = useMemo(() => {
    const out: ({ k: 'mark'; label: string } | { k: 'stop'; stop: Stop; d?: Dossier; n: number; nb: number })[] = [];
    let last = '', n = 0, nb = 0;
    for (const stop of JOURNEY) {
      const st = stretch(stop);
      if (st !== last) { out.push({ k: 'mark', label: st }); last = st; }
      const d = stop.kind === 'build' ? DOSSIERS.find((x) => x.id === stop.id) : undefined;
      if (stop.kind === 'build' && !d) continue;
      out.push({ k: 'stop', stop, d, n: n++, nb: stop.kind === 'build' ? ++nb : 0 });
    }
    return out;
  }, []);
  const builds = items.filter((i) => i.k === 'stop' && i.stop.kind === 'build').length;

  // Lay the river out from where the rafts actually sit, so it always bends away from the bank a raft is on.
  useEffect(() => {
    const el = box.current; if (!el) return;
    const build = () => {
      const w = el.clientWidth, h = el.clientHeight, narrow = w < 900;
      const rafts = Array.from(el.querySelectorAll<HTMLElement>('.raft-wrap')); // list items: offsets are measured from the river body
      const mid = narrow ? 30 : w / 2, A = narrow ? 12 : Math.min(150, w * 0.09), hw = narrow ? 14 : 34;
      const pts: [number, number][] = [[mid, 0]];
      rafts.forEach((r, i) => { const y = r.offsetTop + r.offsetHeight / 2; pts.push([mid + (narrow ? (i % 2 ? A : -A) : i % 2 ? -A : A), y]); });
      // The river runs straight down into the island's north beach.
      const ie = el.querySelector<HTMLElement>('.rv-isle'), is = narrow ? 0.62 : 1;
      const ix = narrow ? Math.min(w / 2, 150) : mid, iy = ie ? ie.offsetTop + ie.offsetHeight * 0.66 : h - 120;
      pts.push([(ix + pts[pts.length - 1][0]) / 2, iy - 230 * is], [ix, iy - 110 * is], [ix, iy - 60 * is]);
      const bank = (dx: number, sd: number) => gen.toPaths(gen.curve(pts.map(([x, y]) => [x + dx, y] as [number, number]), { seed: sd, roughness: 1.3, bowing: 1, strokeWidth: 2 })).map((q) => q.d);
      const ripples: string[] = [];
      for (let i = 1; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (k + 1) / 4, x = x0 + (x1 - x0) * t + (k - 1) * hw * 0.35, y = y0 + (y1 - y0) * t;
        ripples.push(`M${x - 9} ${y} q4.5 -4 9 0 t9 0`);
      }
      // Water: a pale wash, hand hatching drawn piece by piece (one long hatch fill leaves gaps), and the current.
      const dense: [number, number][] = [];
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6, [x0, y0] = pts[i], [x1, y1] = pts[i + 1], e = (1 - Math.cos(t * Math.PI)) / 2; dense.push([x0 + (x1 - x0) * e, y0 + (y1 - y0) * t]); }
      dense.push(pts[pts.length - 1]);
      const inset = hw - 4, wash = smooth(dense.map(([x, y]) => [x - inset, y] as [number, number])) + ' L' + dense.slice().reverse().map(([x, y]) => `${x + inset} ${y}`).join(' L') + ' Z';
      const water: string[] = [];
      for (let i = 0; i < dense.length - 1; i += 2) {
        const a = dense[i], b = dense[Math.min(dense.length - 1, i + 2)];
        const quad: [number, number][] = [[a[0] - inset, a[1]], [b[0] - inset, b[1]], [b[0] + inset, b[1]], [a[0] + inset, a[1]]];
        water.push(...gen.toPaths(gen.polygon(quad, { seed: 5 + i, stroke: 'none', fill: 'x', fillStyle: 'hachure', hachureGap: narrow ? 7 : 10, hachureAngle: -35, fillWeight: 1, roughness: 1.2 })).map((q) => q.d));
      }
      const flows = [-0.45, 0.05, 0.5].map((k) => smooth(dense.filter((_, i) => i % 2 === 0).map(([x, y]) => [x + k * hw, y] as [number, number])));
      // Mooring ropes, from each raft's inner edge to a stake on the near bank.
      const ropes = rafts.map((r, i) => {
        const y = r.offsetTop + Math.min(90, r.offsetHeight * 0.3), [rx] = pts[i + 1], left = narrow || i % 2 === 0;
        const ex = narrow ? r.offsetLeft : left ? r.offsetLeft + r.offsetWidth : r.offsetLeft, bx = narrow ? rx + hw : left ? rx - hw - 6 : rx + hw + 6;
        const sx = left && !narrow ? Math.min(ex, bx - 10) : ex, sag = 18 + Math.abs(bx - sx) * 0.08;
        return { d: `M${sx} ${y} Q${(sx + bx) / 2} ${y + sag} ${bx} ${y + 4}`, stake: `M${bx} ${y - 10} L${bx} ${y + 14}`, y };
      });
      setGeo({ w, h, c: smooth(pts), banks: [...bank(-hw, 17), ...bank(hw, 22)], water, wash, flows, ripples, ropes, narrow, isle: island(ix, iy, is) });
    };
    build();
    const ro = new ResizeObserver(build); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scroll draws the river and floats the boat; rafts drift in as it approaches and are tied up as it passes.
  useEffect(() => {
    const el = box.current, c = center.current, b = boat.current; if (!el || !c || !b || !geo) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const banks = el.querySelectorAll<SVGPathElement>('.rv-bank path'), rip = el.querySelectorAll<SVGPathElement>('.rv-rip path');
    const flow = el.querySelector<SVGRectElement>('.rv-flow'), isle = el.querySelector<SVGGElement>('.rv-isle-g');
    const ropes = el.querySelectorAll<SVGGElement>('.rv-rope'), wraps = el.querySelectorAll<HTMLElement>('.raft-wrap'), marks = el.querySelectorAll<HTMLElement>('.rv-mark');
    const L = c.getTotalLength(); let p = reduced ? 1 : 0, shown = p, t0 = performance.now();
    const place = () => {
      shown += (p - shown) * 0.12;
      banks.forEach((pa) => { pa.style.strokeDashoffset = String(1 - shown); });
      if (flow) flow.setAttribute('height', String(Math.max(0, shown * geo.h + 40)));
      rip.forEach((pa, i) => { pa.style.opacity = i / rip.length < shown ? '1' : '0'; });
      isle?.classList.toggle('near', shown > 0.8); isle?.classList.toggle('landed', shown > 0.985);
      const at = c.getPointAtLength(Math.max(0.001, shown) * L), ah = c.getPointAtLength(Math.min(L, shown * L + 2));
      ropes.forEach((r, i) => { const tied = at.y > geo.ropes[i].y - 30; r.classList.toggle('tied', tied); wraps[i]?.classList.toggle('tied', tied); });
      marks.forEach((m) => m.classList.toggle('passed', at.y > m.offsetTop - 20));
      const ang = Math.atan2(ah.y - at.y, ah.x - at.x) * 180 / Math.PI - 90, bob = reduced ? 0 : Math.sin((performance.now() - t0) / 500) * 3;
      b.setAttribute('transform', `translate(${at.x} ${at.y + bob}) rotate(${Math.max(-25, Math.min(25, ang * 0.35)) * Math.min(1, (1 - shown) * 8) + bob}) scale(${geo.narrow ? 0.45 : 1})`);
    };
    const st = ScrollTrigger.create({ trigger: el, start: 'top 75%', end: 'bottom 70%', onUpdate: (s) => { p = s.progress; } });
    gsap.ticker.add(place); place();
    const ctx = gsap.context(() => {
      if (reduced) return;
      // Each raft floats down from upstream and swings in to its bank, in order.
      gsap.utils.toArray<HTMLElement>('.raft-wrap').forEach((w, i) => {
        const from = geo.narrow ? 1 : i % 2 ? 1 : -1;
        gsap.fromTo(w, { y: -140, x: from * -60, rotate: from * -7, opacity: 0 }, { y: 0, x: 0, rotate: 0, opacity: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: w, start: 'top 92%', once: true } });
      });
    }, el);
    return () => { st.kill(); gsap.ticker.remove(place); ctx.revert(); };
  }, [geo]);

  return (
    <section id="river" className="rv">
      <header className="rv-head">
        <span className="mono">01 · DOWNSTREAM</span>
        <h2>Everything I&apos;ve built, <em>in the order it happened.</em></h2>
        <span className="hand">{builds} builds, an internship and four years at JUIT. Keep scrolling: the boat stops at each one, and the island at the end is today.</span>
      </header>
      <div className="rv-body" ref={box}>
        {geo && (
          <svg className="rv-svg" width={geo.w} height={geo.h} aria-hidden="true">
            <path ref={center} d={geo.c} className="rv-center" />
            <defs>
              <clipPath id="rv-flow"><rect className="rv-flow" x="0" y="0" width={geo.w} height={geo.h} /></clipPath>
              <radialGradient id="lh-glow"><stop offset="0" stopColor="#FFE9A8" stopOpacity="1" /><stop offset=".35" stopColor="#FFD36B" stopOpacity=".55" /><stop offset="1" stopColor="#FFD36B" stopOpacity="0" /></radialGradient>
              <linearGradient id="lh-beam-r" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#FFE6A0" stopOpacity=".75" /><stop offset="1" stopColor="#FFE6A0" stopOpacity="0" /></linearGradient>
              <linearGradient id="lh-beam-l" x1="1" x2="0" y1="0" y2="0"><stop offset="0" stopColor="#FFE6A0" stopOpacity=".75" /><stop offset="1" stopColor="#FFE6A0" stopOpacity="0" /></linearGradient>
            </defs>
            <g clipPath="url(#rv-flow)">
              <path className="rv-wash" d={geo.wash} />
              <g className="rv-water">{geo.water.map((d, i) => <path key={i} d={d} />)}</g>
              <g className="rv-current">{geo.flows.map((d, i) => <path key={i} d={d} style={{ animationDuration: `${7 + i * 1.7}s` }} />)}</g>
            </g>
            <g className="rv-bank">{geo.banks.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
            <g className="rv-rip">{geo.ripples.map((d, i) => <path key={i} d={d} />)}</g>
            {geo.ropes.map((r, i) => <g key={i} className="rv-rope"><path className="rope" d={r.d} pathLength={1} /><path className="stake" d={r.stake} /></g>)}
            <g className="rv-isle-g">
              <g className="isle-rings">{geo.isle.rings.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
              <path className="isle-fill" d={geo.isle.fill} />
              <g className="isle-sand">{geo.isle.sand.map((d, i) => <path key={i} d={d} pathLength={1} />)}</g>
              <path className="isle-trunk" d={geo.isle.trunk} pathLength={1} />
              <g className="isle-leaves" style={{ transformOrigin: `${geo.isle.x + 88 * geo.isle.s}px ${geo.isle.y - 118 * geo.isle.s}px` }}>{geo.isle.leaves.map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${0.5 + i * 0.08}s` }} />)}</g>
              <g className="isle-mark">{geo.isle.mark.map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${0.3 + i * 0.2}s` }} />)}</g>
              <g className="lh">
                <g className="lh-beams" style={{ transformOrigin: `${geo.isle.lh.lx}px ${geo.isle.lh.ly}px` }}>
                  <path className="lh-beam" d={geo.isle.lh.beamR} fill="url(#lh-beam-r)" />
                  <path className="lh-beam" d={geo.isle.lh.beamL} fill="url(#lh-beam-l)" />
                </g>
                <path className="lh-tower" d={geo.isle.lh.tower} />
                {geo.isle.lh.bands.map((d, i) => <path key={i} className="lh-band" d={d} />)}
                {geo.isle.lh.towerInk.map((d, i) => <path key={i} className="lh-ink" d={d} pathLength={1} />)}
                <path className="lh-door" d={geo.isle.lh.door} />
                <path className="lh-lantern" d={geo.isle.lh.lantern} />
                <circle className="lh-glow" cx={geo.isle.lh.lx} cy={geo.isle.lh.ly} r={42 * geo.isle.s} fill="url(#lh-glow)" />
                <path className="lh-panes" d={geo.isle.lh.panes} />
                {geo.isle.lh.gallery.map((d, i) => <path key={i} className="lh-gallery" d={d} />)}
                <path className="lh-roof" d={geo.isle.lh.roof} />
              </g>
              <text className="isle-ho" x={geo.isle.x + (geo.narrow ? 30 : 200) * geo.isle.s} y={geo.isle.y + (geo.narrow ? 120 : -60) * geo.isle.s} textAnchor={geo.narrow ? 'middle' : 'start'}>land ho!</text>
            </g>
            <g ref={boat}><Boat /></g>
          </svg>
        )}
        <ol className="rv-list">
          {(() => { let side = 0; return items.map((it) => it.k === 'mark'
            ? <li key={`m-${it.label}`} className="rv-mark" aria-hidden="true"><span className="rv-sign"><i className="post" />{it.label}</span></li>
            : <li key={it.stop.id} data-sort={it.stop.sort} className={`raft-wrap ${side++ % 2 ? 'r' : 'l'}`}><Raft stop={it.stop} d={it.d} n={it.n} nb={it.nb} onOpen={onOpen} /></li>); })()}
        </ol>
        <div className="rv-isle" aria-hidden="true" />
        <p className="rv-end hand"><Scribble amp={1.2}>that&apos;s the whole river,</Scribble> and the boat made it to today. The short list is just below ↓</p>
      </div>
    </section>
  );
}
