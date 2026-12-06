'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Group, InstancedMesh, Object3D, SphereGeometry, MeshBasicMaterial, Color, MeshBasicMaterial as MBM, DoubleSide } from 'three';
import { STAGE } from '@/content/stage';
import { live } from '@/lib/live';
import { lerp } from '@/lib/mathx';
import { cardFace, cardBack } from '@/lib/tex';
import { useHouse } from '@/lib/store';
import { audio } from '@/lib/audio';

const KF: [number, number][] = [[0, 0], [0.15, 0.55], [0.35, 1], [0.6, 0.55], [0.8, 1], [1.1, 1]]; // never below 0.55 after power-on, 2 dips only
function power(t: number) {
  if (t < 0) return 0; if (live.reduced || t >= 1.1) return 1;
  for (let i = 1; i < KF.length; i++) if (t <= KF[i][0]) { const [t0, v0] = KF[i - 1], [t1, v1] = KF[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); }
  return 1;
}
const W = 8.8, H = 1.5, NB = 40;
export function Lobby({ onEgg }: { onEgg: () => void }) {
  const sign = useRef<Group>(null!), mat = useRef<MBM>(null!), ace = useRef<Group>(null!);
  const bulbs = useRef<InstancedMesh>(null!), o = useMemo(() => new Object3D(), []);
  const geo = useMemo(() => new SphereGeometry(0.055, 8, 8), []);
  const bm = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const front = useMemo(() => cardFace('A', '♠'), []), back = useMemo(() => cardBack(), []);
  const hov = useRef(false), hc = useRef(0);
  const pts = useMemo(() => Array.from({ length: NB }, (_, i) => { const per = 2 * (W + H), d = (i / NB) * per; let x = 0, y = 0;
    if (d < W) { x = -W / 2 + d; y = H / 2; } else if (d < W + H) { x = W / 2; y = H / 2 - (d - W); } else if (d < 2 * W + H) { x = W / 2 - (d - W - H); y = -H / 2; } else { x = -W / 2; y = -H / 2 + (d - 2 * W - H); }
    return [x, y]; }), []);
  useEffect(() => { pts.forEach(([x, y], i) => { o.position.set(x, y, 0.1); o.updateMatrix(); bulbs.current.setMatrixAt(i, o.matrix); bulbs.current.setColorAt(i, new Color('#3a2a10')); }); bulbs.current.instanceMatrix.needsUpdate = true; }, [pts, o]);
  useFrame((s, dt) => {
    if (live.signT >= 0) live.signT += dt;
    const p = power(live.signT), tp = live.track === 0 ? live.trackP : 1;
    mat.current.color.set('#FFE2B0').multiplyScalar(0.15 + 2.0 * p);
    sign.current.scale.setScalar(lerp(1, 0.6, tp)); sign.current.position.y = 3.5 + 1.2 * tp;
    const on = live.reduced ? NB : Math.floor(Math.max(0, live.signT) / 0.03);
    live.signPulse = Math.max(0, live.signPulse - dt * 0.9);
    for (let i = 0; i < NB; i++) bulbs.current.setColorAt(i, i < on ? new Color(i % 2 && live.signPulse > 0.05 ? '#FF2E78' : '#FFB020').multiplyScalar(2.6 + live.signPulse * 2) : new Color('#3a2a10'));
    bulbs.current.instanceColor!.needsUpdate = true;
    // ace card: slow spin, pointer tilt, hover pop
    hc.current = lerp(hc.current, hov.current ? 1 : 0, 1 - Math.exp(-8 * dt));
  });
  return (
    <group>
      <group ref={sign} position={[0, 3.5, -1.5]}
        onPointerOver={() => useHouse.getState().set({ hoverLabel: 'LIGHT' })} onPointerOut={() => useHouse.getState().set({ hoverLabel: null })}
        onClick={() => { live.signPulse = 1; live.flash = 0.5; audio.jackpot(); useHouse.getState().award('sign', 10, 'lit up the sign'); }}>
        <mesh position={[0, 0, -0.08]}><boxGeometry args={[W + 0.5, H + 0.4, 0.1]} /><meshStandardMaterial color="#2b1409" roughness={0.35} metalness={0.1} /></mesh>
        <Text font="/fonts/monoton.woff" fontSize={0.66} anchorX="center" anchorY="middle" letterSpacing={0.03} maxWidth={W - 0.4}>
          {STAGE.name.toUpperCase()}<meshBasicMaterial ref={mat} toneMapped={false} color="#FFE2B0" />
        </Text>
        <instancedMesh ref={bulbs} args={[geo, bm, NB]} frustumCulled={false} />
      </group>
    </group>
  );
}
