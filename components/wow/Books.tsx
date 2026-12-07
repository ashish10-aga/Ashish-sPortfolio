'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SKILLS } from '@/components/house/signal/data';
import { TOOL_NOTES } from '@/content/toolbox';

/**
 * The toolbox: four large notebooks on a horizontal shelf you swipe through. Each starts closed,
 * cloth covers stitched with gold thread. Open it: the first page carries only the subject, then the
 * index, then one spread per tool (the tool on the left page, how I used it on the right). Pages are
 * simulated as paper (see Sheet below). Behind the books, short hand-drawn strokes drift on a breeze
 * and curl into a slow vortex around the book.
 */

const W = 1.5, H = 2.0;
const COVERS = ['#8E2420', '#1F3A66', '#265E45', '#7E5410'];
const CT = 0.028;     // a hard cover board's thickness
const PT = 0.002;     // one sheet of paper: thin
const BASE = 0.002;   // the table

/**
 * A sheet of paper, simulated as two thin chains of particles (its near and far edges) pinned at the
 * spine: Verlet integration with gravity, heavy air drag and a weak bending stiffness, so it bows,
 * lags, floats and flops like paper instead of swinging like a stiff board. A "hand" carries the free
 * edge over on a turn (the near corner leads, so the sheet twists), then lets go and the paper falls.
 * The two covers are the exception: they are boards, so they swing round the spine without bending.
 */
const N = 40;
type Hand = { from: number; to: number; t: number; dur: number };
type Sheet = {
  front: THREE.Texture; back: THREE.Texture; side: 0 | 1; cover: boolean; th: number;
  A: Float32Array; Ap: Float32Array; B: Float32Array; Bp: Float32Array;
  hand: Hand | null; grab: number | null; grabB: number; awake: boolean; quiet: number;
};
type BookState = { sheets: Sheet[]; turned: number; still: boolean; lr: number[]; ll: number[] };

function restChain(side: 0 | 1, lift: number) {
  const c = new Float32Array((N + 1) * 2);
  for (let i = 0; i <= N; i++) { c[i * 2] = (side ? -1 : 1) * (i * W) / N; c[i * 2 + 1] = lift; }
  return c;
}
function newSheet(front: THREE.Texture, back: THREE.Texture, cover: boolean): Sheet {
  const A = restChain(0, 0), B = restChain(0, 0);
  return { front, back, side: 0, cover, th: 0, A, Ap: A.slice(), B, Bp: B.slice(), hand: null, grab: null, grabB: 0, awake: true, quiet: 0 };
}
/** Start a turn to `to`, from wherever the free edge is now. */
function flip(s: Sheet, to: 0 | 1) {
  const tipAng = s.cover ? s.th : Math.atan2(s.A[N * 2 + 1] - s.A[1], s.A[N * 2]);
  const from = Math.min(Math.PI, Math.max(0, tipAng < -0.5 ? Math.PI : tipAng));
  s.side = to; s.grab = null; s.awake = true; s.quiet = 0;
  s.hand = { from, to: to ? Math.PI : 0, t: 0, dur: (s.cover ? 0.75 : 0.55) + 0.25 * Math.abs((to ? Math.PI : 0) - from) / Math.PI };
}
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/* ── artwork ───────────────────────────────────────────────────────────── */
const PW = 900, PH = 1200;
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let grainCache: HTMLCanvasElement | null = null;
function grain() {
  if (grainCache) return grainCache;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, d = g.createImageData(256, 256), r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = 120 + r() * 120; d.data[i] = v; d.data[i + 1] = v * 0.97; d.data[i + 2] = v * 0.9; d.data[i + 3] = 10 + r() * 14; }
  g.putImageData(d, 0, 0);
  // a few paper fibres
  g.strokeStyle = 'rgba(120,100,70,.10)'; g.lineWidth = 0.7;
  for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.28, l = 6 + r() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + 3, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return (grainCache = c);
}
type Face = { c: HTMLCanvasElement; g: CanvasRenderingContext2D };
function page(draw: (g: CanvasRenderingContext2D) => void, ruled = true): Face {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FCF8EF'; g.fillRect(0, 0, PW, PH);
  if (ruled) {
    g.strokeStyle = 'rgba(70,110,170,.16)'; g.lineWidth = 2;
    for (let y = 170; y < PH - 60; y += 58) { g.beginPath(); g.moveTo(0, y); g.lineTo(PW, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,60,60,.22)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, PH); g.stroke();
  }
  g.fillStyle = '#1C1A17'; draw(g);
  return { c, g };
}
/** Finish a page: faint show-through of the other side, grain, the gutter's shadow and a hairline edge. */
function finish(f: Face, other: Face | null, gutterLeft: boolean) {
  const { g } = f;
  if (other) { g.save(); g.globalAlpha = 0.03; g.translate(PW, 0); g.scale(-1, 1); g.drawImage(other.c, 0, 0); g.restore(); }
  g.save(); g.fillStyle = g.createPattern(grain(), 'repeat')!; g.fillRect(0, 0, PW, PH); g.restore();
  const x0 = gutterLeft ? 0 : PW, grd = g.createLinearGradient(x0, 0, gutterLeft ? 90 : PW - 90, 0);
  grd.addColorStop(0, 'rgba(60,40,20,.20)'); grd.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = grd; g.fillRect(gutterLeft ? 0 : PW - 90, 0, 90, PH);
  g.strokeStyle = 'rgba(90,70,40,.22)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, PW - 3, PH - 3);
}
function tex(c: HTMLCanvasElement, flipBoth = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (flipBoth) { t.center.set(0.5, 0.5); t.rotation = Math.PI; }
  return t;
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = '', yy = y;
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > max && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy); return yy;
}
function scrib(g: CanvasRenderingContext2D, x: number, y: number, w: number, pen: string, lw = 6) {
  g.save(); g.strokeStyle = pen; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y - 4);
  for (let i = 0; i <= 12; i++) g.lineTo(x + (w * i) / 12, y + Math.sin(i * 1.7) * 4);
  g.lineTo(x + w + 10, y + 2); g.quadraticCurveTo(x + w * 0.7, y + 12, x + w * 0.45, y + 9); g.stroke(); g.restore();
}

/** Gold thread: a long, loose curve laid across the board, with a shadow under it and a glint on top. */
function threads(g: CanvasRenderingContext2D, w: number, h: number, seed: number, count: number, alpha = 1) {
  const r = rng(seed);
  const edge = () => { const s = Math.floor(r() * 4), u = r(); return s === 0 ? [u * w, -20] : s === 1 ? [w + 20, u * h] : s === 2 ? [u * w, h + 20] : [-20, u * h]; };
  for (let i = 0; i < count; i++) {
    const [x0, y0] = edge(), [x3, y3] = edge();
    const x1 = r() * w, y1 = r() * h, x2 = r() * w, y2 = r() * h, lw = 1.4 + r() * 2.6;
    const path = () => { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x1, y1, x2, y2, x3, y3); };
    g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
    path(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = lw + 1.6; g.translate(1.5, 2.5); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createLinearGradient(x0, y0, x3, y3);
    gr.addColorStop(0, '#9C7126'); gr.addColorStop(0.3, '#E9C56B'); gr.addColorStop(0.5, '#FFF0B8'); gr.addColorStop(0.7, '#D9AE4E'); gr.addColorStop(1, '#8F6620');
    path(); g.strokeStyle = gr; g.lineWidth = lw; g.stroke();
    path(); g.strokeStyle = 'rgba(255,246,210,.55)'; g.lineWidth = lw * 0.3; g.stroke();
    g.restore();
  }
}
function cloth(g: CanvasRenderingContext2D, w: number, h: number, color: string, seed: number) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  const r = rng(seed); g.lineWidth = 1;
  for (let y = 0; y < h; y += 3) { g.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let x = 0; x < w; x += 3) { g.strokeStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
const CW = 980, CH = 1340;
function coverFront(gi: number) {
  const s = SKILLS[gi], c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d')!;
  cloth(g, CW, CH, COVERS[gi], 11 + gi); threads(g, CW, CH, 101 + gi * 7, 26);
  // A gold-ruled plate with the subject stamped in foil.
  const px = 150, py = 430, pw = CW - 300, ph = 380;
  g.fillStyle = COVERS[gi]; g.fillRect(px, py, pw, ph); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(px, py, pw, ph);
  const gold = g.createLinearGradient(px, py, px + pw, py + ph); gold.addColorStop(0, '#B98A2E'); gold.addColorStop(0.45, '#F6DC8C'); gold.addColorStop(1, '#A47A26');
  g.strokeStyle = gold; g.lineWidth = 5; g.strokeRect(px + 14, py + 14, pw - 28, ph - 28); g.lineWidth = 2; g.strokeRect(px + 28, py + 28, pw - 56, ph - 56);
  g.fillStyle = gold; g.textAlign = 'center';
  g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillText(`NOTEBOOK  Nº ${gi + 1}`, CW / 2, py + 100);
  g.font = `italic 500 ${s.group.length > 12 ? 92 : 118}px "Fraunces Variable", serif`; g.fillText(s.group, CW / 2, py + 245);
  g.font = '600 26px "JetBrains Mono Variable", monospace'; g.fillText('ASHISH AGARWAL', CW / 2, py + 312);
  g.textAlign = 'start';
  return c;
}
function coverBack(gi: number) {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d')!;
  cloth(g, CW, CH, COVERS[gi], 31 + gi); threads(g, CW, CH, 503 + gi * 13, 24);
  const gold = g.createLinearGradient(0, CH - 260, CW, CH - 120); gold.addColorStop(0, '#B98A2E'); gold.addColorStop(0.5, '#F6DC8C'); gold.addColorStop(1, '#A47A26');
  g.fillStyle = COVERS[gi]; g.beginPath(); g.arc(CW / 2, CH / 2, 120, 0, 6.29); g.fill();
  g.strokeStyle = gold; g.lineWidth = 4; g.beginPath(); g.arc(CW / 2, CH / 2, 108, 0, 6.29); g.stroke();
  g.fillStyle = gold; g.textAlign = 'center'; g.font = 'italic 500 92px "Fraunces Variable", serif'; g.fillText('a·a', CW / 2, CH / 2 + 26);
  g.font = '600 24px "JetBrains Mono Variable", monospace'; g.fillText('THE TOOLBOX · 2026', CW / 2, CH - 130); g.textAlign = 'start';
  return c;
}
/** Endpaper: the inside of a cover, a pale wash of the cover with the threads showing faintly. */
function endpaper(gi: number, seed: number) {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d')!;
  g.fillStyle = '#F4EEDF'; g.fillRect(0, 0, CW, CH);
  g.globalAlpha = 0.12; g.fillStyle = COVERS[gi]; g.fillRect(0, 0, CW, CH); g.globalAlpha = 1;
  threads(g, CW, CH, seed, 18, 0.35);
  g.fillStyle = g.createPattern(grain(), 'repeat')!; g.fillRect(0, 0, CW, CH);
  // the cover cloth folded over at the edges
  g.strokeStyle = COVERS[gi]; g.lineWidth = 36; g.strokeRect(0, 0, CW, CH);
  return c;
}

function buildBook(gi: number, pen: string): BookState {
  const s = SKILLS[gi], faces: Face[] = [], n = s.items.length;
  // The first page: left empty, with just the subject written on it (as every notebook at school had).
  faces.push(page((g) => {
    g.textAlign = 'center'; g.fillStyle = pen; g.font = '600 132px Caveat, cursive'; g.fillText(s.group, PW / 2, 520);
    const w = Math.min(PW - 240, g.measureText(s.group).width); scrib(g, PW / 2 - w / 2, 560, w, pen, 5);
    g.fillStyle = '#2B2722'; g.font = '500 54px Caveat, cursive'; g.fillText('Ashish Agarwal', PW / 2, 690);
    g.fillStyle = '#8A8378'; g.font = '500 26px "JetBrains Mono Variable", monospace'; g.fillText(`NOTEBOOK ${gi + 1} OF ${SKILLS.length}`, PW / 2, 760);
    g.textAlign = 'start';
  }, false));
  // Back of it, on the left: the printed INDEX table, filled in by hand.
  faces.push(page((g) => {
    g.fillStyle = '#2D4A7A'; g.font = '600 54px "Fraunces Variable", serif'; g.textAlign = 'center'; g.fillText('INDEX', PW / 2, 130); g.textAlign = 'start';
    const cols = [70, 180, 640, 760, PW - 60], top = 180, row = 74, rows = 12;
    g.strokeStyle = 'rgba(45,74,122,.55)'; g.lineWidth = 2;
    g.strokeRect(cols[0], top, cols[4] - cols[0], row * (rows + 1));
    for (let r = 1; r <= rows; r++) { g.beginPath(); g.moveTo(cols[0], top + r * row); g.lineTo(cols[4], top + r * row); g.stroke(); }
    for (const x of cols.slice(1, 4)) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + row * (rows + 1)); g.stroke(); }
    g.fillStyle = '#2D4A7A'; g.font = '600 24px "JetBrains Mono Variable", monospace';
    ['S.No.', 'TOPIC', 'PAGE', 'SIGN'].forEach((h, i) => g.fillText(h, cols[i] + 16, top + 46));
    s.items.forEach((it, i) => {
      const y = top + (i + 1) * row + 52; g.fillStyle = '#1C1A17'; g.font = '500 46px Caveat, cursive';
      g.fillText(String(i + 1), cols[0] + 34, y); g.fillText(it, cols[1] + 18, y); g.fillText(String(i + 1), cols[2] + 40, y);
      g.save(); g.strokeStyle = pen; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); // a teacher's tick
      g.moveTo(cols[3] + 30, y - 18); g.lineTo(cols[3] + 46, y); g.lineTo(cols[3] + 84, y - 38); g.stroke(); g.restore();
    });
  }, false));
  // Right: the title page.
  faces.push(page((g) => {
    g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillStyle = pen; g.fillText(`BOOK ${gi + 1} OF ${SKILLS.length}`, 110, 250);
    g.fillStyle = '#1C1A17'; g.font = 'italic 500 104px "Fraunces Variable", serif';
    s.group.split(' ').forEach((w, i) => g.fillText(w, 110, 400 + i * 108));
    const y0 = 440 + s.group.split(' ').length * 108;
    g.font = '500 54px Caveat, cursive'; g.fillStyle = pen; g.fillText(s.blurb, 110, y0);
    g.fillStyle = '#3A352E'; g.font = '500 36px "Instrument Sans Variable", sans-serif';
    wrap(g, `${n} tools, one spread each: the tool on the left page, how I used it on the right.`, 110, y0 + 100, PW - 220, 52);
    g.font = '500 42px Caveat, cursive'; g.fillStyle = pen; g.fillText('turn the page →', PW - 340, PH - 80);
  }));
  s.items.forEach((it, i) => {
    const nt = TOOL_NOTES[it];
    faces.push(page((g) => { // left: the tool
      g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillStyle = '#8A8378'; g.fillText(`TOOL ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`, 100, 130);
      g.fillStyle = '#1C1A17'; g.font = `500 ${it.length > 11 ? 104 : 140}px "Fraunces Variable", serif`;
      const y = wrap(g, it, 100, 420, PW - 180, 130);
      scrib(g, 106, y + 44, Math.min(PW - 210, g.measureText(it).width), pen);
      g.font = '600 46px Caveat, cursive'; g.fillStyle = pen; g.fillText(s.group.toLowerCase(), 106, y + 150);
      if (nt?.where.length) { g.fillStyle = '#5E574C'; g.font = '500 30px "JetBrains Mono Variable", monospace'; g.fillText('SEEN IN', 106, PH - 220); g.font = '500 40px Caveat, cursive'; g.fillStyle = '#1C1A17'; wrap(g, nt.where.join(' · '), 106, PH - 160, PW - 190, 50); }
      g.font = '500 32px Caveat, cursive'; g.fillStyle = '#8A8378'; g.fillText(String(i * 2 + 2), PW / 2, PH - 40);
    }));
    faces.push(page((g) => { // right: how it was used
      g.font = '700 64px Caveat, cursive'; g.fillStyle = pen; g.fillText('how I used it', 100, 140);
      g.fillStyle = '#1C1A17'; g.font = '500 44px "Instrument Sans Variable", sans-serif';
      const y = wrap(g, nt?.how ?? '—', 100, 270, PW - 170, 58);
      if (nt?.where.length) { g.font = '600 46px Caveat, cursive'; g.fillStyle = pen; g.fillText('→ ' + nt.where[0], 100, Math.min(PH - 120, y + 116)); }
      g.font = '500 32px Caveat, cursive'; g.fillStyle = '#8A8378'; g.fillText(String(i * 2 + 3), PW / 2, PH - 40);
    }));
  });
  faces.push(page((g) => { g.font = '600 60px Caveat, cursive'; g.fillStyle = pen; g.fillText('the end of this book.', 150, 560); g.font = '500 44px Caveat, cursive'; g.fillStyle = '#1C1A17'; g.fillText('swipe for the next one →', 170, 640); }));
  if (faces.length % 2) faces.push(page(() => {}, false));
  // Faces alternate right (front of a sheet) and left (its back).
  const plain = faces.map((f) => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; c.getContext('2d')!.drawImage(f.c, 0, 0); return c; });
  faces.forEach((f, i) => finish(f, { c: plain[i ^ 1], g: f.g }, i % 2 === 0));
  const sheets: Sheet[] = [newSheet(tex(coverFront(gi)), tex(endpaper(gi, 71 + gi), true), true)];
  for (let i = 0; i < faces.length; i += 2) sheets.push(newSheet(tex(faces[i].c), tex(faces[i + 1].c), false));
  sheets.push(newSheet(tex(endpaper(gi, 91 + gi)), tex(coverBack(gi), true), true));
  // Resting heights: on the right a sheet lies on everything after it, on the left on everything before it.
  const th = sheets.map((x) => (x.cover ? CT + 0.003 : PT)), lr: number[] = [], ll: number[] = [];
  sheets.forEach((_, i) => { lr.push(BASE + th.slice(i + 1).reduce((a, b) => a + b, 0)); ll.push(BASE + th.slice(0, i).reduce((a, b) => a + b, 0)); });
  sheets.forEach((x, i) => { const c = restChain(0, lr[i]); x.A.set(c); x.Ap.set(c); x.B.set(c); x.Bp.set(c); });
  return { sheets, turned: 0, still: false, lr, ll };
}

/* ── one sheet of paper ─────────────────────────────────────────────── */
const STEP = 1 / 120, GRAV = -2.9, DRAG = 0.982, BEND = 0.024, ITER = 12, L = W / N;
/** Height of the spine end of a sheet: rises from its right-hand stack to its left-hand one as it turns. */
function hinge(s: Sheet, lr: number, ll: number) {
  const a = s.cover ? s.th : Math.atan2(s.A[N * 2 + 1] - s.A[1], s.A[N * 2]);
  const k = Math.min(1, Math.max(0, a / Math.PI)); return lr + (ll - lr) * (0.5 - Math.cos(k * Math.PI) / 2);
}
function simulate(s: Sheet, lr: number, ll: number, h: number) {
  const hd = s.hand, pin = hinge(s, lr, ll);
  if (s.cover) { // a board: it swings, it doesn't bend
    if (s.grab !== null) s.th += (s.grab - s.th) * 0.25;
    else if (hd) s.th = hd.from + (hd.to - hd.from) * ease(Math.min(1, hd.t / hd.dur));
    else s.th = s.side ? Math.PI : 0;
    const c = Math.cos(s.th), sn = Math.sin(s.th);
    s.Ap.set(s.A); s.Bp.set(s.B);
    for (let i = 0; i <= N; i++) { s.A[i * 2] = c * i * L; s.A[i * 2 + 1] = pin + sn * i * L; }
    s.B.set(s.A);
    if (hd) { hd.t += h; if (hd.t > hd.dur + 0.2) s.hand = null; }
    return;
  }
  for (const [P, Q, lag] of [[s.A, s.Ap, 0], [s.B, s.Bp, 0.075]] as const) {
    // Integrate: carry velocity (with air drag), add gravity.
    for (let i = 1; i <= N; i++) {
      const x = P[i * 2], y = P[i * 2 + 1], vx = (x - Q[i * 2]) * DRAG, vy = (y - Q[i * 2 + 1]) * DRAG;
      Q[i * 2] = x; Q[i * 2 + 1] = y; P[i * 2] = x + vx; P[i * 2 + 1] = y + vy + GRAV * h * h;
    }
    // The hand: pulls the free edge along an arc over the spine (the far edge follows a moment later).
    let phi: number | null = null, pull = 0;
    if (s.grab !== null) { phi = lag ? s.grabB : s.grab; pull = 0.45; }
    else if (hd) { const k = Math.min(1, Math.max(0, (hd.t - lag) / hd.dur)); if (k < 0.78) { phi = hd.from + (hd.to - hd.from) * ease(k); pull = 0.3; } }
    if (phi !== null) {
      const tx = Math.cos(phi) * W * 0.9, ty = pin + Math.sin(phi) * W * 0.62;
      P[N * 2] += (tx - P[N * 2]) * pull; P[N * 2 + 1] += (ty - P[N * 2 + 1]) * pull;
    }
    for (let it = 0; it < ITER; it++) {
      P[0] = 0; P[1] = pin;
      for (let i = 0; i < N; i++) { // keep the paper from stretching
        const ax = P[i * 2], ay = P[i * 2 + 1], bx = P[i * 2 + 2], by = P[i * 2 + 3], dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, e = (d - L) / d;
        if (i === 0) { P[2] -= dx * e; P[3] -= dy * e; } else { P[i * 2] += dx * e * 0.5; P[i * 2 + 1] += dy * e * 0.5; P[i * 2 + 2] -= dx * e * 0.5; P[i * 2 + 3] -= dy * e * 0.5; }
      }
      for (let i = 1; i < N; i++) { // a little bending stiffness, so it bows instead of creasing
        const px = 2 * P[i * 2] - P[i * 2 - 2], py = 2 * P[i * 2 + 1] - P[i * 2 - 1];
        P[i * 2 + 2] += (px - P[i * 2 + 2]) * BEND; P[i * 2 + 3] += (py - P[i * 2 + 3]) * BEND;
      }
      for (let i = 1; i <= N; i++) { // whichever stack is underneath, with friction
        const fl = P[i * 2] >= 0 ? lr : ll;
        if (P[i * 2 + 1] < fl) { P[i * 2 + 1] = fl; Q[i * 2 + 1] = fl; Q[i * 2] = P[i * 2] - (P[i * 2] - Q[i * 2]) * 0.5; }
      }
    }
  }
  if (hd) { hd.t += h; if (hd.t > hd.dur + 0.4) s.hand = null; }
}
function settle(s: Sheet, lift: number) {
  const c = restChain(s.side, lift); s.A.set(c); s.B.set(c); s.Ap.set(c); s.Bp.set(c); s.hand = null; s.th = s.side ? Math.PI : 0;
}

function usePhysics(sheet: Sheet, index: number, book: BookState, draw: () => void) {
  const acc = useRef(0);
  useFrame((_, dt) => {
    const lr = book.lr[index], ll = book.ll[index];
    if (book.still) settle(sheet, sheet.side ? ll : lr);
    else if (sheet.awake) {
      acc.current += Math.min(dt, 0.05);
      while (acc.current >= STEP) { simulate(sheet, lr, ll, STEP); acc.current -= STEP; }
      // Sleep once the paper has come to rest.
      let mv = 0; for (let i = 0; i < sheet.A.length; i++) mv = Math.max(mv, Math.abs(sheet.A[i] - sheet.Ap[i]), Math.abs(sheet.B[i] - sheet.Bp[i]));
      sheet.quiet = mv < 2e-5 && !sheet.hand && sheet.grab === null ? sheet.quiet + 1 : 0;
      if (sheet.quiet > 40) sheet.awake = false;
    } else return;
    draw();
  });
}

function Page({ sheet, index, book }: { sheet: Sheet; index: number; book: BookState }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(W, H, N, 8), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const front = useMemo(() => new THREE.MeshStandardMaterial({ map: sheet.front, emissiveMap: sheet.front, emissive: '#ffffff', emissiveIntensity: 0.2, roughness: 0.95, side: THREE.FrontSide }), [sheet.front]);
  const back = useMemo(() => { sheet.back.wrapS = THREE.RepeatWrapping; sheet.back.repeat.x = -1; sheet.back.offset.x = 1; return new THREE.MeshStandardMaterial({ map: sheet.back, emissiveMap: sheet.back, emissive: '#ffffff', emissiveIntensity: 0.2, roughness: 0.95, side: THREE.BackSide }); }, [sheet.back]);
  usePhysics(sheet, index, book, () => {
    const pos = geo.attributes.position as THREE.BufferAttribute, du = W / N;
    for (let v = 0; v < pos.count; v++) {
      const ix = Math.round((base[v * 3] + W / 2) / du), t = (base[v * 3 + 1] + H / 2) / H; // t = 0 near edge, 1 far edge
      const x = sheet.A[ix * 2] + (sheet.B[ix * 2] - sheet.A[ix * 2]) * t, y = sheet.A[ix * 2 + 1] + (sheet.B[ix * 2 + 1] - sheet.A[ix * 2 + 1]) * t;
      pos.setXYZ(v, x, y, -base[v * 3 + 1]);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  });
  return (<group><mesh geometry={geo} material={front} castShadow receiveShadow /><mesh geometry={geo} material={back} castShadow /></group>);
}

/** A hard cover: a cloth-bound board, gold threads on the outside, endpaper inside. */
function Board({ sheet, index, book, gi }: { sheet: Sheet; index: number; book: BookState; gi: number }) {
  const pivot = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color: new THREE.Color(COVERS[gi]).multiplyScalar(0.8), roughness: 0.8 });
    const top = new THREE.MeshStandardMaterial({ map: sheet.front, roughness: 0.75 }), bottom = new THREE.MeshStandardMaterial({ map: sheet.back, roughness: 0.75 });
    return [edge, edge, top, bottom, edge, edge];
  }, [sheet.front, sheet.back, gi]);
  usePhysics(sheet, index, book, () => {
    const p = pivot.current; if (!p) return;
    p.position.y = hinge(sheet, book.lr[index], book.ll[index]) + CT / 2; p.rotation.z = sheet.th;
  });
  return (
    <group ref={pivot} position={[0, book.lr[index] + CT / 2, 0]}>
      <mesh position={[(W + 0.05) / 2, 0, 0]} material={mats} castShadow receiveShadow><boxGeometry args={[W + 0.05, CT, H + 0.1]} /></mesh>
    </group>
  );
}

function Book({ gi, state, onTurn }: { gi: number; state: BookState; onTurn: (dir: 1 | -1) => void }) {
  const g = useRef<THREE.Group>(null), slide = useRef<THREE.Group>(null), drag = useRef<{ x: number; moved: boolean; s?: Sheet } | null>(null);
  const { size, camera, pointer } = useThree();
  const total = state.sheets.length, thick = state.lr[0] + CT - BASE;
  // Fit the open book to the canvas whatever its shape.
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera, t = Math.tan((c.fov * Math.PI) / 360), aspect = size.width / size.height;
    const dist = Math.max((W * 2 + 0.3) / (2 * t * aspect), (H + 0.3) / (2 * t)) * 1.0, tilt = 1.12;
    c.position.set(0, dist * Math.sin(tilt), dist * Math.cos(tilt)); c.lookAt(0, 0, 0.06); c.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useFrame((_, dt) => {
    // A closed book slides to the middle; an open one sits with its spine in the middle.
    if (slide.current) { const want = state.turned === 0 ? -W / 2 : state.turned >= total ? W / 2 : 0; slide.current.position.x += (want - slide.current.position.x) * Math.min(1, dt * 3.2); }
    // The book leans gently toward the pointer.
    if (!g.current || state.still) return; const k = Math.min(1, dt * 4); g.current.rotation.x += (pointer.y * 0.06 - g.current.rotation.x) * k; g.current.rotation.z += (-pointer.x * 0.04 - g.current.rotation.z) * k;
  });
  const span = () => size.width * 0.3;
  const down = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); (e.target as Element)?.setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, moved: false }; };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.x) / span();
    if (!d.moved && Math.abs(dx) > 0.04) { d.moved = true; d.s = dx < 0 ? state.sheets[state.turned] : state.sheets[state.turned - 1]; if (d.s) { d.s.hand = null; d.s.awake = true; d.s.grabB = d.s.side ? Math.PI : 0; } }
    // While held, your hand holds the free edge; the far edge follows a beat later.
    const s = d.s; if (!s) return;
    s.grab = THREE.MathUtils.clamp(s.side ? Math.PI - dx * Math.PI : -dx * Math.PI, 0, Math.PI);
    s.grabB += (s.grab - s.grabB) * 0.25; s.awake = true;
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (!d.moved) { const x = e.point.x - (slide.current?.position.x ?? 0); onTurn(state.turned === 0 ? 1 : state.turned >= total ? -1 : x > 0 ? 1 : -1); return; }
    const s = d.s; if (!s || s.grab === null) return;
    // Let go: past the spine it goes over, otherwise it falls back. The flick direction helps.
    const vx = s.A[N * 2] - s.Ap[N * 2], over = s.A[N * 2] + vx * 8 < 0, fwd = state.sheets.indexOf(s) === state.turned;
    s.grab = null;
    if (fwd && over) onTurn(1); else if (!fwd && !over) onTurn(-1); else flip(s, s.side);
  };
  const dark = new THREE.Color(COVERS[gi]).multiplyScalar(0.6);
  return (
    <group ref={g}>
      <group ref={slide} position={[-W / 2, 0, 0]}>
        {/* the spine: cloth over the back of the pages */}
        <mesh position={[0, BASE + thick / 2, 0]} castShadow><boxGeometry args={[0.05, thick, H + 0.1]} /><meshStandardMaterial color={dark} roughness={0.8} /></mesh>
        {state.sheets.map((s, i) => (s.cover ? <Board key={i} sheet={s} index={i} book={state} gi={gi} /> : <Page key={i} sheet={s} index={i} book={state} />))}
      </group>
      <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} onPointerDown={down} onPointerMove={move} onPointerUp={up}
        onPointerOver={() => { document.body.style.cursor = 'grab'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
        <planeGeometry args={[W * 2 + 0.3, H + 0.3]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ── the breeze: short hand-drawn strokes drifting on the wind, curling round the book ── */
type Gust = { x: number; y: number; len: number; amp: number; ph: number; sp: number; life: number; age: number; vx: number; vy: number; w: number; pen: boolean };
function Wind({ shelf, active }: { shelf: React.RefObject<HTMLDivElement | null>; active: number }) {
  const cv = useRef<HTMLCanvasElement>(null), act = useRef(active);
  useEffect(() => { act.current = active; }, [active]);
  useEffect(() => {
    const c = cv.current, sh = shelf.current; if (!c || !sh) return;
    const g = c.getContext('2d')!, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, vis = false, w = 0, h = 0, dpr = 1, gust = 0, lastX = sh.scrollLeft, last = performance.now();
    const size = () => { dpr = Math.min(2, devicePixelRatio); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; };
    size();
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const spawn = (anywhere: boolean): Gust => ({ x: anywhere ? rnd(-60, w) : rnd(-120, -20), y: rnd(h * 0.04, h * 0.92), len: rnd(34, 110), amp: rnd(2.5, 7), ph: rnd(0, 6.28), sp: rnd(2, 4.5), life: rnd(5, 11), age: anywhere ? rnd(0, 6) : 0, vx: rnd(14, 34), vy: 0, w: rnd(1.4, 2.4), pen: Math.random() < 0.18 });
    const count = () => Math.round(Math.min(70, Math.max(26, (w * h) / 16000)));
    let flock = Array.from({ length: count() }, () => spawn(true));
    const draw = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      const ink = getComputedStyle(c).color, pen = getComputedStyle(c).getPropertyValue('--pen').trim() || ink;
      const dx = sh.scrollLeft - lastX; lastX = sh.scrollLeft; gust = Math.min(1, gust * 0.95 + Math.abs(dx) * 0.003);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
      const cx = w / 2, cy = h * 0.42, R = Math.min(w * 0.42, 560);
      for (const p of flock) {
        // Drift with the breeze; near the book the air swirls round it (a slow vortex).
        const rx = p.x - cx, ry = (p.y - cy) * 1.6, d = Math.hypot(rx, ry), k = d < R ? Math.pow(1 - d / R, 1.5) : 0;
        const tx = -ry / (d || 1), ty = rx / (d || 1) / 1.6;
        const wantX = p.vx * (1 + gust * 2) + tx * k * 46, wantY = Math.sin(now / 1600 + p.ph) * 6 + ty * k * 46;
        p.x += wantX * dt; p.y += wantY * dt; p.age += dt; p.ph += p.sp * dt;
        if (p.age > p.life || p.x > w + 140) Object.assign(p, spawn(false), { x: rnd(-140, w * 0.3) });
        // Fade in and out over its life; draw as a short wave pointing along its motion.
        const a = Math.min(1, p.age / 1.2, (p.life - p.age) / 1.5), ang = Math.atan2(wantY, wantX), ca = Math.cos(ang), sa = Math.sin(ang);
        g.beginPath();
        for (let i = 0; i <= 12; i++) {
          const u = i / 12, along = (u - 0.5) * p.len, off = Math.sin(u * 6.28 * 0.9 + p.ph) * p.amp * Math.sin(u * Math.PI);
          const px = p.x + along * ca - off * sa, py = p.y + along * sa + off * ca;
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.strokeStyle = p.pen ? pen : ink; g.globalAlpha = Math.max(0, a) * (p.pen ? 0.45 : 0.22); g.lineWidth = p.w; g.stroke();
      }
      g.globalAlpha = 1;
      if (vis && !reduced) raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(draw); }, { rootMargin: '100px' });
    io.observe(c);
    const onResize = () => { size(); flock = Array.from({ length: count() }, () => spawn(true)); };
    addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', onResize); };
  }, [shelf]);
  return <canvas ref={cv} className="wind" aria-hidden="true" />;
}

function softwareGL() {
  if (new URLSearchParams(location.search).has('gl')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/.test(r);
  } catch { return true; }
}

/** One slide on the shelf. Its 3D canvas only exists while the slide is near the screen. */
function Slide({ gi, state, near, onTurn }: { gi: number; state: BookState | null; near: boolean; onTurn: (dir: 1 | -1) => void }) {
  const s = SKILLS[gi], n = state?.sheets.length ?? 0, t = state?.turned ?? 0, k = s.items.length;
  // turned: 0 closed · 1 first page · 2 index + title · 3..k+2 one tool each · k+3 the end · k+4 closed (back)
  const item = t >= 3 && t <= k + 2 ? s.items[t - 3] : null;
  const where = t === 0 ? 'cover' : t === 1 ? 'first page' : t === 2 ? 'index' : item ? `${t - 2} / ${k}` : t >= n ? 'back cover' : 'end';
  return (
    <article className="slide" data-i={gi} aria-roledescription="book" aria-label={`${s.group}, book ${gi + 1} of ${SKILLS.length}`} style={{ ['--cover' as string]: COVERS[gi] }}>
      <div className="slide-stage">
        {state && near ? (
          <Canvas shadows flat dpr={[1, 2]} camera={{ fov: 30, position: [0, 6, 3] }} gl={{ antialias: true, alpha: true }}>
            <ambientLight intensity={1.2} />
            <directionalLight position={[2.5, 7, 3.5]} intensity={1.0} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-radius={6} shadow-bias={-0.0004} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><planeGeometry args={[12, 8]} /><shadowMaterial opacity={0.16} /></mesh>
            <Book gi={gi} state={state} onTurn={onTurn} />
          </Canvas>
        ) : state ? null : <div className="slide-flat" />}
      </div>
      <figure className="book-cap">
        <figcaption><b>{s.group}</b><span aria-live="polite">{item ? <><strong>{item}</strong>: {TOOL_NOTES[item]?.how}</> : s.items.join(', ')}</span></figcaption>
        {state && <div className="book-btns">
          <button onClick={() => onTurn(-1)} disabled={t === 0} aria-label={`${s.group}: previous page`}>‹</button>
          <span className="mono">{where}</span>
          <button onClick={() => onTurn(1)} disabled={t >= n} aria-label={`${s.group}: next page`}>›</button>
        </div>}
      </figure>
    </article>
  );
}

export function Books({ theme }: { theme: string }) {
  const host = useRef<HTMLDivElement>(null), shelf = useRef<HTMLDivElement>(null);
  const [books, setBooks] = useState<BookState[] | null>(null), [gpu, setGpu] = useState<boolean | null>(null);
  const [near, setNear] = useState<Set<number>>(new Set([0])), [active, setActive] = useState(0), [, bump] = useState(0);
  useEffect(() => setGpu(!softwareGL()), []);
  useEffect(() => {
    if (!gpu) return;
    let live = true;
    const pen = getComputedStyle(host.current!).getPropertyValue('--pen').trim() || '#D23F27', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (document.fonts?.ready ?? Promise.resolve()).then(() => { if (live) setBooks(SKILLS.map((_, gi) => ({ ...buildBook(gi, pen), still }))); });
    return () => { live = false; };
  }, [gpu, theme]);
  // Which slides are on (or next to) the screen, and which one is centred.
  useEffect(() => {
    const sh = shelf.current; if (!sh) return;
    const io = new IntersectionObserver((es) => setNear((prev) => { const n = new Set(prev); es.forEach((e) => { const i = Number((e.target as HTMLElement).dataset.i); if (e.isIntersecting) n.add(i); else n.delete(i); }); return n; }), { root: sh, rootMargin: '0px 60% 0px 60%' });
    const center = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }), { root: sh, threshold: 0.6 });
    sh.querySelectorAll('.slide').forEach((s) => { io.observe(s); center.observe(s); });
    return () => { io.disconnect(); center.disconnect(); };
  }, []);
  const turn = (gi: number, dir: 1 | -1) => {
    const b = books?.[gi]; if (!b) return;
    if (dir > 0 && b.turned < b.sheets.length) { flip(b.sheets[b.turned], 1); b.turned++; }
    else if (dir < 0 && b.turned > 0) { b.turned--; flip(b.sheets[b.turned], 0); }
    bump((x) => x + 1);
  };
  const go = (i: number) => { const sh = shelf.current, el = sh?.querySelectorAll<HTMLElement>('.slide')[i]; if (sh && el) sh.scrollTo({ left: el.offsetLeft - (sh.clientWidth - el.clientWidth) / 2, behavior: 'smooth' }); };
  // Drag the empty shelf with a mouse to slide it; touch and trackpads scroll it natively.
  useEffect(() => {
    const sh = shelf.current; if (!sh) return;
    let x0 = 0, l0 = 0, on = false;
    const dn = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || (e.target as Element).closest('canvas, button')) return; on = true; x0 = e.clientX; l0 = sh.scrollLeft; sh.classList.add('dragging'); };
    const mv = (e: PointerEvent) => { if (on) sh.scrollLeft = l0 - (e.clientX - x0); };
    const up = () => { if (!on) return; on = false; sh.classList.remove('dragging'); };
    sh.addEventListener('pointerdown', dn); addEventListener('pointermove', mv); addEventListener('pointerup', up);
    return () => { sh.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  }, []);
  return (
    <div className="books" ref={host}>
      <Wind shelf={shelf} active={active} />
      <div className="shelf" ref={shelf} tabIndex={0} aria-label="Toolbox books. Use left and right arrow keys to move between books."
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.min(SKILLS.length - 1, active + 1)); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.max(0, active - 1)); } }}>
        {SKILLS.map((_, gi) => <Slide key={gi} gi={gi} state={gpu ? books?.[gi] ?? null : null} near={near.has(gi)} onTurn={(d) => turn(gi, d)} />)}
      </div>
      <nav className="shelf-nav" aria-label="Books">
        <button onClick={() => go(Math.max(0, active - 1))} disabled={active === 0} aria-label="Previous book">←</button>
        {SKILLS.map((s, i) => <button key={s.group} className={i === active ? 'on' : ''} onClick={() => go(i)} aria-current={i === active}>{s.group}</button>)}
        <button onClick={() => go(Math.min(SKILLS.length - 1, active + 1))} disabled={active === SKILLS.length - 1} aria-label="Next book">→</button>
      </nav>
      <p className="hand books-hint">click a page or flick its edge · swipe for the next book</p>
    </div>
  );
}
