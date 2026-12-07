'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SKILLS } from '@/components/house/signal/data';
import { TOOL_NOTES } from '@/content/toolbox';

/**
 * The toolbox: four large open books on a horizontal shelf you swipe through. Each spread is one
 * tool: its name on the left page, how I used it on the right. Each page is simulated as paper
 * (see Sheet below). Behind the books, short hand-drawn strokes drift on a breeze and curl into a
 * slow vortex around the book.
 */

const W = 1.5, H = 2.0;
const COVERS = ['#9E2B25', '#23406E', '#2D6A4F', '#9C6B12'];

/**
 * A sheet of paper, simulated as two thin chains of particles (its near and far edges) pinned at the
 * spine: Verlet integration with gravity, heavy air drag and a weak bending stiffness, so it bows,
 * lags, floats and flops like paper instead of swinging like a stiff board. A "hand" carries the free
 * edge over on a turn (the near corner leads, so the sheet twists), then lets go and the paper falls.
 */
const N = 40;
type Hand = { from: number; to: number; t: number; dur: number };
type Sheet = {
  front: THREE.Texture; back: THREE.Texture; side: 0 | 1;
  A: Float32Array; Ap: Float32Array; B: Float32Array; Bp: Float32Array;
  hand: Hand | null; grab: number | null; grabB: number; awake: boolean; quiet: number;
};
type BookState = { sheets: Sheet[]; turned: number; still: boolean };

function restChain(side: 0 | 1, lift: number) {
  const c = new Float32Array((N + 1) * 2);
  for (let i = 0; i <= N; i++) { c[i * 2] = (side ? -1 : 1) * (i * W) / N; c[i * 2 + 1] = lift; }
  return c;
}
function newSheet(front: THREE.Texture, back: THREE.Texture, lift: number): Sheet {
  const A = restChain(0, lift), B = restChain(0, lift);
  return { front, back, side: 0, A, Ap: A.slice(), B, Bp: B.slice(), hand: null, grab: null, grabB: 0, awake: true, quiet: 0 };
}
/** Start a turn to `to`, from wherever the free edge is now. */
function flip(s: Sheet, to: 0 | 1) {
  const tipAng = Math.atan2(s.A[N * 2 + 1], s.A[N * 2]);
  const from = Math.min(Math.PI, Math.max(0, tipAng < -0.5 ? Math.PI : tipAng));
  s.side = to; s.grab = null; s.awake = true; s.quiet = 0;
  s.hand = { from, to: to ? Math.PI : 0, t: 0, dur: 0.55 + 0.25 * Math.abs((to ? Math.PI : 0) - from) / Math.PI };
}
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/* ── page artwork ─────────────────────────────────────────────────────── */
const PW = 900, PH = 1200;
function page(pen: string, draw: (g: CanvasRenderingContext2D) => void, ruled = true) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FBF7EE'; g.fillRect(0, 0, PW, PH);
  const grd = g.createLinearGradient(0, 0, 70, 0); grd.addColorStop(0, 'rgba(0,0,0,.08)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  if (ruled) {
    g.strokeStyle = 'rgba(60,50,30,.09)'; g.lineWidth = 2;
    for (let y = 170; y < PH - 60; y += 58) { g.beginPath(); g.moveTo(60, y); g.lineTo(PW - 50, y); g.stroke(); }
  }
  g.fillStyle = '#1C1A17'; draw(g);
  void pen;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = '', yy = y;
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > max && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy); return yy;
}
function scrib(g: CanvasRenderingContext2D, x: number, y: number, w: number, pen: string) {
  g.save(); g.strokeStyle = pen; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y - 4);
  for (let i = 0; i <= 12; i++) g.lineTo(x + (w * i) / 12, y + Math.sin(i * 1.7) * 4);
  g.lineTo(x + w + 10, y + 2); g.quadraticCurveTo(x + w * 0.7, y + 12, x + w * 0.45, y + 9); g.stroke(); g.restore();
}
function buildBook(gi: number, pen: string): Sheet[] {
  const s = SKILLS[gi], faces: THREE.Texture[] = [];
  // Right page of the first spread: the book's title and contents.
  faces.push(page(pen, (g) => {
    g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillStyle = pen; g.fillText(`BOOK ${gi + 1} OF ${SKILLS.length}`, 90, 130);
    g.fillStyle = '#1C1A17'; g.font = 'italic 500 104px "Fraunces Variable", serif';
    s.group.split(' ').forEach((w, i) => g.fillText(w, 90, 300 + i * 108));
    const y0 = 330 + s.group.split(' ').length * 108;
    g.font = '500 50px Caveat, cursive'; g.fillStyle = pen; g.fillText(s.blurb, 90, y0);
    g.fillStyle = '#1C1A17'; g.font = '500 34px "Instrument Sans Variable", sans-serif';
    s.items.forEach((it, i) => { const y = y0 + 90 + i * 52; g.fillText(it, 120, y); g.fillStyle = '#8A8378'; g.fillText(String(i + 1), PW - 120, y); g.fillStyle = '#1C1A17'; });
    g.font = '500 40px Caveat, cursive'; g.fillStyle = pen; g.fillText('turn the page →', PW - 330, PH - 70);
  }, false));
  s.items.forEach((it, i) => {
    const n = TOOL_NOTES[it];
    // Left page: the tool.
    faces.push(page(pen, (g) => {
      g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillStyle = '#8A8378'; g.fillText(`TOOL ${String(i + 1).padStart(2, '0')} / ${String(s.items.length).padStart(2, '0')}`, 90, 130);
      g.fillStyle = '#1C1A17'; g.font = `500 ${it.length > 11 ? 104 : 140}px "Fraunces Variable", serif`;
      const y = wrap(g, it, 90, 420, PW - 170, 130);
      scrib(g, 96, y + 44, Math.min(PW - 200, g.measureText(it).width), pen);
      g.font = '600 46px Caveat, cursive'; g.fillStyle = pen; g.fillText(s.group.toLowerCase(), 96, y + 150);
      if (n?.where.length) { g.fillStyle = '#5E574C'; g.font = '500 30px "JetBrains Mono Variable", monospace'; g.fillText('SEEN IN', 96, PH - 220); g.font = '500 40px Caveat, cursive'; g.fillStyle = '#1C1A17'; wrap(g, n.where.join(' · '), 96, PH - 160, PW - 180, 50); }
    }));
    // Right page: how it was used.
    faces.push(page(pen, (g) => {
      g.font = '700 64px Caveat, cursive'; g.fillStyle = pen; g.fillText('how I used it', 90, 180);
      g.fillStyle = '#1C1A17'; g.font = '500 44px "Instrument Sans Variable", sans-serif';
      const y = wrap(g, n?.how ?? '—', 90, 300, PW - 170, 66);
      if (n?.where.length) { g.font = '600 46px Caveat, cursive'; g.fillStyle = pen; g.fillText('→ ' + n.where[0], 90, Math.min(PH - 120, y + 120)); }
      g.font = '500 32px Caveat, cursive'; g.fillStyle = '#8A8378'; g.fillText(String(i + 1), PW / 2, PH - 50);
    }));
  });
  faces.push(page(pen, (g) => { g.font = '600 60px Caveat, cursive'; g.fillStyle = pen; g.fillText('the end of this book.', 150, 560); g.font = '500 44px Caveat, cursive'; g.fillStyle = '#1C1A17'; g.fillText('swipe for the next one →', 170, 640); }, false));
  if (faces.length % 2) faces.push(page(pen, () => {}, false));
  const sheets: Sheet[] = [];
  const total = faces.length / 2;
  for (let i = 0; i < faces.length; i += 2) sheets.push(newSheet(faces[i], faces[i + 1], 0.012 + 0.0045 * (total - i / 2)));
  return sheets;
}

/* ── one sheet of paper ─────────────────────────────────────────────── */
const STEP = 1 / 120, GRAV = -2.6, DRAG = 0.986, BEND = 0.035, ITER = 12, L = W / N;
function simulate(s: Sheet, lift: number, h: number) {
  const hd = s.hand;
  for (const [P, Q, lag] of [[s.A, s.Ap, 0], [s.B, s.Bp, 0.075]] as const) {
    // Integrate: carry velocity (with air drag), add gravity.
    for (let i = 1; i <= N; i++) {
      const x = P[i * 2], y = P[i * 2 + 1], vx = (x - Q[i * 2]) * DRAG, vy = (y - Q[i * 2 + 1]) * DRAG;
      Q[i * 2] = x; Q[i * 2 + 1] = y; P[i * 2] = x + vx; P[i * 2 + 1] = y + vy + GRAV * h * h;
    }
    // The hand: pulls the free edge along an arc over the spine (the far edge follows a moment later).
    let phi: number | null = null, pull = 0;
    if (s.grab !== null) { phi = lag ? s.grabB : s.grab; pull = 0.45; }
    else if (hd) { const k = Math.min(1, Math.max(0, (hd.t - lag) / hd.dur)); if (k < 0.8) { phi = hd.from + (hd.to - hd.from) * ease(k); pull = 0.3; } }
    if (phi !== null) {
      const tx = Math.cos(phi) * W * 0.9, ty = lift + Math.sin(phi) * W * 0.62;
      P[N * 2] += (tx - P[N * 2]) * pull; P[N * 2 + 1] += (ty - P[N * 2 + 1]) * pull;
    }
    for (let it = 0; it < ITER; it++) {
      P[0] = 0; P[1] = lift;
      for (let i = 0; i < N; i++) { // keep the paper from stretching
        const ax = P[i * 2], ay = P[i * 2 + 1], bx = P[i * 2 + 2], by = P[i * 2 + 3], dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, e = (d - L) / d;
        if (i === 0) { P[2] -= dx * e; P[3] -= dy * e; } else { P[i * 2] += dx * e * 0.5; P[i * 2 + 1] += dy * e * 0.5; P[i * 2 + 2] -= dx * e * 0.5; P[i * 2 + 3] -= dy * e * 0.5; }
      }
      for (let i = 1; i < N; i++) { // a little bending stiffness, so it bows instead of creasing
        const px = 2 * P[i * 2] - P[i * 2 - 2], py = 2 * P[i * 2 + 1] - P[i * 2 - 1];
        P[i * 2 + 2] += (px - P[i * 2 + 2]) * BEND; P[i * 2 + 3] += (py - P[i * 2 + 3]) * BEND;
      }
      for (let i = 1; i <= N; i++) if (P[i * 2 + 1] < lift) { // the stack underneath, with friction
        P[i * 2 + 1] = lift; Q[i * 2 + 1] = lift; Q[i * 2] = P[i * 2] - (P[i * 2] - Q[i * 2]) * 0.5; // resting contact: no bounce
      }
    }
  }
  if (hd) { hd.t += h; if (hd.t > hd.dur + 0.4) s.hand = null; }
}

function Page({ sheet, index, total, book }: { sheet: Sheet; index: number; total: number; book: BookState }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(W, H, N, 8), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const front = useMemo(() => new THREE.MeshStandardMaterial({ map: sheet.front, emissiveMap: sheet.front, emissive: '#ffffff', emissiveIntensity: 0.38, roughness: 0.92, side: THREE.FrontSide }), [sheet.front]);
  const back = useMemo(() => { sheet.back.wrapS = THREE.RepeatWrapping; sheet.back.repeat.x = -1; sheet.back.offset.x = 1; return new THREE.MeshStandardMaterial({ map: sheet.back, emissiveMap: sheet.back, emissive: '#ffffff', emissiveIntensity: 0.38, roughness: 0.92, side: THREE.BackSide }); }, [sheet.back]);
  const acc = useRef(0);
  useFrame((_, dt) => {
    // Stack height: each sheet rests a hair above the ones under it on its side.
    const lift = 0.012 + 0.0045 * (sheet.side ? index : total - index);
    if (book.still) { const c = restChain(sheet.side, lift); sheet.A.set(c); sheet.B.set(c); sheet.Ap.set(c); sheet.Bp.set(c); sheet.hand = null; }
    else if (sheet.awake) {
      acc.current += Math.min(dt, 0.05);
      while (acc.current >= STEP) { simulate(sheet, lift, STEP); acc.current -= STEP; }
      // Sleep once the paper has come to rest.
      let mv = 0; for (let i = 0; i < sheet.A.length; i++) mv = Math.max(mv, Math.abs(sheet.A[i] - sheet.Ap[i]), Math.abs(sheet.B[i] - sheet.Bp[i]));
      sheet.quiet = mv < 2e-5 && !sheet.hand && sheet.grab === null ? sheet.quiet + 1 : 0;
      if (sheet.quiet > 40) sheet.awake = false;
    } else return;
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

function Book({ gi, state, onTurn }: { gi: number; state: BookState; onTurn: (dir: 1 | -1) => void }) {
  const g = useRef<THREE.Group>(null), drag = useRef<{ x: number; moved: boolean; s?: Sheet } | null>(null);
  const { size, camera, pointer } = useThree();
  // Fit the open book to the canvas whatever its shape.
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera, t = Math.tan((c.fov * Math.PI) / 360), aspect = size.width / size.height;
    const dist = Math.max((W * 2 + 0.3) / (2 * t * aspect), (H + 0.3) / (2 * t)) * 1.0, tilt = 1.12;
    c.position.set(0, dist * Math.sin(tilt), dist * Math.cos(tilt)); c.lookAt(0, 0, 0.06); c.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  // The book leans gently toward the pointer.
  useFrame((_, dt) => { if (!g.current || state.still) return; const k = Math.min(1, dt * 4); g.current.rotation.x += (pointer.y * 0.06 - g.current.rotation.x) * k; g.current.rotation.z += (-pointer.x * 0.04 - g.current.rotation.z) * k; });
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
    if (!d.moved) { onTurn(e.point.x > 0 ? 1 : -1); return; }
    const s = d.s; if (!s || s.grab === null) return;
    // Let go: past the spine it goes over, otherwise it falls back. The flick direction helps.
    const vx = s.A[N * 2] - s.Ap[N * 2], over = s.A[N * 2] + vx * 8 < 0, fwd = state.sheets.indexOf(s) === state.turned;
    s.grab = null;
    if (fwd && over) onTurn(1); else if (!fwd && !over) onTurn(-1); else flip(s, s.side);
  };
  return (
    <group ref={g}>
      <mesh position={[W / 2 + 0.03, -0.02, 0]} receiveShadow castShadow><boxGeometry args={[W + 0.1, 0.05, H + 0.12]} /><meshStandardMaterial color={COVERS[gi]} roughness={0.65} /></mesh>
      <mesh position={[-W / 2 - 0.03, -0.02, 0]} receiveShadow castShadow><boxGeometry args={[W + 0.1, 0.05, H + 0.12]} /><meshStandardMaterial color={COVERS[gi]} roughness={0.65} /></mesh>
      <mesh position={[0, -0.01, 0]}><boxGeometry args={[0.09, 0.06, H + 0.12]} /><meshStandardMaterial color={new THREE.Color(COVERS[gi]).multiplyScalar(0.65)} /></mesh>
      {state.sheets.map((s, i) => <Page key={i} sheet={s} index={i} total={state.sheets.length} book={state} />)}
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
  const s = SKILLS[gi], n = state?.sheets.length ?? 0, t = state?.turned ?? 0;
  const item = t > 0 && t <= s.items.length ? s.items[t - 1] : null;
  return (
    <article className="slide" data-i={gi} aria-roledescription="book" aria-label={`${s.group}, book ${gi + 1} of ${SKILLS.length}`} style={{ ['--cover' as string]: COVERS[gi] }}>
      <div className="slide-stage">
        {state && near ? (
          <Canvas shadows dpr={[1, 2]} camera={{ fov: 30, position: [0, 6, 3] }} gl={{ antialias: true, alpha: true }}>
            <ambientLight intensity={1.45} />
            <directionalLight position={[2.5, 7, 3.5]} intensity={1.15} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-radius={6} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[12, 8]} /><shadowMaterial opacity={0.14} /></mesh>
            <Book gi={gi} state={state} onTurn={onTurn} />
          </Canvas>
        ) : state ? null : <div className="slide-flat" />}
      </div>
      <figure className="book-cap">
        <figcaption><b>{s.group}</b><span aria-live="polite">{item ? <><strong>{item}</strong>: {TOOL_NOTES[item]?.how}</> : s.items.join(', ')}</span></figcaption>
        {state && <div className="book-btns">
          <button onClick={() => onTurn(-1)} disabled={t === 0} aria-label={`${s.group}: previous page`}>‹</button>
          <span className="mono">{t === 0 ? 'contents' : t > s.items.length ? 'end' : `${t} / ${s.items.length}`}</span>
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
    (document.fonts?.ready ?? Promise.resolve()).then(() => { if (live) setBooks(SKILLS.map((_, gi) => ({ sheets: buildBook(gi, pen), turned: 0, still }))); });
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
