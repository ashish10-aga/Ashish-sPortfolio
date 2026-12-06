'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Edges, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Shared, mutable inputs written by DOM listeners and read every frame (no React re-renders). */
type Drive = { px: number; py: number; scroll: number; intro: number; reduced: boolean };

const BLUE = new THREE.Color('#7AA2FF'), VIOLET = new THREE.Color('#8B5CF6'), SIG = new THREE.Color('#FF5B2E');

/** A soft radial glow drawn once to a canvas; cheaper than a bloom pass. */
function useGlow() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,120,70,1)'); r.addColorStop(0.25, 'rgba(255,91,46,.55)'); r.addColorStop(1, 'rgba(255,91,46,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
}

/** A thin ring as a line loop, so it stays a crisp hairline at any size. */
function Ring({ r, color, opacity }: { r: number; color: THREE.Color; opacity: number }) {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0); });
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [r]);
  const line = useMemo(() => new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity })), [geo, color, opacity]);
  return <primitive object={line} />;
}

function Core({ drive }: { drive: React.MutableRefObject<Drive> }) {
  const root = useRef<THREE.Group>(null), shell = useRef<THREE.Mesh>(null), heart = useRef<THREE.Mesh>(null), halo = useRef<THREE.Sprite>(null);
  const ringA = useRef<THREE.Group>(null), ringB = useRef<THREE.Group>(null), probe = useRef<THREE.Mesh>(null);
  const glow = useGlow();

  useFrame((state, dt) => {
    const d = drive.current, t = d.reduced ? 2 : state.clock.elapsedTime, k = 1 - Math.pow(0.0015, Math.min(dt, 0.05));
    const g = root.current; if (!g) return;
    // Pointer tilt, eased. Scroll spins the core and pulls it back as the hero leaves.
    g.rotation.x += ((d.py * 0.35 + d.scroll * 0.9) - g.rotation.x) * k;
    g.rotation.y += ((d.px * 0.5 + t * 0.12 + d.scroll * 1.6) - g.rotation.y) * k;
    const s = (0.75 + 0.25 * d.intro) * (1 - d.scroll * 0.35);
    g.scale.setScalar(s);
    g.position.y = d.scroll * 0.8;
    if (shell.current) shell.current.rotation.z = t * 0.05;
    const pulse = 1 + Math.sin(t * 1.6) * 0.04;
    heart.current?.scale.setScalar(pulse);
    halo.current?.scale.setScalar(2.6 * pulse * (0.6 + 0.4 * d.intro));
    if (ringA.current) ringA.current.rotation.z = t * 0.22;
    if (ringB.current) ringB.current.rotation.z = -t * 0.16;
    if (probe.current) { const a = t * 0.9; probe.current.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0); }
  });

  return (
    <group ref={root}>
      <mesh ref={shell}>
        <icosahedronGeometry args={[1.55, 1]} />
        <meshPhysicalMaterial color="#0b1020" metalness={0.5} roughness={0.2} clearcoat={1} clearcoatRoughness={0.12} flatShading transparent opacity={0.62} depthWrite={false} />
        <Edges threshold={1} color={BLUE} lineWidth={1} />
      </mesh>
      <mesh ref={heart}>
        <icosahedronGeometry args={[0.42, 0]} />
        <meshBasicMaterial color={SIG} toneMapped={false} />
      </mesh>
      <sprite ref={halo} renderOrder={2}><spriteMaterial map={glow} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} opacity={0.75} /></sprite>
      <group rotation={[1.15, 0.2, 0]}><group ref={ringA}><Ring r={2.25} color={BLUE} opacity={0.45} />
        <mesh ref={probe}><sphereGeometry args={[0.05, 12, 12]} /><meshBasicMaterial color={SIG} toneMapped={false} /></mesh></group></group>
      <group rotation={[-0.5, 0.9, 0.3]}><group ref={ringB}><Ring r={2.6} color={VIOLET} opacity={0.3} /></group></group>
    </group>
  );
}

/** True when WebGL is missing or software-rendered (no GPU). Those visitors get a static CSS core instead. */
function softwareGL() {
  if (new URLSearchParams(location.search).has('gl')) return false; // ?gl forces the 3D core (QA, or a fast CPU)
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/.test(r);
  } catch { return true; }
}

/**
 * The hero centerpiece: one faceted "signal core" with an orange heart, two orbit rings and a single probe.
 * Follows the pointer, reacts to scroll (GSAP ScrollTrigger), pauses off-screen, and drops resolution under load.
 */
export default function HeroCore({ active }: { active: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const drive = useRef<Drive>({ px: 0, py: 0, scroll: 0, intro: 0, reduced: false });
  const [visible, setVisible] = useState(true), [dpr, setDpr] = useState(1.5), [gpu, setGpu] = useState<boolean | null>(null);
  useEffect(() => setGpu(!softwareGL()), []);

  useEffect(() => {
    const d = drive.current; d.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mv = (e: PointerEvent) => { d.px = e.clientX / innerWidth - 0.5; d.py = e.clientY / innerHeight - 0.5; };
    if (!d.reduced) addEventListener('pointermove', mv, { passive: true });
    const st = ScrollTrigger.create({ trigger: '#top', start: 'top top', end: 'bottom top', scrub: d.reduced ? false : 0.6, onUpdate: (s) => { d.scroll = s.progress; } });
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' });
    if (wrap.current) io.observe(wrap.current);
    return () => { removeEventListener('pointermove', mv); st.kill(); io.disconnect(); };
  }, []);

  useEffect(() => {
    if (!active) return;
    const d = drive.current;
    if (d.reduced) { d.intro = 1; return; }
    const tw = gsap.to(d, { intro: 1, duration: 1.6, ease: 'expo.out' });
    gsap.fromTo(wrap.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' });
    return () => { tw.kill(); };
  }, [active]);

  return (
    <div ref={wrap} className={`sg-core ${gpu === false ? 'is-static' : ''}`} aria-hidden="true" style={{ visibility: active ? undefined : 'hidden' }}>
      {gpu && <Canvas dpr={dpr} frameloop={visible && active ? 'always' : 'never'} camera={{ position: [0, 0, 7], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 3, 5]} intensity={1.6} color="#9db8ff" />
        <directionalLight position={[-5, -2, -3]} intensity={1.1} color="#8B5CF6" />
        <pointLight position={[0, 0, 0]} intensity={6} distance={4} color="#FF5B2E" />
        <Core drive={drive} />
      </Canvas>}
    </div>
  );
}
