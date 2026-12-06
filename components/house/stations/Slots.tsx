'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, RoundedBox } from '@react-three/drei';
import gsap from 'gsap';
import { Group, Mesh, CylinderGeometry, Color, MeshStandardMaterial } from 'three';
import { STAGE } from '@/content/stage';
import { fx, live } from '@/lib/live';
import { clamp } from '@/lib/mathx';
import { reelTex, windowShade, radialShadow, symReelTex } from '@/lib/tex';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';
import { BulbArc } from '../stage/Hall';
import { BulbRect } from '../stage/Decor';

const CELLS = 8, TAU = Math.PI * 2, theta = (k: number) => (TAU * (k + 0.5)) / CELLS;
const NEON = new Color('#FFB020').multiplyScalar(2.6), ROSE = new Color('#FF2E78').multiplyScalar(3);

/** Drag the lever down, click it, or press the button. The reels spin, stop one by one, and sometimes hit the big one. */
export function Slots() {
  const g = useRef<Group>(null!), lever = useRef<Group>(null!), knob = useRef<Mesh>(null!);
  const reels = useRef<(Mesh | null)[]>([null, null, null]);
  const ang = useRef({ a: [theta(0), theta(0), theta(0)], last: [0, 0, 0] });
  const texs = useMemo(() => STAGE.skills.map((s) => reelTex(s.reel)), []), symTex = useMemo(() => symReelTex(), []);
  const reelMats = useRef<(import('three').MeshPhysicalMaterial | null)[]>([null, null, null]);
  const geo = useMemo(() => { const c = new CylinderGeometry(0.62, 0.62, 0.62, 64, 1, true); c.rotateZ(Math.PI / 2); return c; }, []);
  const knobMat = useMemo(() => new MeshStandardMaterial({ color: '#FF2E78', emissive: '#FF2E78', emissiveIntensity: 0.8, roughness: 0.2 }), []);
  const shade = useMemo(() => windowShade(), []), blob = useMemo(() => radialShadow(), []);
  const beacon = useRef<Mesh>(null!), tubes = useRef<(Mesh | null)[]>([]), btns = useRef<(Mesh | null)[]>([]);
  const drag = useRef({ on: false, y0: 0, moved: false });

  /** Animate the three reels to cell indexes. Portfolio: skills. Play: real symbols from the game engine. */
  const animateTo = (idx: number[], onDone: () => void) => {
    audio.card();
    idx.forEach((k, i) => {
      const cur = ang.current.a[i], b = theta(k), turns = 4 + i * 2;
      const target = b + TAU * (Math.ceil((cur - b) / TAU) + turns);
      gsap.to(ang.current.a, { [i]: target, duration: 1.4 + 0.65 * i, ease: 'back.out(1.1)', onComplete: () => { audio.chip(); live.shake = Math.max(live.shake, 0.15); if (i === 2) onDone(); } });
    });
  };
  const runSpin = () => {
    const S = live.slot; if (S.spinning) return;
    S.spinning = true; S.jackpot = false; S.spins++;
    const big = Math.random() < 0.3 || S.spins === 1; S.big = big;
    const base = 1 + Math.floor(Math.random() * 7);
    const idx = big ? [base, base, base] : [1 + Math.floor(Math.random() * 7), 1 + Math.floor(Math.random() * 7), 1 + Math.floor(Math.random() * 7)];
    S.idx = idx;
    animateTo(idx, () => { S.spinning = false; S.jackpot = true; audio.jackpot(); live.flash = 1; live.shake = big ? 0.9 : 0.45; fx.burst(-2.6, 2.0, -35, big ? 220 : 90); });
  };
  const playSpin = (stops: number[]) => { const S = live.slot; if (S.spinning) return; S.spinning = true; S.idx = stops; animateTo(stops, () => { S.spinning = false; }); };
  const pull = (to: number, d: number, ease: string, done?: () => void) => gsap.to(live.slot, { pull: to, duration: d, ease, onComplete: done });
  const trigger = () => { if (live.app === 'play') window.dispatchEvent(new CustomEvent('house:spin')); else runSpin(); };
  const autoPull = () => { if (live.slot.spinning) return; gsap.killTweensOf(live.slot, 'pull'); pull(1, 0.2, 'power2.in', () => { trigger(); pull(0, 0.7, 'elastic.out(1,0.45)'); }); };
  useEffect(() => { fx.pullLever = autoPull; fx.slotSpinTo = playSpin; return () => { gsap.killTweensOf(ang.current.a); gsap.killTweensOf(live.slot); }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const down = (e: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
    e.stopPropagation(); if (live.slot.spinning) return;
    const d = drag.current; d.on = true; d.moved = false; d.y0 = e.nativeEvent.clientY; gsap.killTweensOf(live.slot, 'pull');
    const mv = (ev: PointerEvent) => { const dy = ev.clientY - d.y0; if (Math.abs(dy) > 4) d.moved = true; live.slot.pull = clamp(dy / 150); };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); d.on = false;
      if (!d.moved) autoPull();
      else if (live.slot.pull > 0.55) pull(1, 0.12, 'power2.in', () => { trigger(); pull(0, 0.7, 'elastic.out(1,0.45)'); });
      else pull(0, 0.4, 'elastic.out(1,0.5)');
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  useFrame((s) => {
    const portrait = s.size.width / s.size.height < 1;
    g.current.position.x = portrait ? 0 : -2.3;
    lever.current.rotation.x = 1.05 * live.slot.pull;
    const want = live.app === 'play'; reelMats.current.forEach((m, i) => { if (!m) return; const t = want ? symTex : texs[i]; if (m.map !== t) { m.map = t; m.needsUpdate = true; } });
    knobMat.emissiveIntensity = live.slot.spins === 0 ? 0.7 + 0.6 * Math.sin(s.clock.elapsedTime * 5) : 0.6;
    const tt = s.clock.elapsedTime;
    (beacon.current.material as MeshStandardMaterial).emissive.set('#ffb347'); (beacon.current.material as MeshStandardMaterial).emissiveIntensity = 1.2 + 0.8 * Math.sin(tt * 2);
    beacon.current.rotation.y = tt * 3;
    
    btns.current.forEach((m, i) => m && ((m.material as MeshStandardMaterial).emissiveIntensity = 0.6 + 0.8 * Math.max(0, Math.sin(tt * 4 + i * 1.3))));
    reels.current.forEach((m, i) => {
      if (!m) return; const a = ang.current.a[i]; m.rotation.x = a;
      const c = Math.floor(a / (TAU / CELLS)); if (c !== ang.current.last[i]) { ang.current.last[i] = c; if (live.slot.spinning) audio.reel(); }
    });
  });
  const lacquer = <meshPhysicalMaterial color="#6b0f2c" roughness={0.18} clearcoat={1} clearcoatRoughness={0.05} metalness={0.25} />;
  const chrome = <meshStandardMaterial color="#e9e6ef" metalness={1} roughness={0.08} />;
  const brass = <meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} />;
  const BTN = ['#2ee06a', '#ffd23a', '#ff3b5c', '#3ab5ff', '#c35cff'];
  return (
    <group position={[0, 0, -36]}>
      <mesh position={[0, 0.014, 0.4]} rotation-x={-Math.PI / 2}><circleGeometry args={[5, 48]} /><meshBasicMaterial map={blob} transparent depthWrite={false} /></mesh>
      <group ref={g}>
        {/* plinth + cabinet */}
        <RoundedBox args={[3.3, 0.3, 1.9]} radius={0.07} position={[0, 0.15, 0.05]}>{chrome}</RoundedBox>
        <RoundedBox args={[3.0, 1.15, 1.6]} radius={0.1} smoothness={5} position={[0, 0.88, 0]}>{lacquer}</RoundedBox>
        <RoundedBox args={[3.0, 0.35, 1.6]} radius={0.1} position={[0, 3.0 - 0.17, 0]}>{lacquer}</RoundedBox>
        {[-1.32, 1.32].map((x) => <RoundedBox key={x} args={[0.36, 1.5, 1.6]} radius={0.08} position={[x, 2.0, 0]}>{lacquer}</RoundedBox>)}
        <mesh position={[0, 2.0, -0.7]}><boxGeometry args={[3.0, 1.5, 0.2]} /><meshStandardMaterial color="#0a0608" /></mesh>
        {/* chrome trim around the reel window */}
        <RoundedBox args={[2.32, 0.07, 0.07]} radius={0.03} position={[0, 1.27, 0.83]}>{chrome}</RoundedBox>
        <RoundedBox args={[2.32, 0.07, 0.07]} radius={0.03} position={[0, 2.73, 0.83]}>{chrome}</RoundedBox>
        {[-1.14, 1.14].map((x) => <RoundedBox key={x} args={[0.07, 1.5, 0.07]} radius={0.03} position={[x, 2.0, 0.83]}>{chrome}</RoundedBox>)}
        {/* payline + arrows */}
        <mesh position={[0, 2.0, 0.7]}><boxGeometry args={[2.1, 0.014, 0.012]} /><meshBasicMaterial color={ROSE} toneMapped={false} /></mesh>
        {[-1, 1].map((d) => <mesh key={d} position={[d * 1.2, 2.0, 0.84]} rotation-z={d * -Math.PI / 2}><coneGeometry args={[0.1, 0.18, 3]} /><meshBasicMaterial color={NEON} toneMapped={false} /></mesh>)}
        {/* reels */}
        {[-0.68, 0, 0.68].map((x, i) => (
          <mesh key={i} ref={(r) => { reels.current[i] = r; }} geometry={geo} position={[x, 2.0, 0.05]}
            onPointerOver={() => useHouse.getState().set({ hoverLabel: 'PULL' })} onPointerOut={() => useHouse.getState().set({ hoverLabel: null })} onClick={autoPull}>
            <meshPhysicalMaterial ref={(m) => { reelMats.current[i] = m; }} map={texs[i]} roughness={0.45} clearcoat={0.2} clearcoatRoughness={0.3} metalness={0} envMapIntensity={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 2.0, 0.72]}><planeGeometry args={[2.1, 1.4]} /><meshBasicMaterial map={shade} transparent depthWrite={false} /></mesh>
        <mesh position={[0, 2.0, 0.76]}><planeGeometry args={[2.3, 1.5]} /><meshPhysicalMaterial transparent opacity={0.1} roughness={0.02} metalness={0} clearcoat={1} color="#aee" depthWrite={false} /></mesh>
        <BulbRect w={2.5} h={1.7} n={34} pos={[0, 2.0, 0.86]} />
        {/* button deck, coin tray */}
        <RoundedBox args={[3.0, 0.14, 1.0]} radius={0.05} position={[0, 1.4, 0.86]} rotation-x={-0.32}>{chrome}</RoundedBox>
        {BTN.map((c, i) => <mesh key={c} ref={(r) => { btns.current[i] = r; }} position={[-0.9 + i * 0.45, 1.5, 1.2]} rotation-x={-0.32}><cylinderGeometry args={[0.14, 0.14, 0.07, 28]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8} roughness={0.2} /></mesh>)}
        <RoundedBox args={[1.5, 0.45, 0.06]} radius={0.04} position={[0, 0.75, 0.82]}><meshStandardMaterial color="#050304" roughness={0.4} /></RoundedBox>
        <mesh position={[0, 0.9, 0.84]}><boxGeometry args={[0.9, 0.04, 0.02]} /><meshBasicMaterial color={ROSE} toneMapped={false} /></mesh>
        <RoundedBox args={[1.5, 0.12, 0.5]} radius={0.05} position={[0, 0.45, 0.95]} rotation-x={0.25}>{brass}</RoundedBox>
        {/* header */}
        <RoundedBox args={[3.1, 1.55, 1.5]} radius={0.12} smoothness={5} position={[0, 3.75, -0.05]}>{lacquer}</RoundedBox>
        <mesh position={[0, 3.75, 0.72]}><planeGeometry args={[2.7, 1.2]} /><meshStandardMaterial color="#0a0608" /></mesh>
        <Text position={[0, 3.98, 0.74]} font="/fonts/monoton.woff" fontSize={0.42} anchorX="center" anchorY="middle">BACK ROOM<meshBasicMaterial color={NEON} toneMapped={false} /></Text>
        <Text position={[0, 3.45, 0.74]} font="/fonts/monoton.woff" fontSize={0.34} anchorX="center" anchorY="middle" letterSpacing={0.3}>7 7 7<meshBasicMaterial color={NEON} toneMapped={false} /></Text>
        <BulbRect w={2.9} h={1.4} n={36} pos={[0, 3.75, 0.76]} />
        <BulbArc pos={[0, 4.5, 0.2]} radius={1.45} count={18} arc={Math.PI} speed={1.8} />
        <mesh ref={beacon} position={[0, 4.78, 0]}><sphereGeometry args={[0.2, 24, 24]} /><meshStandardMaterial color="#fff" emissive="#ff2e78" emissiveIntensity={2} /></mesh>
        {[-1.56, 1.56].map((x, i) => <mesh key={x} ref={(r) => { tubes.current[i] = r; }} position={[x, 2.3, 0.7]}><cylinderGeometry args={[0.035, 0.035, 3.6, 10]} /><meshStandardMaterial color="#222" emissive="#d9a441" emissiveIntensity={1.3} toneMapped={false} /></mesh>)}
        {/* stool */}
        <mesh position={[-1.0, 0.5, 3.0]}><cylinderGeometry args={[0.06, 0.06, 1, 12]} />{chrome}</mesh>
        <mesh position={[-1.0, 0.07, 3.0]}><cylinderGeometry args={[0.4, 0.45, 0.14, 32]} />{chrome}</mesh>
        <mesh position={[-1.0, 1.05, 3.0]}><cylinderGeometry args={[0.42, 0.42, 0.18, 32]} /><meshPhysicalMaterial color="#b3123f" roughness={0.3} clearcoat={0.8} /></mesh>
        {/* lever: drag it down, or click it */}
        <group position={[1.62, 1.55, 0.2]}>
          <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.3, 20]} />{chrome}</mesh>
          <group ref={lever}
            onPointerOver={() => useHouse.getState().set({ hoverLabel: 'DRAG' })} onPointerOut={() => useHouse.getState().set({ hoverLabel: null })} onPointerDown={down}>
            <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.06, 0.06, 1, 16]} />{chrome}</mesh>
            <mesh ref={knob} position={[0, 1.05, 0]} material={knobMat}><sphereGeometry args={[0.2, 32, 32]} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
