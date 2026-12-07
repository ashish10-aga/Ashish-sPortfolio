'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { DOSSIERS, SKILLS, proofFor } from '@/components/house/signal/data';

/**
 * The toolbox as four open notebooks on a desk (three.js). Each skill group is a book; its pages
 * hold the skills. Pages turn on a damped spring around the spine and curl with their own speed,
 * so a quick flick bends the paper more than a slow drag. Click a page side or drag it to turn;
 * the buttons under the desk do the same for keyboards and screen readers.
 */

const W = 1.25, H = 1.7, SEG = 28;            // page size (world units) and bend resolution
const COVERS = ['#9E2B25', '#23406E', '#2D6A4F', '#B07D1E'];

type Sheet = { a: number; v: number; target: number; front: THREE.Texture; back: THREE.Texture };
type BookState = { sheets: Sheet[]; turned: number; still: boolean };

/* ── page artwork, drawn on canvases ─────────────────────────────── */
function pageCanvas(paper: string, ink: string, pen: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 816;
  const g = c.getContext('2d')!;
  g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(60,50,30,.10)'; g.lineWidth = 2;
  for (let y = 120; y < c.height - 40; y += 46) { g.beginPath(); g.moveTo(40, y); g.lineTo(c.width - 30, y); g.stroke(); }
  g.strokeStyle = pen + '66'; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, c.height); g.stroke();
  g.fillStyle = ink; g.strokeStyle = ink;
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function tick(g: CanvasRenderingContext2D, x: number, y: number, pen: string) {
  g.save(); g.strokeStyle = pen; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 14, x + 14, y + 16); g.quadraticCurveTo(x + 22, y - 6, x + 38, y - 22); g.stroke(); g.restore();
}
function buildPages(gi: number, paper: string, ink: string, pen: string) {
  const s = SKILLS[gi], per = 3, chunks: string[][] = [];
  for (let i = 0; i < s.items.length; i += per) chunks.push(s.items.slice(i, i + per));
  const used = Array.from(new Set(s.items.flatMap(proofFor))).map((id) => DOSSIERS.find((d) => d.id === id)?.title).filter(Boolean).slice(0, 5) as string[];
  const faces: THREE.Texture[] = [];
  faces.push(pageCanvas(paper, ink, pen, (g, w) => {
    g.font = '600 30px "JetBrains Mono Variable", monospace'; g.fillStyle = pen; g.fillText(`BOOK ${gi + 1} / ${SKILLS.length}`, 100, 110);
    g.fillStyle = ink; g.font = 'italic 500 74px "Fraunces Variable", serif';
    const words = s.group.split(' '); words.forEach((wd, i) => g.fillText(wd, 100, 230 + i * 80));
    g.font = '500 44px Caveat, cursive'; g.fillStyle = pen; g.fillText(s.blurb, 100, 300 + words.length * 80, w - 140);
    g.font = '500 36px Caveat, cursive'; g.fillStyle = ink; g.fillText('turn the page →', w - 300, 760);
  }));
  chunks.forEach((c, ci) => faces.push(pageCanvas(paper, ink, pen, (g, w) => {
    c.forEach((item, i) => { tick(g, 100, 214 + i * 184, pen); g.fillStyle = ink; g.font = '700 78px Caveat, cursive'; g.fillText(item, 160, 236 + i * 184, w - 190); });
    g.font = '500 30px Caveat, cursive'; g.fillStyle = ink; g.fillText(String(ci + 1), w / 2, 780);
  })));
  faces.push(pageCanvas(paper, ink, pen, (g, w) => {
    g.font = '700 50px Caveat, cursive'; g.fillStyle = pen; g.fillText('used in:', 100, 190);
    g.fillStyle = ink; g.font = '500 44px "Instrument Sans Variable", sans-serif';
    (used.length ? used : ['coming soon']).forEach((t, i) => g.fillText(`· ${t}`, 110, 280 + i * 92, w - 160));
  }));
  if (faces.length % 2) faces.push(pageCanvas(paper, ink, pen, (g, w) => { g.font = '500 40px Caveat, cursive'; g.fillStyle = ink; g.fillText('(the end)', w / 2 - 70, 420); }));
  const sheets: Sheet[] = [];
  for (let i = 0; i < faces.length; i += 2) sheets.push({ a: 0.001, v: 0, target: 0.001, front: faces[i], back: faces[i + 1] });
  return sheets;
}

/* ── one turning sheet ──────────────────────────────────────────── */
function Page({ sheet, index, total, book }: { sheet: Sheet; index: number; total: number; book: BookState }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(W, H, SEG, 1), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const front = useMemo(() => new THREE.MeshStandardMaterial({ map: sheet.front, roughness: 0.95, side: THREE.FrontSide }), [sheet.front]);
  const back = useMemo(() => new THREE.MeshStandardMaterial({ map: sheet.back, roughness: 0.95, side: THREE.BackSide }), [sheet.back]);
  useEffect(() => {
    // The back face shows the next page, so mirror its texture coordinates.
    sheet.back.wrapS = THREE.RepeatWrapping; sheet.back.repeat.x = -1; sheet.back.offset.x = 1; sheet.back.needsUpdate = true;
  }, [sheet.back]);
  useFrame((_, dt) => {
    const d = Math.min(dt, 1 / 30), reduced = book.still;
    // Damped spring toward the target angle; the paper bounces softly off the desk at either end.
    if (reduced) sheet.a = sheet.target; else {
      const acc = 42 * (sheet.target - sheet.a) - 8.5 * sheet.v;
      sheet.v += acc * d; sheet.a += sheet.v * d;
      if (sheet.a < 0.001) { sheet.a = 0.001; sheet.v *= -0.22; }
      if (sheet.a > Math.PI - 0.001) { sheet.a = Math.PI - 0.001; sheet.v *= -0.22; }
    }
    // Curl: fast turns bend the free edge back (it lags the spine); mid-turn the sheet also sags.
    const curl = THREE.MathUtils.clamp(-sheet.v * 0.16, -0.9, 0.9) + 0.32 * Math.sin(sheet.a);
    const pos = geo.attributes.position as THREE.BufferAttribute, du = W / SEG;
    // Stack height: unturned sheets lie on the right, turned on the left, each a hair above the last.
    const turned = sheet.a > Math.PI / 2, lift = 0.006 * (turned ? index : total - index) + 0.02;
    let x = 0, y = lift;
    const col: [number, number][] = [[x, y]];
    for (let i = 1; i <= SEG; i++) {
      const u = i / SEG, th = sheet.a + curl * Math.pow(u, 1.6) * (sheet.a > Math.PI / 2 ? -1 : 1) * (Math.abs(sheet.v) > 0.05 || (sheet.a > 0.01 && sheet.a < Math.PI - 0.01) ? 1 : 0);
      x += Math.cos(th) * du; y += Math.sin(th) * du; col.push([x, Math.max(lift * 0.5, y)]);
    }
    for (let v = 0; v < pos.count; v++) {
      const ix = Math.round((base[v * 3] + W / 2) / du), z = base[v * 3 + 1];
      pos.setXYZ(v, col[ix][0], col[ix][1], -z);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  });
  return (<group><mesh geometry={geo} material={front} castShadow receiveShadow /><mesh geometry={geo} material={back} /></group>);
}

/* ── a book: two boards, a spine, its sheets, and a hit area ─────── */
function Book({ gi, state, pos, rot, onTurn }: { gi: number; state: BookState; pos: [number, number, number]; rot: number; onTurn: (gi: number, dir: 1 | -1) => void }) {
  const g = useRef<THREE.Group>(null), [hot, setHot] = useState(false), drag = useRef<{ x: number; moved: boolean } | null>(null);
  const { size } = useThree();
  useFrame((_, dt) => {
    if (!g.current) return;
    const k = Math.min(1, dt * 8), lift = hot ? 0.12 : 0;
    g.current.position.y += (pos[1] + lift - g.current.position.y) * k;
    g.current.rotation.x += ((hot ? -0.06 : 0) - g.current.rotation.x) * k;
  });
  const down = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); drag.current = { x: e.clientX, moved: false }; (e.target as Element)?.setPointerCapture?.(e.pointerId); };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.x) / (size.width * 0.12);
    if (Math.abs(dx) > 0.08) d.moved = true;
    // While dragging, the page under your hand follows it.
    const s = dx < 0 ? state.sheets[state.turned] : state.sheets[state.turned - 1];
    if (s) s.target = dx < 0 ? THREE.MathUtils.clamp(-dx * Math.PI, 0.001, Math.PI - 0.001) : THREE.MathUtils.clamp(Math.PI - dx * Math.PI, 0.001, Math.PI - 0.001);
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current; drag.current = null; if (!d) return;
    const dx = (e.clientX - d.x) / (size.width * 0.12);
    if (!d.moved) { onTurn(gi, e.point.x > (g.current?.getWorldPosition(new THREE.Vector3()).x ?? 0) ? 1 : -1); return; }
    // Released: settle wherever the page is closer to, helped by the flick direction.
    const s = dx < 0 ? state.sheets[state.turned] : state.sheets[state.turned - 1];
    if (!s) return;
    const done = s.a > Math.PI / 2;
    if (dx < 0 && done) onTurn(gi, 1); else if (dx > 0 && !done) onTurn(gi, -1); else s.target = done ? Math.PI - 0.001 : 0.001;
  };
  return (
    <group ref={g} position={pos} rotation={[0, rot, 0]}>
      <mesh position={[W / 2 + 0.02, 0, 0]} receiveShadow castShadow><boxGeometry args={[W + 0.08, 0.04, H + 0.1]} /><meshStandardMaterial color={COVERS[gi]} roughness={0.7} /></mesh>
      <mesh position={[-W / 2 - 0.02, 0, 0]} receiveShadow castShadow><boxGeometry args={[W + 0.08, 0.04, H + 0.1]} /><meshStandardMaterial color={COVERS[gi]} roughness={0.7} /></mesh>
      <mesh position={[0, 0.01, 0]}><boxGeometry args={[0.07, 0.05, H + 0.1]} /><meshStandardMaterial color={new THREE.Color(COVERS[gi]).multiplyScalar(0.7)} roughness={0.6} /></mesh>
      {state.sheets.map((s, i) => <Page key={i} sheet={s} index={i} total={state.sheets.length} book={state} />)}
      <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}
        onPointerOver={(e) => { e.stopPropagation(); setHot(true); document.body.style.cursor = 'grab'; }} onPointerOut={() => { setHot(false); document.body.style.cursor = ''; }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <planeGeometry args={[W * 2 + 0.2, H + 0.2]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Desk({ books, onTurn }: { books: BookState[]; onTurn: (gi: number, dir: 1 | -1) => void }) {
  const { size, camera } = useThree(), narrow = size.width < 760;
  // Frame all four books whatever the canvas shape: pull the camera back until the row fits.
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera, fov = narrow ? 36 : 28, tilt = narrow ? 1.1 : 0.92;
    const spanW = narrow ? 6.2 : 12.6, spanH = narrow ? 5 : 2.6, aspect = size.width / size.height, t = Math.tan((fov * Math.PI) / 360);
    const dist = Math.max(spanW / (2 * t * aspect), spanH / (2 * t)) * 1.06;
    c.fov = fov; c.position.set(0, dist * Math.sin(tilt), dist * Math.cos(tilt)); c.lookAt(0, 0, 0.1); c.updateProjectionMatrix();
  }, [narrow, camera, size.width, size.height]);
  const layout = (i: number): [number, number, number] => narrow ? [(i % 2 ? 1 : -1) * 1.5, 0, i < 2 ? -1.15 : 1.15] : [-4.65 + i * 3.1, 0, i % 2 ? 0.2 : -0.12];
  return (<>
    <ambientLight intensity={0.85} />
    <directionalLight position={[3, 8, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={6} shadow-camera-bottom={-6} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow><planeGeometry args={[30, 20]} /><shadowMaterial opacity={0.16} /></mesh>
    {books.map((b, i) => <Book key={i} gi={i} state={b} pos={layout(i)} rot={narrow ? 0 : (i % 2 ? 0.05 : -0.06)} onTurn={onTurn} />)}
  </>);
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

export function Books({ theme }: { theme: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [books, setBooks] = useState<BookState[] | null>(null), [gpu, setGpu] = useState<boolean | null>(null), [vis, setVis] = useState(false), [, bump] = useState(0);
  useEffect(() => setGpu(!softwareGL()), []);
  useEffect(() => {
    if (!gpu) return;
    let live = true;
    const cs = getComputedStyle(host.current!), paper = '#FBF7EE', ink = '#1C1A17', pen = cs.getPropertyValue('--pen').trim() || '#D23F27';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Wait for the fonts, so the pages are written in the real handwriting.
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!live) return;
      setBooks(SKILLS.map((_, gi) => ({ sheets: buildPages(gi, paper, ink, pen), turned: 0, still: reduced })));
    });
    return () => { live = false; };
  }, [gpu, theme]);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '150px' }); io.observe(el); return () => io.disconnect();
  }, []);
  const turn = (gi: number, dir: 1 | -1) => {
    const b = books?.[gi]; if (!b) return;
    if (dir > 0 && b.turned < b.sheets.length) { b.sheets[b.turned].target = Math.PI - 0.001; b.turned++; }
    else if (dir < 0 && b.turned > 0) { b.turned--; b.sheets[b.turned].target = 0.001; }
    bump((n) => n + 1);
  };
  return (
    <div className="books" ref={host}>
      {gpu && books ? (
        <div className="books-desk" data-cursor="turn">
          <Canvas shadows dpr={[1, 1.75]} frameloop={vis ? 'always' : 'never'} camera={{ position: [0, 7.4, 5.4], fov: 30 }} gl={{ antialias: true, alpha: true }}>
            <Desk books={books} onTurn={turn} />
          </Canvas>
          <p className="hand books-hint">click a page, or grab its edge and flick it</p>
        </div>
      ) : null}
      <div className="book-caps">
        {SKILLS.map((s, gi) => {
          const b = books?.[gi], n = b?.sheets.length ?? 0, t = b?.turned ?? 0;
          return (
            <figure key={s.group} className="book-cap" style={{ ['--cover' as string]: COVERS[gi] }}>
              <figcaption><b>{s.group}</b><span>{s.items.join(', ')}</span></figcaption>
              {b && <div className="book-btns">
                <button onClick={() => turn(gi, -1)} disabled={t === 0} aria-label={`${s.group}: previous page`}>‹</button>
                <span className="mono">{t === 0 ? 'cover' : t >= n ? 'end' : `p. ${t}`}</span>
                <button onClick={() => turn(gi, 1)} disabled={t >= n} aria-label={`${s.group}: next page`}>›</button>
              </div>}
            </figure>
          );
        })}
      </div>
    </div>
  );
}
