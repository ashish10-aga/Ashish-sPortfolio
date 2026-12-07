'use client';
import { useEffect, useRef, useState } from 'react';
import { scribble } from './ink';

/**
 * Text selection as a pen stroke. The browser's highlight box is hidden, and each selected
 * line gets a scribbled pen underline instead (a wobbly stroke that overshoots and flicks back): it follows your hand while you drag, and draws
 * itself left to right (line after line) when the selection comes from a double-click or the keyboard.
 */
type Line = { key: string; x: number; y: number; w: number; d: string[]; size: number; animate: boolean; delay: number; dur: number };

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 100000 + 1; }

export function PenSelect() {
  const [lines, setLines] = useState<Line[]>([]), [fading, setFading] = useState(false);
  const dragging = useRef(false), prev = useRef<Map<string, Line>>(new Map());

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const read = () => {
      raf = 0;
      const sel = getSelection();
      const node = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
      if (!sel || sel.isCollapsed || !sel.rangeCount || node?.closest('input, textarea, [contenteditable], .no-pen')) {
        if (prev.current.size) { setFading(true); setTimeout(() => { prev.current = new Map(); setLines([]); setFading(false); }, 250); }
        return;
      }
      setFading(false);
      // Merge the selection's rectangles into one span per visual line.
      const rows: { top: number; bottom: number; left: number; right: number }[] = [];
      for (const r of Array.from(sel.getRangeAt(0).getClientRects())) {
        if (r.width < 2 || r.height < 4) continue;
        const row = rows.find((q) => Math.abs(q.bottom - r.bottom) < r.height * 0.5);
        if (row) { row.left = Math.min(row.left, r.left); row.right = Math.max(row.right, r.right); row.top = Math.min(row.top, r.top); }
        else rows.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
      }
      rows.sort((a, b) => a.bottom - b.bottom);
      const next = new Map<string, Line>(); let t = 0;
      rows.forEach((r) => {
        const x = r.left + scrollX, y = r.bottom + scrollY + Math.max(2, (r.bottom - r.top) * 0.08), w = r.right - r.left;
        const key = `${Math.round(y)}:${Math.round(x)}`, old = prev.current.get(key);
        if (old && Math.abs(old.w - w) <= 1) { next.set(key, old); return; }
        const seed = hash(key), size = Math.min(3.2, Math.max(1.6, (r.bottom - r.top) * 0.07));
        const d = scribble(w, seed, Math.min(2, Math.max(1.1, (r.bottom - r.top) / 17)));
        const animate = !reduced && !dragging.current;
        const dur = Math.min(0.9, 0.18 + w / 900);
        next.set(key, { key: `${key}:${Math.round(w)}`, x, y, w, d, size, animate, delay: animate ? t : 0, dur });
        if (animate) t += dur * 1.35;
      });
      prev.current = next; setLines(Array.from(next.values()));
    };
    const onChange = () => { if (!raf) raf = requestAnimationFrame(read); };
    const down = (e: PointerEvent) => { if (e.button === 0) dragging.current = true; };
    const up = () => { dragging.current = false; };
    document.addEventListener('selectionchange', onChange); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('resize', onChange);
    return () => { document.removeEventListener('selectionchange', onChange); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('resize', onChange); cancelAnimationFrame(raf); };
  }, []);

  if (!lines.length) return null;
  return (
    <svg className={`pen-sel ${fading ? 'out' : ''}`} aria-hidden="true" style={{ height: document.documentElement.scrollHeight }}>
      <defs><filter id="pen-grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="4" /><feDisplacementMap in="SourceGraphic" scale="1.2" /></filter></defs>
      {lines.map((l) => (
        <g key={l.key} transform={`translate(${l.x} ${l.y})`} className={l.animate ? 'draw' : ''}>
          {l.d.map((p, i) => <path key={i} d={p} pathLength={1} strokeWidth={i ? l.size * 0.7 : l.size} style={l.animate ? { animationDelay: `${l.delay + i * l.dur}s`, animationDuration: `${i ? l.dur * 0.55 : l.dur}s` } : undefined} />)}
        </g>
      ))}
    </svg>
  );
}
