'use client';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { inkCurve, inkEllipse, inkLine, inkRect } from './ink';

/**
 * Margin doodles for the hero. Each one draws itself in, then "boils": it flips between three
 * hand-drawn takes of the same drawing, the way frame-by-frame animation wobbles.
 * Decorative only (aria-hidden), and still with reduced motion.
 */
type Make = (seed: number) => { d: string; pen?: boolean }[];

const ink = (ds: string[], pen = false) => ds.map((d) => ({ d, pen }));
const DOODLES: { id: string; w: number; h: number; make: Make; style: CSSProperties }[] = [
  { // paper plane with a looping dotted trail
    id: 'plane', w: 260, h: 150, style: { left: '3%', bottom: '4%' },
    make: (s) => [
      ...ink(inkCurve([[10, 120], [60, 140], [110, 90], [80, 60], [60, 90], [120, 110], [190, 60]], s, { strokeWidth: 1.4, roughness: 0.6 })).map((p) => ({ ...p, d: p.d })),
      ...ink([...inkLine(190, 60, 248, 30, s + 1), ...inkLine(248, 30, 206, 74, s + 2), ...inkLine(206, 74, 190, 60, s + 3), ...inkLine(248, 30, 214, 58, s + 4)], true),
    ],
  },
  { // coffee cup with steam
    id: 'cup', w: 110, h: 120, style: { left: '42%', bottom: '5%' },
    make: (s) => [
      ...ink([...inkRect(20, 56, 54, 50, s, { roughness: 1.6 }), ...inkEllipse(90, 80, 26, 26, s + 1), ...inkLine(10, 108, 86, 108, s + 2)]),
      ...ink([...inkCurve([[34, 48], [28, 36], [38, 24], [32, 10]], s + 3), ...inkCurve([[52, 48], [46, 36], [56, 24], [50, 10]], s + 4)], true),
    ],
  },
  { // star burst next to the name
    id: 'star', w: 90, h: 90, style: { left: '47%', top: '15%' },
    make: (s) => ink([0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i * Math.PI) / 3; return inkLine(45 + Math.cos(a) * 10, 45 + Math.sin(a) * 10, 45 + Math.cos(a) * 38, 45 + Math.sin(a) * 38, s + i, { roughness: 0.9 }); }), true),
  },
  { // a tiny model: scatter points and a fitted line (machine learning)
    id: 'fit', w: 150, h: 120, style: { right: '35%', bottom: '3%' },
    make: (s) => [
      ...ink([...inkLine(14, 104, 140, 104, s), ...inkLine(14, 104, 14, 10, s + 1)]),
      ...ink([[30, 84], [44, 76], [58, 70], [70, 56], [84, 60], [98, 42], [112, 36], [126, 24]].flatMap(([x, y], i) => inkEllipse(x, y, 7, 7, s + 10 + i, { roughness: 0.6 }))),
      ...ink(inkLine(22, 92, 136, 18, s + 30, { strokeWidth: 2.2 }), true),
    ],
  },
];

function Doodle({ make, w, h, style, id, on, boil }: (typeof DOODLES)[number] & { on: boolean; boil: number }) {
  const takes = useMemo(() => [make(11), make(29), make(47)], [make]);
  return (
    <svg className={`doodle dd-${id} ${on ? 'drawn' : ''}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={style} aria-hidden="true">
      {takes.map((t, k) => (
        <g key={k} style={{ opacity: k === boil ? 1 : 0 }}>
          {t.map((p, i) => <path key={i} d={p.d} pathLength={1} className={p.pen ? 'pen' : ''} style={k === 0 ? { transitionDelay: `${0.6 + i * 0.06}s` } : undefined} />)}
        </g>
      ))}
    </svg>
  );
}

export function Doodles() {
  const [on, setOn] = useState(false), [boil, setBoil] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 900);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => clearTimeout(t);
    let id = 0;
    const start = setTimeout(() => { id = window.setInterval(() => setBoil((b) => (b + 1) % 3), 170); }, 3200);
    return () => { clearTimeout(t); clearTimeout(start); clearInterval(id); };
  }, []);
  return <div className="doodles">{DOODLES.map((d) => <Doodle key={d.id} {...d} on={on} boil={on ? boil : 0} />)}</div>;
}
