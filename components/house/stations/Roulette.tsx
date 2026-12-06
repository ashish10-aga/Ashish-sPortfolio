'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, InstancedMesh, Mesh, Object3D, Color, LatheGeometry, Vector2, DoubleSide, AdditiveBlending } from 'three';
import { STAGE } from '@/content/stage';
import { fx, live, now } from '@/lib/live';
import { clamp, damp, easeOut3, lerp, sm } from '@/lib/mathx';
import { feltTex, projectCard, rouletteTop, rouletteLayout, radialShadow } from '@/lib/tex';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';

import { ORDER, RED } from '@/lib/games/roulette';
const GOLD = [2, 11, 20, 29]; // pocket indexes, 9 apart. One per project.
const ang = (k: number) => (k * 2 * Math.PI) / 37;
const POCK = GOLD.map(ang);
const REV = 4, TAU = Math.PI * 2;
const lathe = [[0, 0], [2.55, 0], [2.55, 0.42], [2.35, 0.52], [2.1, 0.56], [1.95, 0.46], [1.92, 0.1], [0, 0.1]].map(([x, y]) => new Vector2(x, y));

/** The visitor spins this. Scroll only walks the camera here. */
export function Roulette({ onOpen }: { onOpen: (id: string) => void }) {
  const frets = useRef<InstancedMesh>(null!), chipsRef = useRef<InstancedMesh>(null!);
  const wheel = useRef<Group>(null!), base = useRef<Group>(null!), ball = useRef<Mesh>(null!), beam = useRef<Mesh>(null!), fan = useRef<Group>(null!);
  const o = useMemo(() => new Object3D(), []);
  const felt = useMemo(() => { const t = feltTex(); t.repeat.set(6, 6); return t; }, []);
  const cards = useMemo(() => STAGE.projects.map((p, i) => projectCard(i, p.title, p.tag, p.suit)), []);
  const top = useMemo(() => rouletteTop(ORDER, RED, GOLD, STAGE.projects.map((p) => p.suit)), []);
  const layout = useMemo(() => rouletteLayout(RED), []), blob = useMemo(() => radialShadow(), []);
  const lathGeo = useMemo(() => new LatheGeometry(lathe, 64), []);
  const hover = useRef([0, 0, 0, 0]), hv = useRef(-1);
  const st = useRef({ wa: 0, speed: 0.15, slot: 0, u: 0, fo: 0, bw: 0, wh: 0 });

  useEffect(() => {
    live.roul.prevRel = ang(5);
    fx.spinWheel = (target) => {
      const R = live.roul; if (R.spinning || R.fan) return;
      let to = target ?? Math.floor(Math.random() * 4);
      if (target === undefined && to === R.shown) to = (to + 1 + Math.floor(Math.random() * 3)) % 4;
      R.to = to; R.toAng = POCK[to]; R.t0 = now(); R.spinning = true; R.shown = -1; R.spins++; audio.card();
    };
    fx.spinToPocket = (k) => { const R = live.roul; if (R.spinning) return; R.toAng = ang(k); R.lastNum = ORDER[k]; R.t0 = now(); R.spinning = true; R.shown = -1; R.spins++; audio.card(); };
    ORDER.forEach((_, k) => {
      const a = ang(k) + Math.PI / 37, r = 1.66; o.position.set(Math.cos(a) * r, 0.165, -Math.sin(a) * r); o.rotation.set(0, a, 0); o.scale.set(1, 1, 1); o.updateMatrix();
      frets.current.setMatrixAt(k, o.matrix);
    });
    frets.current.instanceMatrix.needsUpdate = true;
    const cols = ['#B3123F', '#C8A24A', '#0B6B3E', '#F4EBDD', '#FF2E78', '#2EC4F2']; let idx = 0;
    [[1.1, 0.95], [1.6, 0.75], [2.1, 1.0], [2.7, 0.8], [3.3, 0.95], [3.8, 0.7]].forEach(([x, z], si) => { for (let h = 0; h < 6 + (si % 3) * 2; h++) { o.position.set(x, 0.8 + h * 0.042, z - 0.6 + (si % 2) * 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); chipsRef.current.setMatrixAt(idx, o.matrix); chipsRef.current.setColorAt(idx, new Color(cols[si])); idx++; } });
    for (; idx < 60; idx++) { o.position.set(0, -50, 0); o.updateMatrix(); chipsRef.current.setMatrixAt(idx, o.matrix); chipsRef.current.setColorAt(idx, new Color('#fff')); }
    chipsRef.current.instanceMatrix.needsUpdate = true; chipsRef.current.instanceColor!.needsUpdate = true;
  }, [o]);

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), R = live.roul, S = st.current, t = now();
    let rel = R.prevRel, r = 1.7, y = 0.2, u = 1;
    if (R.spinning) {
      u = clamp((t - R.t0) / R.dur);
      const sx = clamp(u / 0.55), e = 1 - Math.pow(1 - sx, 3), D = R.prevRel - R.toAng - REV * TAU;
      rel = R.toAng + D * (1 - e);
      const l = sm(0, 0.1, u), h = clamp((u - 0.55) / 0.15), d = sm(0, 1, h);
      if (u < 0.55) { r = lerp(1.7, 2.05, l); y = lerp(0.2, 0.6, l); } else { r = lerp(2.05, 1.7, d); y = lerp(0.6, 0.2, d) + 0.14 * (1 - h) * Math.abs(Math.sin(TAU * h)); }
      const slot = Math.floor(((rel % TAU) + TAU) % TAU / (TAU / 37));
      if (slot !== S.slot && u < 0.56) audio.tick();
      S.slot = slot;
      if (S.u < 0.55 && u >= 0.55) { audio.chip(); live.shake = Math.max(live.shake, 0.25); }
      if (u >= 1) {
        R.spinning = false; R.prevRel = R.toAng; rel = R.toAng;
        const bx = s.size.width / s.size.height < 1 ? 0 : -1.7, by = 1.3;
        if (live.app === 'portfolio') { R.shown = R.to; fx.burst(bx, by, -20, 60); live.flash = Math.max(live.flash, 0.6); live.shake = 0.7; audio.jackpot(); } else { audio.chip(); live.shake = 0.3; }
      }
    }
    S.u = u;
    const tgtSpeed = R.spinning ? lerp(2.6, 0.3, easeOut3(u)) : 0.15;
    S.speed = damp(S.speed, tgtSpeed, 3, dt); S.wa -= S.speed * dt;
    wheel.current.rotation.y = S.wa;
    ball.current.position.set(Math.cos(rel) * r, y, -Math.sin(rel) * r);
    // pocket beam on the landed project
    const bt = R.shown >= 0 && !R.spinning && live.app === 'portfolio' ? 1 : 0; S.bw = damp(S.bw, bt, 6, dt);
    if (R.shown >= 0 && live.app === 'portfolio') beam.current.position.set(Math.cos(POCK[R.shown]) * 1.66, 0.9, -Math.sin(POCK[R.shown]) * 1.66);
    beam.current.scale.set(1, Math.max(S.bw, 0.0001), 1); beam.current.visible = S.bw > 0.01;
    // the hand (fan-out) is a toggle, not a scroll position
    S.fo = damp(S.fo, R.fan ? 1 : 0, 4, dt); const fo = S.fo, pt = s.size.width / s.size.height < 1;
    S.wh = damp(S.wh, 0, 6, dt);
    base.current.position.set(pt ? 0 : -1.7, 0.84 - 0.3 * fo, -2.2 * fo + (pt ? -1.8 : 0)); base.current.scale.setScalar(0.85 - 0.15 * fo);
    fan.current.visible = fo > 0.01;
    fan.current.children.forEach((c, k) => {
      const f2 = sm(0.05 * k, 0.6 + 0.05 * k, fo), a = (k - 1.5) * 0.3;
      hover.current[k] = lerp(hover.current[k], hv.current === k ? 1 : 0, 1 - Math.exp(-10 * dt));
      c.position.set(Math.sin(a) * 3.3 * (pt ? 0.6 : 1), Math.cos(a) * 3.3 - 1.15 + 0.25 * hover.current[k], 0.5 + 0.02 * k);
      c.rotation.set(-0.3, 0, -a); c.scale.setScalar(f2 * (1 + 0.1 * hover.current[k]));
    });
  });
  return (
    <group position={[0, 0, -18]}>
      <mesh position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[7.2, 48]} /><meshBasicMaterial map={blob} transparent depthWrite={false} /></mesh>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[4.6, 4.6, 0.14, 96]} /><meshStandardMaterial map={felt} roughness={1} /></mesh>
      <mesh position={[0, 0.775, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.01, 0.01]} /><meshBasicMaterial visible={false} /></mesh>
      <mesh position={[2.4, 0.776, 0.2]} rotation-x={-Math.PI / 2}><planeGeometry args={[3.7, 1.85]} /><meshStandardMaterial map={layout} transparent roughness={0.9} emissiveMap={layout} emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 0.74, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[4.72, 0.24, 24, 128]} /><meshPhysicalMaterial color="#5a1022" roughness={0.3} clearcoat={1} /></mesh>
      <mesh position={[0, 0.98, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[4.72, 0.06, 16, 128]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.15} /></mesh>
      <instancedMesh ref={chipsRef} args={[undefined, undefined, 60]} frustumCulled={false}><cylinderGeometry args={[0.13, 0.13, 0.04, 28]} /><meshPhysicalMaterial roughness={0.3} clearcoat={0.8} /></instancedMesh>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[3.2, 3.8, 0.7, 48]} /><meshStandardMaterial color="#1A0B14" roughness={0.3} metalness={0.4} /></mesh>
      <group ref={base} position={[-1.7, 0.84, 0]}
        onPointerOver={() => { if (!live.roul.fan && live.app === 'portfolio') useHouse.getState().set({ hoverLabel: 'SPIN' }); }}
        onPointerOut={() => useHouse.getState().set({ hoverLabel: null })}
        onClick={() => { if (live.app === 'portfolio') fx.spinWheel(); }}>
        <mesh geometry={lathGeo}><meshPhysicalMaterial color="#2a1018" roughness={0.25} clearcoat={1} side={DoubleSide} /></mesh>
        <mesh position={[0, 0.58, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[2.57, 0.05, 12, 96]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.2} /></mesh>
        {Array.from({ length: 16 }, (_, k) => <mesh key={k} position={[Math.cos((k / 16) * TAU) * 2.3, 0.54, -Math.sin((k / 16) * TAU) * 2.3]}><sphereGeometry args={[0.07, 16, 16]} /><meshStandardMaterial color="#e8c76a" metalness={1} roughness={0.12} emissive="#FFB020" emissiveIntensity={0.25} /></mesh>)}
        <group ref={wheel}>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[1.92, 1.92, 0.08, 96]} /><meshStandardMaterial color="#2b1710" roughness={0.4} metalness={0.2} /></mesh>
          <mesh position={[0, 0.145, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[1.92, 128]} /><meshPhysicalMaterial map={top} roughness={0.4} clearcoat={0.35} clearcoatRoughness={0.25} envMapIntensity={0.5} /></mesh>
          <instancedMesh ref={frets} args={[undefined, undefined, 37]} frustumCulled={false}><boxGeometry args={[0.52, 0.06, 0.012]} /><meshStandardMaterial color="#d9b45a" metalness={1} roughness={0.2} /></instancedMesh>
          {GOLD.map((k) => <mesh key={k} position={[Math.cos(ang(k)) * 1.66, 0.185, -Math.sin(ang(k)) * 1.66]} rotation-y={ang(k)}><boxGeometry args={[0.16, 0.008, 0.34]} /><meshBasicMaterial color={new Color('#FFB020').multiplyScalar(0.9)} transparent opacity={0.35} toneMapped={false} /></mesh>)}
          <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.5, 0.5, 32]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.2} /></mesh>
          <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.04, 0.5, 12]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.2} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.5, 0]} rotation-y={(k * Math.PI) / 2}><boxGeometry args={[1.0, 0.04, 0.05]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.2} /></mesh>)}
          <mesh ref={ball}><sphereGeometry args={[0.085, 32, 32]} /><meshStandardMaterial color="#f4f4f8" metalness={1} roughness={0.04} emissive="#ffffff" emissiveIntensity={0.7} /></mesh>
          <mesh ref={beam}><cylinderGeometry args={[0.1, 0.16, 1.8, 16, 1, true]} /><meshBasicMaterial color={new Color('#FFB020').multiplyScalar(1.6)} transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} toneMapped={false} side={DoubleSide} /></mesh>
        </group>
      </group>
      <group ref={fan} position={[0, 0.35, 0.5]}>
        {STAGE.projects.map((p, k) => (
          <mesh key={p.id}
            onPointerOver={() => { hv.current = k; useHouse.getState().set({ hoverLabel: 'OPEN' }); audio.hover(); }}
            onPointerOut={() => { hv.current = -1; useHouse.getState().set({ hoverLabel: null }); }}
            onClick={() => onOpen(p.id)}>
            <planeGeometry args={[1.15, 1.65]} /><meshStandardMaterial map={cards[k]} emissiveMap={cards[k]} emissive="#ffffff" emissiveIntensity={0.07} transparent alphaTest={0.5} roughness={0.5} side={DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
