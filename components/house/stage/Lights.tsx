'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SpotLight, PointLight, Object3D } from 'three';
import { live } from '@/lib/live';
import { sm } from '@/lib/mathx';

/** 0.15 (dark) .. 1 (lit). Rises over the last 40% of the preceding travel, falls over the first 30% of the next. */
export function stationLight(k: number) {
  if (live.mode === 'explore') return 1;
  const dock = k * 2, t = live.track, tp = live.trackP;
  if (t === dock) return 1;
  if (t === dock - 1) return 0.7 + 0.3 * sm(0.6, 1, tp);
  if (t === dock + 1) return 1 - 0.3 * sm(0, 0.3, tp);
  return 0.8;
}
const Z = [-1, -18, -36, -54, -70];
const COL = ['#ffe3b8', '#fff1d6', '#fff0e0', '#ffe8c4', '#ffe3b8'];
export function Lights() {
  const refs = useRef<(SpotLight | null)[]>([]);
  const fill = useRef<PointLight>(null!);
  const targets = useMemo(() => Z.map((z) => { const t = new Object3D(); t.position.set(0, 0.6, z - 1); return t; }), []);
  useFrame(() => {
    refs.current.forEach((l, k) => { if (l) l.intensity = 280 * stationLight(k); });
    if (fill.current) fill.current.intensity = 6 + live.flash * 50;
  });
  return (
    <>
      {Z.map((z, k) => (
        <group key={k}>
          <primitive object={targets[k]} />
          <spotLight ref={(r) => { refs.current[k] = r; }} target={targets[k]} position={[0, 6.4, z + 3]} angle={0.8} penumbra={1} decay={1.2} distance={30} color={COL[k]} intensity={40} />
        </group>
      ))}
      <pointLight ref={fill} position={[0, 4, -30]} color="#ffd9a6" distance={60} decay={1.8} intensity={6} />
    </>
  );
}
