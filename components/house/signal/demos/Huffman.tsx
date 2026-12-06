'use client';
import { useMemo, useState, type ReactElement } from 'react';

interface N { id: number; f: number; ch?: string; l?: N; r?: N }
const SAMPLES = ['abracadabra alakazam', 'huffman coding saves space', 'mississippi river', 'to be or not to be that is the question'];

function build(text: string) {
  const freq = new Map<string, number>(); for (const c of text) freq.set(c, (freq.get(c) ?? 0) + 1);
  let id = 0; const heap: N[] = [...freq].map(([ch, f]) => ({ ch, f, id: id++ }));
  if (!heap.length) return null;
  if (heap.length === 1) heap.push({ ch: undefined, f: 0, id: id++ });
  while (heap.length > 1) { heap.sort((a, b) => a.f - b.f || a.id - b.id); const a = heap.shift()!, b = heap.shift()!; heap.push({ f: a.f + b.f, l: a, r: b, id: id++ }); }
  const root = heap[0], codes = new Map<string, string>();
  const walk = (n: N, p: string) => { if (n.ch !== undefined) codes.set(n.ch, p || '0'); if (n.l) walk(n.l, p + '0'); if (n.r) walk(n.r, p + '1'); }; walk(root, '');
  return { root, codes, freq };
}
const show = (c: string) => (c === ' ' ? '␣' : c === '\n' ? '↵' : c);
function layout(root: N) {
  const pos = new Map<number, { x: number; y: number }>(); let leaf = 0, maxD = 0;
  const go = (n: N, d: number): number => { maxD = Math.max(maxD, d); let x: number; if (!n.l && !n.r) x = leaf++; else { const xs = [n.l, n.r].filter(Boolean).map((c) => go(c as N, d + 1)); x = xs.reduce((a, b) => a + b, 0) / xs.length; } pos.set(n.id, { x, y: d }); return x; };
  go(root, 0); return { pos, leaves: leaf, depth: maxD };
}

/** Huffman coding, running live in the browser. Edit the text and watch the tree, codes and savings change. */
export default function Huffman() {
  const [text, setText] = useState(SAMPLES[0]);
  const r = useMemo(() => build(text.slice(0, 300)), [text]);
  const info = useMemo(() => {
    if (!r) return null; const t = text.slice(0, 300); let bits = ''; for (const c of t) bits += r.codes.get(c); const orig = t.length * 8;
    let out = '', n = r.root; if (!n.l && !n.r) out = t; else for (const b of bits) { n = (b === '0' ? n.l : n.r) as N; if (n.ch !== undefined) { out += n.ch; n = r.root; } }
    return { bits, orig, comp: bits.length, ok: out === t, lay: layout(r.root) };
  }, [r, text]);
  if (!r || !info) return (<div className="lab"><textarea value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to compress" /><p className="lab-note">Type some text to begin.</p></div>);
  const { lay } = info, W = Math.max(320, lay.leaves * 54), H = (lay.depth + 1) * 64 + 20, X = (x: number) => 30 + (lay.leaves <= 1 ? W / 2 : (x / (lay.leaves - 1)) * (W - 60)), Y = (y: number) => 30 + y * 64;
  const rows = [...r.freq].sort((a, b) => b[1] - a[1]);
  const edges: ReactElement[] = [], nodes: ReactElement[] = [];
  const draw = (n: N) => { const a = lay.pos.get(n.id)!; [[n.l, '0'], [n.r, '1']].forEach(([c, b]) => { if (!c) return; const k = c as N, p = lay.pos.get(k.id)!; edges.push(<g key={`e${k.id}`}><line x1={X(a.x)} y1={Y(a.y)} x2={X(p.x)} y2={Y(p.y)} /><text x={(X(a.x) + X(p.x)) / 2 + (b === '0' ? -9 : 9)} y={(Y(a.y) + Y(p.y)) / 2}>{b as string}</text></g>); draw(k); });
    nodes.push(<g key={`n${n.id}`} className={n.ch !== undefined ? 'leaf' : ''}><circle cx={X(a.x)} cy={Y(a.y)} r="17" /><text x={X(a.x)} y={Y(a.y) + 4} textAnchor="middle">{n.ch !== undefined ? show(n.ch) : n.f}</text>{n.ch !== undefined && <text className="fq" x={X(a.x)} y={Y(a.y) + 32} textAnchor="middle">×{n.f}</text>}</g>); };
  draw(r.root);
  return (
    <div className="lab">
      <div className="lab-in"><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Text to compress" rows={3} />
        <div className="lab-chips">{SAMPLES.map((s) => <button key={s} onClick={() => setText(s)}>{s.slice(0, 18)}…</button>)}</div></div>
      <div className="lab-stats">
        <div><b>{info.orig}</b><span>bits as 8-bit text</span></div><div><b>{info.comp}</b><span>bits with Huffman</span></div>
        <div><b>{Math.max(0, Math.round((1 - info.comp / info.orig) * 100))}%</b><span>smaller</span></div><div className={info.ok ? 'ok' : 'bad'}><b>{info.ok ? 'PASS' : 'FAIL'}</b><span>decode round trip</span></div>
      </div>
      <div className="lab-grid">
        <div className="lab-tree" role="img" aria-label="Huffman tree"><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>{edges}{nodes}</svg></div>
        <table className="lab-table"><thead><tr><th>Symbol</th><th>Count</th><th>Code</th></tr></thead><tbody>{rows.map(([c, f]) => <tr key={c}><td>{show(c)}</td><td>{f}</td><td className="mono">{r.codes.get(c)}</td></tr>)}</tbody></table>
      </div>
      <p className="lab-bits mono">{info.bits.slice(0, 160)}{info.bits.length > 160 ? '…' : ''}</p>
    </div>
  );
}
