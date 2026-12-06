'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import gsap from 'gsap';
import { Group, InstancedMesh, Object3D, Quaternion, Vector3, Color, CylinderGeometry, MeshStandardMaterial, Euler } from 'three';
import { fx, live } from '@/lib/live';
import { sm } from '@/lib/mathx';
import { pips } from '@/lib/tex';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';

const STACK_COL = ['#B3123F', '#C8A24A', '#0B3B2E', '#F4EBDD', '#FF2E78'];
const MAXH = 14;
// BoxGeometry material order: +x,-x,+y,-y,+z,-z. Opposite faces sum to 7.
const FACE_NORMAL: Record<number, Vector3> = { 3: new Vector3(1, 0, 0), 4: new Vector3(-1, 0, 0), 1: new Vector3(0, 1, 0), 6: new Vector3(0, -1, 0), 2: new Vector3(0, 0, 1), 5: new Vector3(0, 0, -1) };

export function Cashier() {
  const chips = useRef<InstancedMesh>(null!), o = useMemo(() => new Object3D(), []);
  const dice = useRef<(Group | null)[]>([null, null]);
  const geo = useMemo(() => new CylinderGeometry(0.22, 0.22, 0.06, 28), []);
  const mats = useMemo(() => [1, 2, 3, 4, 5, 6].map((n) => new MeshStandardMaterial({ map: pips(n), roughness: 0.35 })), []);
  const mapOrder = [3, 4, 1, 6, 2, 5];
  const diceMats = useMemo(() => mapOrder.map((n) => mats[n - 1]), [mats]); // eslint-disable-line react-hooks/exhaustive-deps
  const col = useMemo(() => STACK_COL.map((c) => new Color(c)), []);
  const rest = useMemo(() => [new Vector3(-0.55, 1.18, 0.3), new Vector3(0.55, 1.18, 0.3)], []);
  const rolling = useRef(false), taps = useRef(0);
  const towerTap = (e: { instanceId?: number; stopPropagation: () => void }) => {
    e.stopPropagation(); const k = Math.floor((e.instanceId ?? 0) / MAXH); audio.chip(); fx.burst(-2.4 + k * 1.2, 2.2, -70.45, 12); live.shake = 0.12;
    taps.current++; useHouse.getState().award('tower:' + Math.min(taps.current, 10), 5, 'cashed in');
  };

  useEffect(() => {
    fx.roll = () => {
      if (rolling.current) return; rolling.current = true; audio.dice();
      const faces = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
      let done = 0;
      dice.current.forEach((d, i) => {
        if (!d) return;
        const up = new Vector3(0, 1, 0), q1 = new Quaternion().setFromUnitVectors(FACE_NORMAL[faces[i]], up).multiply(new Quaternion().setFromAxisAngle(up, Math.random() * 6.28));
        const q0 = d.quaternion.clone(), axis = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), n = 3 + Math.floor(Math.random() * 3);
        const from = d.position.clone(), to = new Vector3(rest[i].x + (Math.random() - 0.5) * 0.6, 1.18, rest[i].z + (Math.random() - 0.5) * 0.5), st = { t: 0 };
        gsap.to(st, { t: 1, duration: 1.15 + i * 0.12, ease: 'power1.out', onUpdate: () => {
          const t = st.t, e = 1 - Math.pow(1 - t, 3);
          d.position.lerpVectors(from, to, e); d.position.y = 1.18 + Math.sin(Math.PI * Math.min(1, t * 1.05)) * 1.4 * (1 - t * 0.3);
          d.quaternion.copy(q0).slerp(q1, e).multiply(new Quaternion().setFromAxisAngle(axis, (1 - e) * n * Math.PI));
        }, onComplete: () => { if (++done === 2) { live.dice.total = faces[0] + faces[1]; live.dice.rolled = true; rolling.current = false; useHouse.getState().award('dice', 20, 'dice'); } } });
      });
    };
  }, [rest]);
  useEffect(() => { dice.current.forEach((d, i) => d && d.position.copy(rest[i])); }, [rest]);

  useFrame(() => {
    const tp = live.track < 8 ? 0 : live.trackP, grow = sm(0, 0.55, tp);
    let idx = 0;
    for (let s = 0; s < 5; s++) {
      const target = Math.max(1, Math.round(MAXH * (0.45 + 0.55 * ((s * 37) % 10) / 10) * sm(0.08 * s, 0.08 * s + 0.5, tp) * 1));
      for (let k = 0; k < MAXH; k++) {
        const on = k < target; o.position.set(-2.4 + s * 1.2 - (s > 2 ? 0 : 0), 1.1 + k * 0.065, -0.45); o.scale.setScalar(on ? 1 : 0); o.updateMatrix();
        chips.current.setMatrixAt(idx, o.matrix); chips.current.setColorAt(idx, col[s]); idx++;
      }
    }
    void grow; chips.current.instanceMatrix.needsUpdate = true; chips.current.instanceColor!.needsUpdate = true;
  });
  const brass = <meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.25} />;
  return (
    <group position={[0, 0, -70]}>
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[7, 1.1, 1.6]} /><meshPhysicalMaterial color="#efe3c8" roughness={0.18} clearcoat={0.9} /></mesh>
      <mesh position={[0, 1.12, 0.1]}><boxGeometry args={[7.2, 0.06, 1.8]} />{brass}</mesh>
      <mesh position={[0, 1.13, 0.45]}><boxGeometry args={[1.8, 0.02, 0.8]} /><meshStandardMaterial color="#0B3B2E" roughness={1} /></mesh>
      {/* window grille */}
      <mesh position={[0, 3.4, -0.8]}><boxGeometry args={[7, 3.2, 0.2]} /><meshStandardMaterial color="#6a1a30" emissive="#8a2a44" emissiveIntensity={0.55} roughness={0.7} /></mesh>
      {[-3.4, 3.4].map((x) => <mesh key={x} position={[x, 3.0, -0.6]}><boxGeometry args={[0.15, 3.8, 0.15]} />{brass}</mesh>)}
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-2.8 + i * 0.7, 3.0, -0.6]}><boxGeometry args={[0.04, 2.8, 0.04]} />{brass}</mesh>)}
      <mesh position={[0, 4.85, -0.6]}><boxGeometry args={[7, 0.12, 0.15]} />{brass}</mesh>
      <Text position={[0, 5.55, -0.5]} font="/fonts/monoton.woff" fontSize={0.8} anchorX="center" anchorY="middle">
        CASHIER<meshBasicMaterial color={new Color('#FFC66B').multiplyScalar(2.4)} toneMapped={false} />
      </Text>
      <instancedMesh ref={chips} args={[geo, undefined, 5 * MAXH]} frustumCulled={false} onClick={towerTap}
        onPointerOver={() => useHouse.getState().set({ hoverLabel: 'CASH' })} onPointerOut={() => useHouse.getState().set({ hoverLabel: null })}>
        <meshPhysicalMaterial roughness={0.35} clearcoat={0.6} />
      </instancedMesh>
      {[0, 1].map((i) => (
        <group key={i} ref={(r) => { dice.current[i] = r; }}
          onPointerOver={() => useHouse.getState().set({ hoverLabel: 'ROLL' })} onPointerOut={() => useHouse.getState().set({ hoverLabel: null })} onClick={() => fx.roll()}>
          <mesh material={diceMats}><boxGeometry args={[0.34, 0.34, 0.34]} /></mesh>
        </group>
      ))}
    </group>
  );
}
