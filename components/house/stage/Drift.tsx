'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { InstancedMesh, Object3D, CylinderGeometry, PlaneGeometry, MeshStandardMaterial, Color, DoubleSide, PerspectiveCamera } from 'three';
import { live } from '@/lib/live';
import { useHouse } from '@/lib/store';
import { sm, clamp } from '@/lib/mathx';

const RANGE = 16, NEAR = 2.5;
type Item = { x: number; y: number; z: number; d: number; ph: number; oy: number; vy: number; rz: number; vr: number; rx: number };
function make(n: number, seed: number): Item[] {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => {
    const side = r() < 0.5 ? -1 : 1;
    return { x: side * (1.8 + r() * 4.2), y: -2.2 + r() * 5.2, z: r() * RANGE, d: 0.3 + r() * 1.2, ph: r() * 6.28, oy: 0, vy: 0, rz: r() * 6, vr: 0, rx: r() * 6 };
  });
}
/**
 * Floating chips + cards in camera space, left/right 30% of the view only (x never near centre).
 * Stream past on travel, are shoved by scroll velocity, and spring back to rest when scrolling stops.
 */
export function Drift() {
  const tier = useHouse((s) => s.tier), reduced = useHouse((s) => s.reduced);
  const nChip = tier === 'high' ? 48 : tier === 'mid' ? 24 : 12, nCard = tier === 'high' ? 28 : tier === 'mid' ? 14 : 6;
  const chips = useMemo(() => make(nChip, 11), [nChip]), cards = useMemo(() => make(nCard, 29), [nCard]);
  const cRef = useRef<InstancedMesh>(null!), kRef = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const cg = useMemo(() => new CylinderGeometry(0.1, 0.1, 0.025, 24), []);
  const kg = useMemo(() => new PlaneGeometry(0.24, 0.35), []);
  const cm = useMemo(() => new MeshStandardMaterial({ color: '#B3123F', metalness: 0.3, roughness: 0.35, emissive: '#FF2E78', emissiveIntensity: 0.9 }), []);
  const km = useMemo(() => new MeshStandardMaterial({ color: '#9d9488', roughness: 0.5, side: DoubleSide, emissive: '#F4EBDD', emissiveIntensity: 0.08 }), []);
  const col = useMemo(() => [new Color('#B3123F'), new Color('#C8A24A'), new Color('#0B3B2E'), new Color('#F4EBDD')], []);
  const { camera } = useThree();
  useMemo(() => { chips.forEach((_, i) => { /* colours assigned on first frame */ }); }, [chips]);
  const colored = useRef(false);
  const travel = useRef(0), lastZ = useRef<number | null>(null);
  useFrame((state, dtRaw) => {
    if (reduced) { cRef.current.visible = kRef.current.visible = false; return; }
    const dt = Math.min(dtRaw, 0.05), cam = camera as PerspectiveCamera, t = state.clock.elapsedTime;
    if (lastZ.current !== null) travel.current += lastZ.current - cam.position.z; lastZ.current = cam.position.z;
    const push = clamp(live.v / 1200, -4, 4);
    const run = (arr: Item[], mesh: InstancedMesh, card: boolean) => {
      arr.forEach((it, i) => {
        const acc = -38 * it.oy - 7 * it.vy + push * it.d * 9;
        it.vy += acc * dt; it.oy += it.vy * dt; it.rz += push * it.d * 0.4 * dt + dt * 0.1 * it.d;
        const zz = (((it.z + travel.current * it.d * 0.6) % RANGE) + RANGE) % RANGE; // 0..RANGE
        const fade = sm(0, 2, zz) * (1 - sm(RANGE - 2, RANGE, zz));
        const streak = Math.abs(live.v) > 2500 ? 1.6 : 1;
        o.position.set(it.x, it.y + it.oy * 0.5 + Math.sin(t * 0.6 + it.ph) * 0.04, -(NEAR + zz));
        o.position.applyMatrix4(cam.matrixWorld);
        o.quaternion.copy(cam.quaternion); o.rotateZ(it.rz); if (!card) o.rotateX(1.1 + it.rx * 0.1);
        o.scale.set(fade, fade, fade * streak); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        if (!colored.current) mesh.setColorAt(i, col[i % 4]);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    run(chips, cRef.current, false); run(cards, kRef.current, true);
    if (!colored.current) { cRef.current.instanceColor!.needsUpdate = true; kRef.current.instanceColor!.needsUpdate = true; colored.current = true; }
  });
  return (<>
    <instancedMesh ref={cRef} args={[cg, cm, nChip]} frustumCulled={false} />
    <instancedMesh ref={kRef} args={[kg, km, nCard]} frustumCulled={false} />
  </>);
}
