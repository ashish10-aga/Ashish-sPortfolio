'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, useGLTF, PerformanceMonitor } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** What is on the desk. Each object is one project. */
export const DESK = [
  { id: 'the-house', label: 'Slot machine', title: 'THE HOUSE' },
  { id: 'career-path-prediction', label: 'Crystal ball', title: 'Career Prediction' },
  { id: 'vibe-commerce', label: 'Monitor', title: 'Vibe Commerce' },
  { id: 'huffman-compression', label: 'Books', title: 'Huffman Compression' },
  { id: 'airline-management', label: 'Filing cabinet', title: 'Airline Management' },
  { id: 'pixelpeek', label: 'Magnifier', title: 'PixelPeek' },
  { id: 'pdf-ai-scoper', label: 'Paper stack', title: 'PDF AI Scoper' },
  { id: 'portfolio', label: 'Photo frame', title: 'This portfolio' },
] as const;

type Drive = { p: number; px: number; py: number; hover: string | null };

/** Hover glow + label, click opens the project. */
function Pick({ id, pos, children, drive, onOpen, title }: { id: string; pos: [number, number, number]; children: React.ReactNode; drive: React.MutableRefObject<Drive>; onOpen: (id: string) => void; title: string }) {
  const g = useRef<THREE.Group>(null), [hot, setHot] = useState(false);
  useFrame((_, dt) => { if (g.current) { const t = hot ? 1.08 : 1; g.current.scale.lerp(new THREE.Vector3(t, t, t), Math.min(1, dt * 10)); g.current.position.y = pos[1] + (hot ? 0.06 : 0); } });
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHot(true); drive.current.hover = id; document.body.style.cursor = 'pointer'; };
  const out = () => { setHot(false); if (drive.current.hover === id) drive.current.hover = null; document.body.style.cursor = ''; };
  return (
    <group ref={g} position={pos} onPointerOver={over} onPointerOut={out} onClick={(e) => { e.stopPropagation(); onOpen(id); }}>
      {children}
      {hot && <Html center position={[0, 0.75, 0]} style={{ pointerEvents: 'none' }}><div className="st-tag"><b>{title}</b><span>Click to open</span></div></Html>}
    </group>
  );
}

const M = {
  wood: new THREE.MeshStandardMaterial({ color: '#4A3326', roughness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: '#1B1B1F', roughness: 0.6 }),
  paper: new THREE.MeshStandardMaterial({ color: '#EFE8DA', roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: '#B3262E', roughness: 0.35, metalness: 0.3 }),
  gold: new THREE.MeshStandardMaterial({ color: '#D9A441', roughness: 0.3, metalness: 0.8 }),
  steel: new THREE.MeshStandardMaterial({ color: '#7E8794', roughness: 0.35, metalness: 0.7 }),
};

function SlotMachine() {
  return (<group>
    <mesh material={M.red} position={[0, 0.3, 0]}><boxGeometry args={[0.42, 0.6, 0.3]} /></mesh>
    {[-0.12, 0, 0.12].map((x) => <mesh key={x} position={[x, 0.36, 0.152]}><boxGeometry args={[0.1, 0.16, 0.01]} /><meshStandardMaterial color="#FFF6E0" emissive="#FFD27A" emissiveIntensity={0.6} /></mesh>)}
    <mesh material={M.gold} position={[0, 0.62, 0]}><boxGeometry args={[0.46, 0.06, 0.32]} /></mesh>
    <mesh material={M.steel} position={[0.25, 0.42, 0]}><cylinderGeometry args={[0.012, 0.012, 0.3]} /></mesh>
    <mesh material={M.red} position={[0.25, 0.58, 0]}><sphereGeometry args={[0.04, 16, 16]} /></mesh>
  </group>);
}
function CrystalBall() {
  const core = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (core.current) (core.current.material as THREE.MeshBasicMaterial).color.setHSL(0.6 + Math.sin(clock.elapsedTime * 0.6) * 0.06, 0.8, 0.62); });
  return (<group>
    <mesh material={M.gold} position={[0, 0.04, 0]}><cylinderGeometry args={[0.12, 0.16, 0.08, 24]} /></mesh>
    <mesh position={[0, 0.25, 0]}><sphereGeometry args={[0.18, 32, 32]} /><meshPhysicalMaterial color="#AFC8FF" transmission={0.85} roughness={0.05} thickness={0.4} transparent opacity={0.55} /></mesh>
    <mesh ref={core} position={[0, 0.25, 0]}><sphereGeometry args={[0.07, 16, 16]} /><meshBasicMaterial color="#8FB3FF" toneMapped={false} /></mesh>
    <pointLight position={[0, 0.25, 0]} intensity={1.4} distance={1.2} color="#8FB3FF" />
  </group>);
}
function Monitor() {
  return (<group>
    <mesh material={M.dark} position={[0, 0.36, 0]}><boxGeometry args={[0.8, 0.5, 0.04]} /></mesh>
    <mesh position={[0, 0.36, 0.022]}><planeGeometry args={[0.74, 0.44]} /><meshBasicMaterial color="#FFB547" toneMapped={false} /></mesh>
    {[0.46, 0.38, 0.3].map((y, i) => <mesh key={y} position={[-0.12 + i * 0.05, y, 0.025]}><planeGeometry args={[0.36 - i * 0.08, 0.03]} /><meshBasicMaterial color="#2A1A0C" /></mesh>)}
    <mesh material={M.dark} position={[0, 0.06, 0]}><boxGeometry args={[0.08, 0.12, 0.08]} /></mesh>
    <mesh material={M.dark} position={[0, 0.005, 0.25]}><boxGeometry args={[0.6, 0.02, 0.18]} /></mesh>
  </group>);
}
function Books() {
  const cs = ['#2F6B4A', '#E6D5B8', '#1F3F66'];
  return <group>{cs.map((c, i) => <mesh key={c} position={[0, 0.03 + i * 0.06, 0]} rotation={[0, i * 0.25 - 0.2, 0]}><boxGeometry args={[0.38, 0.055, 0.26]} /><meshStandardMaterial color={c} roughness={0.7} /></mesh>)}</group>;
}
function Cabinet() {
  return (<group>
    <mesh material={M.steel} position={[0, 0.5, 0]}><boxGeometry args={[0.5, 1, 0.55]} /></mesh>
    {[0.25, 0.55, 0.85].map((y) => <mesh key={y} material={M.dark} position={[0, y, 0.28]}><boxGeometry args={[0.18, 0.03, 0.02]} /></mesh>)}
    <mesh material={M.paper} position={[0, 1.02, 0]} rotation={[0, 0.3, 0]}><boxGeometry args={[0.3, 0.02, 0.22]} /></mesh>
  </group>);
}
function Magnifier() {
  return (<group rotation={[-Math.PI / 2, 0, 0.6]} position={[0, 0.02, 0]}>
    <mesh material={M.gold}><torusGeometry args={[0.1, 0.014, 12, 32]} /></mesh>
    <mesh><circleGeometry args={[0.1, 32]} /><meshPhysicalMaterial color="#D8E6FF" transmission={0.9} transparent opacity={0.4} /></mesh>
    <mesh material={M.dark} position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.016, 0.02, 0.16]} /></mesh>
  </group>);
}
function Papers() {
  return <group>{[0, 1, 2, 3].map((i) => <mesh key={i} material={M.paper} position={[0, 0.006 + i * 0.012, 0]} rotation={[0, i * 0.12, 0]}><boxGeometry args={[0.3, 0.01, 0.4]} /></mesh>)}
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0.36]}><planeGeometry args={[0.18, 0.05]} /><meshBasicMaterial color="#FF7A59" /></mesh></group>;
}
function Frame() {
  return (<group rotation={[-0.2, -0.3, 0]}>
    <mesh material={M.dark} position={[0, 0.2, 0]}><boxGeometry args={[0.32, 0.4, 0.03]} /></mesh>
    <mesh position={[0, 0.2, 0.017]}><planeGeometry args={[0.26, 0.34]} /><meshBasicMaterial color="#FF5B2E" toneMapped={false} /></mesh>
    <mesh position={[-0.03, 0.22, 0.018]}><planeGeometry args={[0.1, 0.16]} /><meshBasicMaterial color="#121212" /></mesh>
  </group>);
}

/** The xbot character beside the desk. Its head turns toward the cursor. */
function Host({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const gltf = useGLTF('/models/xbot.glb');
  const { root, mixer, head } = useMemo(() => {
    const root = cloneSkinned(gltf.scene) as THREE.Group; let head: THREE.Object3D | null = null;
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = new THREE.MeshStandardMaterial({ color: '#CFC6B8', roughness: 0.55, metalness: 0.05 }); m.frustumCulled = false; } if (o.name.endsWith('Head') && !head) head = o; });
    const mixer = new THREE.AnimationMixer(root), idle = gltf.animations.find((c) => c.name === 'idle');
    if (idle) mixer.clipAction(idle).play();
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root), s = 1.7 / Math.max(0.5, bb.max.y - bb.min.y);
    const holder = new THREE.Group(); holder.add(root); holder.scale.setScalar(s);
    return { root: holder, mixer, head: head as THREE.Object3D | null };
  }, [gltf]);
  useFrame((_, dt) => {
    mixer.update(dt);
    if (head) { head.rotation.y += (drive.current.px * 0.9 - head.rotation.y) * 0.1; head.rotation.x += (drive.current.py * 0.4 - head.rotation.x) * 0.1; }
  });
  return <primitive object={root} position={[2.15, 0, -0.55]} rotation={[0, -0.6, 0]} />;
}

/** A few shapes drifting in the air, leaning toward the cursor. */
function Floaters({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const g = useRef<THREE.Group>(null);
  const items = useMemo(() => [[-2.6, 2.6, -1.2, '#FF5B2E'], [-1.4, 3.3, -1.8, '#8FB3FF'], [1.2, 3.1, -1.6, '#5BD38A'], [2.8, 2.4, -1.4, '#B794FF'], [0.1, 3.6, -2.2, '#FFB547']] as const, []);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = clock.elapsedTime + i * 1.3;
      c.position.x = items[i][0] + drive.current.px * 0.4 + Math.sin(t * 0.5) * 0.1;
      c.position.y = items[i][1] - drive.current.py * 0.25 + Math.sin(t * 0.8) * 0.12;
      c.rotation.x = t * 0.3; c.rotation.y = t * 0.4;
    });
  });
  return <group ref={g}>{items.map(([x, y, z, c], i) => (
    <mesh key={i} position={[x, y, z]}>{i % 2 ? <torusGeometry args={[0.16, 0.05, 12, 32]} /> : <icosahedronGeometry args={[0.18, 0]} />}<meshStandardMaterial color={c} roughness={0.3} metalness={0.2} flatShading /></mesh>
  ))}</group>;
}

/** Scroll drives the camera from outside the room to the desk; a spotlight follows the cursor. */
function Rig({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const { camera, pointer } = useThree();
  const spot = useRef<THREE.SpotLight>(null), target = useMemo(() => new THREE.Object3D(), []);
  const from = useMemo(() => new THREE.Vector3(0, 3.4, 12), []), to = useMemo(() => new THREE.Vector3(0.2, 2.1, 3.9), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { if (spot.current) spot.current.target = target; }, [target]);
  useFrame(() => {
    const d = drive.current; d.px = pointer.x; d.py = pointer.y;
    const e = 1 - Math.pow(1 - d.p, 3);
    camera.position.lerpVectors(from, to, e); camera.position.x += pointer.x * 0.25; camera.position.y += pointer.y * 0.12;
    look.set(0, 1.0 + (1 - e) * 0.6, 0); camera.lookAt(look);
    target.position.set(pointer.x * 2.4, 1.05, -pointer.y * 1.2 + 0.2);
  });
  return (<>
    <primitive object={target} />
    <spotLight ref={spot} position={[0, 4.2, 2.2]} angle={0.5} penumbra={0.7} intensity={40} distance={10} color="#FFE3C4" />
  </>);
}

function Room({ drive, onOpen }: { drive: React.MutableRefObject<Drive>; onOpen: (id: string) => void }) {
  const T = Object.fromEntries(DESK.map((d) => [d.id, d.title]));
  return (<>
    <color attach="background" args={['#0D0B0A']} />
    <fog attach="fog" args={['#0D0B0A', 9, 20]} />
    <ambientLight intensity={0.22} />
    <directionalLight position={[-4, 5, 3]} intensity={0.5} color="#9DB8FF" />
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#17120F" roughness={0.9} /></mesh>
    <mesh position={[0, 3, -2.6]}><planeGeometry args={[30, 6]} /><meshStandardMaterial color="#1E1916" roughness={1} /></mesh>
    <mesh position={[-1.6, 2.6, -2.58]}><planeGeometry args={[1.6, 1.4]} /><meshBasicMaterial color="#2A3B66" /></mesh>
    <mesh position={[-1.6, 2.6, -2.57]}><planeGeometry args={[0.04, 1.4]} /><meshBasicMaterial color="#1E1916" /></mesh>
    {/* desk */}
    <mesh material={M.wood} position={[0, 1, 0]}><boxGeometry args={[3.6, 0.08, 1.5]} /></mesh>
    {[[-1.7, -0.65], [1.7, -0.65], [-1.7, 0.65], [1.7, 0.65]].map(([x, z]) => <mesh key={`${x}${z}`} material={M.wood} position={[x, 0.5, z]}><boxGeometry args={[0.08, 1, 0.08]} /></mesh>)}
    <Pick id="vibe-commerce" title={T['vibe-commerce']} pos={[0, 1.04, -0.35]} drive={drive} onOpen={onOpen}><Monitor /></Pick>
    <Pick id="the-house" title={T['the-house']} pos={[-1.3, 1.04, -0.2]} drive={drive} onOpen={onOpen}><SlotMachine /></Pick>
    <Pick id="career-path-prediction" title={T['career-path-prediction']} pos={[1.25, 1.04, -0.15]} drive={drive} onOpen={onOpen}><CrystalBall /></Pick>
    <Pick id="huffman-compression" title={T['huffman-compression']} pos={[-0.85, 1.04, 0.35]} drive={drive} onOpen={onOpen}><Books /></Pick>
    <Pick id="pixelpeek" title={T.pixelpeek} pos={[0.55, 1.04, 0.4]} drive={drive} onOpen={onOpen}><Magnifier /></Pick>
    <Pick id="pdf-ai-scoper" title={T['pdf-ai-scoper']} pos={[-0.2, 1.04, 0.38]} drive={drive} onOpen={onOpen}><Papers /></Pick>
    <Pick id="portfolio" title={T.portfolio} pos={[1.55, 1.04, 0.35]} drive={drive} onOpen={onOpen}><Frame /></Pick>
    <Pick id="airline-management" title={T['airline-management']} pos={[-2.4, 0, -0.2]} drive={drive} onOpen={onOpen}><Cabinet /></Pick>
    <Suspense fallback={null}><Host drive={drive} /></Suspense>
    <Floaters drive={drive} />
    <Rig drive={drive} />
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

const STEPS = [
  { k: '01', t: 'Step into the studio.', d: 'This is where the work happens. Keep scrolling.' },
  { k: '02', t: 'Every object is a project.', d: 'A slot machine, a crystal ball, a stack of books. Each one opens a real build.' },
  { k: '03', t: 'Pick something up.', d: 'Hover to see what it is. Click to open it. Move the light with your cursor.' },
];

export function Studio({ onOpen }: { onOpen: (id: string) => void }) {
  const sec = useRef<HTMLElement>(null), drive = useRef<Drive>({ p: 0, px: 0, py: 0, hover: null });
  const [gpu, setGpu] = useState<boolean | null>(null), [vis, setVis] = useState(false), [dpr, setDpr] = useState(1.5), [step, setStep] = useState(0);
  useEffect(() => setGpu(!softwareGL()), []);
  useEffect(() => {
    const el = sec.current; if (!el) return;
    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => { drive.current.p = s.progress; setStep(s.progress < 0.33 ? 0 : s.progress < 0.7 ? 1 : 2); } });
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '200px' }); io.observe(el);
    return () => { st.kill(); io.disconnect(); };
  }, []);
  return (
    <section id="studio" ref={sec} className="studio">
      <div className="st-pin">
        {gpu ? (
          <Canvas className="st-canvas" dpr={dpr} frameloop={vis ? 'always' : 'never'} camera={{ fov: 40, position: [0, 3.4, 12] }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
            <PerformanceMonitor onDecline={() => setDpr(1)} />
            <Room drive={drive} onOpen={onOpen} />
          </Canvas>
        ) : <div className="st-static" aria-hidden="true" />}
        <div className="st-copy" aria-live="polite">
          {STEPS.map((s, i) => (
            <div key={s.k} className={`st-step ${i === step ? 'on' : ''}`}><span className="mono">{s.k} / 03 · THE STUDIO</span><h2>{s.t}</h2><p>{s.d}</p></div>
          ))}
        </div>
        <nav className="st-list" aria-label="Projects on the desk">
          {DESK.map((d) => <button key={d.id} onClick={() => onOpen(d.id)} data-cursor="OPEN"><span className="mono">{d.label}</span>{d.title}</button>)}
        </nav>
      </div>
    </section>
  );
}

useGLTF.preload('/models/xbot.glb');
