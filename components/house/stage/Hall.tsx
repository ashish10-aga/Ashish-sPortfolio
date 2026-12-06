'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Text } from '@react-three/drei';
import { InstancedMesh, Object3D, Color, SphereGeometry, MeshBasicMaterial, CylinderGeometry, TorusGeometry } from 'three';
import { marbleTex, damaskTex, cofferTex } from '@/lib/tex';
import { live } from '@/lib/live';

const GOLD = new Color('#FFC66B').multiplyScalar(2.2), DIM = new Color('#4a3320');
const Z0 = 6, Z1 = -84;

/** Row of chasing bulbs along an arc (marquees, arches). Speed scales with scroll velocity. */
export function BulbArc({ pos, radius, count, arc = Math.PI, speed = 1.2 }: { pos: [number, number, number]; radius: number; count: number; arc?: number; speed?: number }) {
  const ref = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const geo = useMemo(() => new SphereGeometry(0.07, 12, 12), []);
  const mat = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const phase = useRef(0);
  useFrame((_, dt) => {
    phase.current += dt * (speed + Math.min(Math.abs(live.v) / 300, 6) * speed);
    for (let i = 0; i < count; i++) {
      const a = Math.PI - (i / (count - 1)) * arc, on = ((i - phase.current * 2) % 4 + 4) % 4 < 1.6;
      o.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, on ? GOLD : DIM);
    }
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor!.needsUpdate = true;
  });
  return <group position={pos}><instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} /></group>;
}

/** The hall: polished marble, burgundy damask, cream coffers, gold. Warm light only. */
export function Hall() {
  const marble = useMemo(() => marbleTex(), []), damask = useMemo(() => damaskTex(), []), coffer = useMemo(() => cofferTex(), []);
  const endWall = useMemo(() => { const t = damask.clone(); t.repeat.set(7, 1); t.needsUpdate = true; return t; }, [damask]);
  const o = useMemo(() => new Object3D(), []);
  const zs = useMemo(() => { const a: number[] = []; for (let z = Z0; z > Z1; z -= 8) a.push(z); return a; }, []);
  const shaft = useRef<InstancedMesh>(null!), base = useRef<InstancedMesh>(null!), cap = useRef<InstancedMesh>(null!);
  const gShaft = useMemo(() => new CylinderGeometry(0.46, 0.5, 6.4, 32), []), gRing = useMemo(() => new TorusGeometry(0.52, 0.09, 12, 36), []);
  useEffect(() => {
    let i = 0;
    for (const z of zs) for (const x of [-13.35, 13.35]) {
      o.rotation.set(0, 0, 0); o.position.set(x, 3.3, z); o.updateMatrix(); shaft.current.setMatrixAt(i, o.matrix);
      o.rotation.set(Math.PI / 2, 0, 0); o.position.set(x, 0.18, z); o.updateMatrix(); base.current.setMatrixAt(i, o.matrix);
      o.position.set(x, 6.55, z); o.updateMatrix(); cap.current.setMatrixAt(i, o.matrix); i++;
    }
    [shaft, base, cap].forEach((r) => { r.current.instanceMatrix.needsUpdate = true; });
  }, [zs, o]);
  const N = zs.length * 2;
  return (
    <>
      <color attach="background" args={['#140b06']} />
      <fogExp2 attach="fog" args={['#24140b', 0.013]} />
      <ambientLight intensity={0.5} color="#ffe0b8" />
      <hemisphereLight args={['#ffe6c4', '#6a4426', 1.0]} />
      <Environment resolution={128} environmentIntensity={0.75}>
        <Lightformer form="rect" intensity={2.0} color="#ffe9c8" position={[0, 7, -20]} scale={[26, 6, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9a0" position={[-12, 3, -30]} scale={[10, 4, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9a0" position={[12, 3, -30]} scale={[10, 4, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={0.5} color="#ffb8a0" position={[0, 2, -60]} scale={[12, 3, 1]} />
      </Environment>
      {/* polished marble floor: glossy through the environment, no live mirror (that was the lag) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -39]}><planeGeometry args={[28, 100]} /><meshPhysicalMaterial map={marble} roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.25} envMapIntensity={0.9} metalness={0.05} /></mesh>
      {/* coffered ceiling with warm cove glow */}
      <mesh position={[0, 7.2, -39]} rotation-x={Math.PI / 2}><planeGeometry args={[28, 100]} /><meshStandardMaterial map={coffer} emissiveMap={coffer} emissive="#ffe3b0" emissiveIntensity={0.38} roughness={0.9} /></mesh>
      {[-13.3, 13.3].map((x) => <mesh key={x} position={[x * 0.97, 6.95, -39]}><boxGeometry args={[0.5, 0.12, 100]} /><meshBasicMaterial color={new Color('#ffcf8a').multiplyScalar(1.15)} toneMapped={false} /></mesh>)}
      {/* side walls: damask above, walnut wainscot below */}
      {[-14, 14].map((x) => <mesh key={x} position={[x, 3.5, -39]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}><planeGeometry args={[100, 7.2]} /><meshStandardMaterial map={damask} emissiveMap={damask} emissive="#ffffff" emissiveIntensity={0.3} roughness={0.7} /></mesh>)}
      {/* far wall */}
      <mesh position={[0, 3.5, -86]}><planeGeometry args={[28, 7.2]} /><meshStandardMaterial map={endWall} emissiveMap={endWall} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
      <Text position={[0, 4.4, -85.9]} font="/fonts/monoton.woff" fontSize={1.5} anchorX="center" anchorY="middle">THE HOUSE<meshBasicMaterial color={new Color('#FFC66B').multiplyScalar(2.4)} toneMapped={false} /></Text>
      {/* entrance wall and double doors behind the player */}
      <mesh position={[0, 3.5, 10.9]} rotation-y={Math.PI}><planeGeometry args={[28, 7.2]} /><meshStandardMaterial map={endWall} emissiveMap={endWall} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
      {[-1.7, 1.7].map((x) => <group key={x} position={[x, 2.2, 10.8]} rotation-y={Math.PI}>
        <mesh><boxGeometry args={[3.2, 4.4, 0.16]} /><meshStandardMaterial color="#4a2a18" roughness={0.45} /></mesh>
        <mesh position={[0, 0, -0.1]}><boxGeometry args={[2.5, 3.6, 0.04]} /><meshStandardMaterial color="#6a3b22" roughness={0.4} /></mesh>
        <mesh position={[x < 0 ? 1.3 : -1.3, 0, -0.14]}><cylinderGeometry args={[0.05, 0.05, 1.0, 12]} /><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} /></mesh>
      </group>)}
      <mesh position={[0, 4.75, 10.8]} rotation-y={Math.PI}><boxGeometry args={[7.2, 0.5, 0.2]} /><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.2} /></mesh>
      <Text position={[0, 5.55, 10.7]} rotation-y={Math.PI} font="/fonts/monoton.woff" fontSize={0.7} anchorX="center" anchorY="middle">WELCOME<meshBasicMaterial color={new Color('#FFC66B').multiplyScalar(2.4)} toneMapped={false} /></Text>
      {/* marble pilasters with gold base and capital */}
      <instancedMesh ref={shaft} args={[gShaft, undefined, N]} frustumCulled={false} castShadow receiveShadow><meshPhysicalMaterial color="#efe3c8" roughness={0.18} clearcoat={0.8} /></instancedMesh>
      <instancedMesh ref={base} args={[gRing, undefined, N]} frustumCulled={false}><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} /></instancedMesh>
      <instancedMesh ref={cap} args={[gRing, undefined, N]} frustumCulled={false}><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} /></instancedMesh>
      {/* red velvet runway with gold rails */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.014, -4]}><planeGeometry args={[2.8, 20]} /><meshPhysicalMaterial color="#40081a" roughness={0.95} sheen={0.6} sheenColor="#c24a64" /></mesh>
      {[-1.4, 1.4].map((x) => <mesh key={x} position={[x, 0.03, -4]}><boxGeometry args={[0.07, 0.03, 20]} /><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} /></mesh>)}
      {/* entrance arch */}
      <group position={[0, 0, -6]}>
        {[-3.4, 3.4].map((x) => <mesh key={x} position={[x, 2.4, 0]} castShadow><boxGeometry args={[0.55, 4.8, 0.55]} /><meshPhysicalMaterial color="#efe3c8" roughness={0.2} clearcoat={0.8} /></mesh>)}
        <group position={[0, 4.6, 0]}><BulbArc pos={[0, 0, 0.3]} radius={3.4} count={34} arc={Math.PI} /></group>
      </group>
    </>
  );
}
