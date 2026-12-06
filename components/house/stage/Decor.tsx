'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { InstancedMesh, Object3D, Color, Mesh, Vector3, AdditiveBlending, DoubleSide, BoxGeometry, PlaneGeometry, MeshBasicMaterial, PerspectiveCamera, MeshStandardMaterial, SphereGeometry, TorusGeometry, OctahedronGeometry, IcosahedronGeometry, Group, Matrix4, CylinderGeometry } from 'three';
import { Text, Sparkles } from '@react-three/drei';
import { fx, live } from '@/lib/live';
import { MACHINES } from '@/lib/world';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THEMES } from '@/lib/games/slots';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';


/** The 22 wall machines. In Play mode every one is a real, playable slot machine with its own theme, colours and paytable. */
export function WallMachines() {
  const parts = useMemo(() => ({
    body: new RoundedBoxGeometry(1.5, 2.6, 1.1, 4, 0.12), header: new RoundedBoxGeometry(1.62, 0.5, 1.2, 4, 0.1), bezel: new BoxGeometry(1.3, 1.08, 0.06), screen: new PlaneGeometry(1.14, 0.92),
    deck: new BoxGeometry(1.5, 0.1, 0.62), tray: new BoxGeometry(0.9, 0.1, 0.34), strip: new BoxGeometry(0.05, 2.5, 0.05), stool: new CylinderGeometry(0.3, 0.3, 0.1, 20), post: new CylinderGeometry(0.05, 0.05, 0.6, 8),
  }), []);
  const mats = useMemo(() => ({
    body: new MeshStandardMaterial({ roughness: 0.38, metalness: 0.25 }), header: new MeshBasicMaterial({ toneMapped: false }), bezel: new MeshStandardMaterial({ color: '#07060b', roughness: 0.5 }), screen: new MeshBasicMaterial({ toneMapped: false, side: DoubleSide }),
    deck: new MeshStandardMaterial({ color: '#e9e6ef', metalness: 1, roughness: 0.12 }), tray: new MeshStandardMaterial({ color: '#e0b552', metalness: 1, roughness: 0.18 }), strip: new MeshBasicMaterial({ toneMapped: false }), stool: new MeshStandardMaterial({ color: '#b3123f', roughness: 0.35 }), post: new MeshStandardMaterial({ color: '#cfcfd8', metalness: 1, roughness: 0.2 }),
  }), []);
  const keys = Object.keys(parts) as (keyof typeof parts)[];
  const refs = useRef<Record<string, InstancedMesh>>({});
  const o = useMemo(() => new Object3D(), []), base = useMemo(() => new Matrix4(), []), mm = useMemo(() => new Matrix4(), []);
  const cols = useMemo(() => THEMES.map((t) => new Color(t.color)), []);
  const LAYOUT: Record<string, [number, number, number, number?]> = { body: [0, 1.3, 0], header: [0, 2.95, 0.03], bezel: [0.545, 1.78, 0], screen: [0.58, 1.78, 0], deck: [0.36, 1.22, 0, -0.3], tray: [0.5, 0.55, 0], stool: [1.9, 0.5, 0], post: [1.9, 0.25, 0] };
  useEffect(() => {
    MACHINES.forEach((m, i) => {
      o.position.set(m.x, 0, m.z); o.rotation.set(0, m.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); o.scale.set(1, 1, 1); o.updateMatrix(); base.copy(o.matrix);
      const put = (k: string, lx: number, ly: number, lz: number, rx = 0) => { o.position.set(lz, ly, -lx); o.rotation.set(rx, 0, 0); o.updateMatrix(); mm.multiplyMatrices(base, o.matrix); refs.current[k].setMatrixAt(i, mm); };
      // local axes: x = machine facing direction, z = lateral. Our boxes are modelled facing +z, so base already yaws them; offsets use (lateral, up, forward) -> (lz, ly, -lx) after the yaw.
      const f = (k: string, x: number, y: number, z: number, rx = 0) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); void put; refs.current[k]; mm.copy(base); o.position.set(z, y, x); o.rotation.set(rx, 0, 0); o.updateMatrix(); mm.multiplyMatrices(base, o.matrix); refs.current[k].setMatrixAt(i, mm); };
      f('body', 0, 1.3, 0); f('header', 0.03, 2.95, 0); f('bezel', 0.55, 1.78, 0); f('screen', 0.59, 1.78, 0); f('deck', 0.42, 1.2, 0, -0.3); f('tray', 0.5, 0.55, 0); f('stool', 1.5, 0.5, 1.25); f('post', 1.5, 0.25, 1.25);
      refs.current.stripL.setMatrixAt(i, (() => { o.position.set(-0.76, 1.3, 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); return mm.multiplyMatrices(base, o.matrix).clone(); })());
      refs.current.stripR.setMatrixAt(i, (() => { o.position.set(0.76, 1.3, 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); return mm.multiplyMatrices(base, o.matrix).clone(); })());
      refs.current.body.setColorAt(i, new Color('#4a2a18').multiplyScalar(0.8 + 0.2 * ((m.i * 7) % 3) / 2));
    });
    void LAYOUT; Object.values(refs.current).forEach((r) => { r.instanceMatrix.needsUpdate = true; if (r.instanceColor) r.instanceColor.needsUpdate = true; });
  }, [o, base, mm, cols, LAYOUT]);
  useFrame((s) => {
    const t = s.clock.elapsedTime, play = live.app === 'play';
    MACHINES.forEach((m, i) => {
      const k = 1.1 + 0.9 * (0.5 + 0.5 * Math.sin(t * (play ? 2.2 : 0.8) + i * 1.3)), c = cols[m.theme];
      refs.current.screen.setColorAt(i, c.clone().multiplyScalar(0.55 + 0.35 * (k - 1.1))); refs.current.header.setColorAt(i, new Color('#C9A24A').multiplyScalar(0.9));
      refs.current.stripL.setColorAt(i, new Color('#C9A24A').multiplyScalar(0.9)); refs.current.stripR.setColorAt(i, new Color('#C9A24A').multiplyScalar(0.9));
    });
    ['screen', 'header', 'stripL', 'stripR'].forEach((n) => { refs.current[n].instanceColor!.needsUpdate = true; });
  });
  const over = (e: { stopPropagation: () => void }) => { if (live.app !== 'play') return; e.stopPropagation(); useHouse.getState().set({ hoverLabel: 'PLAY' }); };
  const out = () => useHouse.getState().set({ hoverLabel: null });
  const click = (e: { instanceId?: number; stopPropagation: () => void }) => { if (live.app !== 'play' || e.instanceId === undefined) return; e.stopPropagation(); fx.sit(100 + e.instanceId); };
  const N = MACHINES.length;
  const items: [string, keyof typeof parts, keyof typeof mats, boolean][] = [['body', 'body', 'body', true], ['header', 'header', 'header', true], ['bezel', 'bezel', 'bezel', true], ['screen', 'screen', 'screen', true], ['deck', 'deck', 'deck', true], ['tray', 'tray', 'tray', false], ['stool', 'stool', 'stool', false], ['post', 'post', 'post', false], ['stripL', 'strip', 'strip', false], ['stripR', 'strip', 'strip', false]];
  void keys;
  return (<>{items.map(([name, g, m, hit]) => (
    <instancedMesh key={name} ref={(r) => { if (r) refs.current[name] = r; }} args={[parts[g], mats[m], N]} frustumCulled={false} {...(hit ? { onPointerOver: over, onPointerOut: out, onClick: click } : {})} />
  ))}</>);
}

/** Slow searchlight beams + neon rings above each table. */
export function Beams() {
  const refs = useRef<Mesh[]>([]);
  useFrame((s) => { const t = s.clock.elapsedTime; refs.current.forEach((m, i) => { if (!m) return; m.rotation.z = Math.sin(t * 0.35 + i * 1.7) * 0.5; m.rotation.x = Math.cos(t * 0.27 + i) * 0.35; }); });
  const cols = ['#FFD58A', '#FFE9B8', '#FFC66B', '#FFD58A', '#FFE9B8', '#FFC66B'];
  return (<>
    {cols.map((c, i) => (
      <group key={i} position={[(i % 2 ? 6 : -6), 7, -6 - i * 13]}>
        <mesh ref={(r) => { if (r) refs.current[i] = r; }} position={[0, -3.4, 0]}><coneGeometry args={[1.3, 7, 24, 1, true]} /><meshBasicMaterial color={c} transparent opacity={0.06} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} toneMapped={false} /></mesh>
      </group>
    ))}
    {[-18, -36, -54, -70].map((z, i) => (
      <mesh key={z} position={[0, 6.4, z]} rotation-x={Math.PI / 2}><torusGeometry args={[3.4, 0.05, 8, 64]} /><meshBasicMaterial color={new Color(i % 2 ? '#FFC66B' : '#ffe2b0').multiplyScalar(2.2)} toneMapped={false} /></mesh>
    ))}
  </>);
}

/** Click or tap empty space anywhere on the floor to toss chips. */
export function Tosser() {
  const { camera, gl } = useThree();
  useEffect(() => {
    let n = 0; const v = new Vector3();
    const onClick = (e: MouseEvent) => {
      if (e.target !== gl.domElement || useHouse.getState().quick || live.mode === 'explore') return;
      const cam = camera as PerspectiveCamera;
      v.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
      fx.burst(cam.position.x + v.x * 4.5, cam.position.y + v.y * 4.5 - 0.3, cam.position.z + v.z * 4.5, 10); audio.chip(); n++;
      if (n % 5 === 0) useHouse.getState().award('toss:' + Math.min(n / 5, 10), 5, 'tossed chips');
    };
    window.addEventListener('click', onClick); return () => window.removeEventListener('click', onClick);
  }, [camera, gl]);
  return null;
}

const HOT = ['#FFC66B', '#FFE0A0', '#ff9ab8', '#ffffff', '#e0b552', '#ff8a5a'].map((c) => new Color(c).multiplyScalar(2.1));
const DARK = new Color('#4a3320');

/** A loop of chasing bulbs around a rectangle (window frames, marquees). */
export function BulbRect({ w, h, n, pos }: { w: number; h: number; n: number; pos: [number, number, number] }) {
  const ref = useRef<InstancedMesh>(null!), o = useMemo(() => new Object3D(), []);
  const geo = useMemo(() => new SphereGeometry(0.05, 12, 12), []), mat = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const pts = useMemo(() => Array.from({ length: n }, (_, i) => { const per = 2 * (w + h), d = (i / n) * per; let x = 0, y = 0;
    if (d < w) { x = -w / 2 + d; y = h / 2; } else if (d < w + h) { x = w / 2; y = h / 2 - (d - w); } else if (d < 2 * w + h) { x = w / 2 - (d - w - h); y = -h / 2; } else { x = -w / 2; y = -h / 2 + (d - 2 * w - h); }
    return [x, y]; }), [n, w, h]);
  useEffect(() => { pts.forEach(([x, y], i) => { o.position.set(x, y, 0); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, DARK); }); ref.current.instanceMatrix.needsUpdate = true; }, [pts, o]);
  useFrame((s) => { const t = s.clock.elapsedTime + Math.min(Math.abs(live.v) / 600, 4); for (let i = 0; i < n; i++) ref.current.setColorAt(i, (Math.floor(t * 8) - i) % 4 === 0 || (Math.floor(t * 8) - i) % 4 === 1 ? HOT[0] : DARK); ref.current.instanceColor!.needsUpdate = true; });
  return <group position={pos}><instancedMesh ref={ref} args={[geo, mat, n]} frustumCulled={false} /></group>;
}

/** Chandeliers, brass signs, floor chevrons, cornice bulbs and gold dust. Everything warm; neon only as signage. */
export function Spectacle() {
  const o = useMemo(() => new Object3D(), []);
  const chev = useRef<InstancedMesh>(null!), CN = 30;
  const edge = useRef<InstancedMesh>(null!), EN = 2 * 120;
  const cb = useRef<InstancedMesh>(null!), cr = useRef<InstancedMesh>(null!);
  const gc = useMemo(() => new BoxGeometry(1.0, 0.02, 0.1), []), mp = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const ge = useMemo(() => new SphereGeometry(0.06, 10, 10), []), gcb = useMemo(() => new SphereGeometry(0.11, 14, 14), []), gcr = useMemo(() => new OctahedronGeometry(0.12, 0), []);
  const CH = [-12, -30, -48, -66], PER = 18, CR = 40;
  useEffect(() => {
    for (let k = 0; k < CN; k++) { o.position.set(0, 0.035, 4 - k * 2.9); o.rotation.set(0, 0, 0); o.updateMatrix(); chev.current.setMatrixAt(k, o.matrix); chev.current.setColorAt(k, new Color('#C9A24A').multiplyScalar(0.7)); }
    chev.current.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < 120; k++) for (let sd = 0; sd < 2; sd++) { o.position.set(sd ? 13.4 : -13.4, 6.82, 5 - k * 0.75); o.rotation.set(0, 0, 0); o.updateMatrix(); edge.current.setMatrixAt(k * 2 + sd, o.matrix); edge.current.setColorAt(k * 2 + sd, new Color('#C9A24A').multiplyScalar(0.9)); }
    edge.current.instanceMatrix.needsUpdate = true;
    let bi = 0, ci = 0;
    CH.forEach((z) => {
      for (let k = 0; k < PER; k++) { const an = (k / PER) * Math.PI * 2; o.position.set(Math.cos(an) * 1.5, 5.55, z + Math.sin(an) * 1.5); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); cb.current.setMatrixAt(bi, o.matrix); cb.current.setColorAt(bi++, new Color('#ffd9a0').multiplyScalar(1.3)); }
      for (let k = 0; k < CR; k++) { const an = (k / CR) * Math.PI * 2, rr = 0.4 + (k % 4) * 0.38; o.position.set(Math.cos(an) * rr * 1.1, 5.35 - (k % 5) * 0.2, z + Math.sin(an) * rr * 1.1); o.rotation.set(k, k * 2, 0); o.scale.set(1, 2.4, 1); o.updateMatrix(); cr.current.setMatrixAt(ci, o.matrix); cr.current.setColorAt(ci++, new Color('#fff4de').multiplyScalar(2)); }
    });
    cb.current.instanceMatrix.needsUpdate = cr.current.instanceMatrix.needsUpdate = true; cb.current.instanceColor!.needsUpdate = cr.current.instanceColor!.needsUpdate = true;
  }, [o]);
  useFrame((s) => {
    const t = s.clock.elapsedTime + Math.min(Math.abs(live.v) / 500, 3);
    
    
    
  });
  const signs: [string, number, number, number, number, string][] = [
    ['JACKPOT', -13.8, 4.4, -10, Math.PI / 2, '#FFC66B'], ['LUCKY 7', 13.8, 4.4, -22, -Math.PI / 2, '#FFC66B'], ['WIN BIG', -13.8, 4.4, -34, Math.PI / 2, '#FFC66B'],
    ['HIGH ROLLER', 13.8, 4.4, -46, -Math.PI / 2, '#FFC66B'], ['BAR', -13.8, 4.4, -58, Math.PI / 2, '#FFC66B'], ['CASH OUT', 13.8, 4.4, -70, -Math.PI / 2, '#FFC66B'], ['24 HOURS', -13.8, 4.4, -2, Math.PI / 2, '#FFC66B'],
  ];
  return (<>
    <instancedMesh ref={chev} args={[gc, mp, CN]} frustumCulled={false} />
    <instancedMesh ref={edge} args={[ge, mp, EN]} frustumCulled={false} />
    <instancedMesh ref={cb} args={[gcb, mp, CH.length * PER]} frustumCulled={false} />
    <instancedMesh ref={cr} args={[gcr, undefined, CH.length * CR]} frustumCulled={false}><meshPhysicalMaterial color="#ffffff" metalness={0.2} roughness={0} transmission={0} clearcoat={1} emissive="#fff4de" emissiveIntensity={0.9} /></instancedMesh>
    {CH.map((z) => <group key={z} position={[0, 0, z]}><mesh position={[0, 6.35, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 8]} /><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.2} /></mesh></group>)}
    {signs.map(([t, x, y, z, r, c]) => (
      <group key={t + z} position={[x, y, z]} rotation-y={r}>
        <mesh position={[0, 0, -0.05]}><planeGeometry args={[t.length * 0.62 + 0.6, 1.2]} /><meshStandardMaterial color="#1a0d08" roughness={0.6} /></mesh>
        <Text font="/fonts/monoton.woff" fontSize={0.62} anchorX="center" anchorY="middle">{t}<meshBasicMaterial color={new Color(c).multiplyScalar(2.4)} toneMapped={false} /></Text>
        <BulbRect w={t.length * 0.62 + 0.5} h={1.1} n={Math.round(t.length * 4 + 8)} pos={[0, 0, 0.02]} />
      </group>
    ))}
  </>);
}
