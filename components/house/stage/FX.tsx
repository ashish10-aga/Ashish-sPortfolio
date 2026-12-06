'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedMesh, Object3D, CylinderGeometry, MeshStandardMaterial, Color } from 'three';
import { fx, live } from '@/lib/live';

const N = 220;
/** Coin burst: gravity-driven instanced coins. fx.burst(x,y,z,count). Also pulses live.flash for bloom. */
export function CoinBurst() {
  const ref = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const st = useMemo(() => Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, life: 0 })), []);
  const geo = useMemo(() => new CylinderGeometry(0.07, 0.07, 0.016, 16), []);
  const mat = useMemo(() => new MeshStandardMaterial({ color: new Color('#C8A24A'), metalness: 1, roughness: 0.25, emissive: new Color('#C8A24A'), emissiveIntensity: 0.35 }), []);
  useEffect(() => {
    let cursor = 0;
    fx.burst = (x, y, z, n) => {
      for (let i = 0; i < n; i++) {
        const s = st[cursor++ % N], a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 2.4;
        s.x = x; s.y = y; s.z = z; s.vx = Math.cos(a) * sp; s.vz = Math.sin(a) * sp * 0.6; s.vy = 3 + Math.random() * 3; s.life = 1.8; s.rx = Math.random() * 6; s.rz = Math.random() * 6;
      }
      live.flash = Math.max(live.flash, n > 100 ? 1 : 0.5);
    };
  }, [st]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    live.flash = Math.max(0, live.flash - dt / 0.6);
    for (let i = 0; i < N; i++) {
      const s = st[i];
      if (s.life > 0) { s.life -= dt; s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += dt * 8; s.rz += dt * 5; }
      const alive = s.life > 0;
      o.position.set(s.x, alive ? s.y : -99, s.z); o.rotation.set(s.rx, 0, s.rz); o.scale.setScalar(alive ? Math.min(1, s.life * 3) : 0); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} />;
}
