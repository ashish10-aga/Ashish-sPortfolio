'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Object3D, InstancedMesh, CapsuleGeometry, SphereGeometry, BoxGeometry, CylinderGeometry, Color, Vector3, PerspectiveCamera, MeshStandardMaterial, MeshBasicMaterial, Group, Mesh, SkinnedMesh, AnimationMixer, AnimationAction, Quaternion, Box3, BufferAttribute, Material } from 'three';
import { useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { live, now } from '@/lib/live';
import { STATIONS, SIDE_TABLES, buildGraph, type Node } from '@/lib/world';
import { useHouse } from '@/lib/store';
import { clamp } from '@/lib/mathx';

type Pose = 'walk' | 'stand' | 'seated' | 'cheer' | 'wave' | 'point' | 'deal';
type Kind = 'walker' | 'idle' | 'seated' | 'croupier' | 'dealer' | 'boss';
interface P { female: boolean; long: boolean; dress: boolean; kind: Kind; x: number; z: number; yaw: number; h: number; ph: number; speed: number; pose: Pose; node: number; prev: number; wait: number; group: string; cheer: number; chat: boolean; say: string; sayUntil: number; cool: number; state: string; stateT: number; sc: number }
const SKIN = ['#f1c9a5', '#e0ac82', '#c68642', '#8d5524', '#5c3a21'].map((c) => new Color(c));
const SHIRT = ['#FF2E78', '#2EC4F2', '#FFB020', '#34d17a', '#7a5cff', '#f4ebdd', '#e63946', '#1d3557', '#ff7b00', '#9b5de5'].map((c) => new Color(c));
const PANTS = ['#1b1b2a', '#2b2d42', '#3a2f2f', '#1d3557', '#40392f'].map((c) => new Color(c));
const HAIR = ['#0f0b0a', '#3b2417', '#6b4423', '#c2a15a', '#8a8a8a', '#5a1d1d'].map((c) => new Color(c));
const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const yawTo = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(-(tx - fx), -(tz - fz));
const speak = (text: string) => { if (!useHouse.getState().sound) return; try { const u = new SpeechSynthesisUtterance(text); u.rate = 1.0; u.pitch = 0.85; u.volume = 0.8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no TTS */ } };

const SEATS: { x: number; z: number; yaw: number }[] = [];
SIDE_TABLES.forEach((t) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.4; SEATS.push({ x: t.x + Math.cos(a) * 2.15, z: t.z + Math.sin(a) * 2.15, yaw: yawTo(t.x + Math.cos(a) * 2.15, t.z + Math.sin(a) * 2.15, t.x, t.z) }); } });
const BJ_SEATS = [{ x: -4.2, z: -50.2 }, { x: 1.6, z: -50.2 }];
const ALL_CHAIRS = [...SEATS, ...BJ_SEATS.map((s) => ({ ...s, yaw: 0 }))];

function make(tier: string): { people: P[]; graph: Node[] } {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const graph = buildGraph(), people: P[] = [];
  const base = (kind: Kind, x: number, z: number, yaw: number, pose: Pose, over: Partial<P> = {}): P => { const female = r() < 0.45 && kind !== 'boss'; return ({ female, long: female && r() < 0.8, dress: female && r() < 0.5 && kind !== 'croupier' && kind !== 'dealer', kind, x, z, yaw, h: 0.93 + r() * 0.14, ph: r() * 6.28, speed: 0.8 + r() * 0.6, pose, node: 0, prev: -1, wait: 0, group: '', cheer: 0, chat: r() < 0.4, say: '', sayUntil: 0, cool: 0, state: 'patrol', stateT: 0, sc: 0, ...over }); };
  const nW = Math.round(16 * live.crowd);
  for (let i = 0; i < nW; i++) { const n = Math.floor(r() * graph.length), g = graph[n], nb = g.n[Math.floor(r() * g.n.length)]; people.push(base('walker', g.x + (r() - 0.5) * 1.2, g.z + (r() - 0.5) * 1.2, 0, 'walk', { node: nb, prev: n, wait: r() < 0.2 ? r() * 4 : 0 })); }
  people.push(base('boss', 11.8, -8, 0, 'walk', { node: 1, prev: 0, speed: 1.05, h: 1.06 }));
  people.push(base('croupier', -1.7, -23.9, Math.PI, 'deal', { group: 'roul', h: 1.0 }));
  people.push(base('dealer', -1.3, -57.2, Math.PI, 'deal', { group: 'bj', h: 1.0 }));
  [[3.4, -22.0], [-5.1, -21.6], [5.6, -19.2]].forEach(([x, z]) => people.push(base('idle', x, z, yawTo(x, z, 0, -18), 'stand', { group: 'roul', chat: false })));
  BJ_SEATS.forEach((s) => people.push(base('seated', s.x, s.z, yawTo(s.x, s.z, -1.3, -54), 'seated', { group: 'bj' })));
  people.push(base('idle', -5.4, -34.6, yawTo(-5.4, -34.6, -2.3, -36), 'stand', { group: 'slot', chat: false }));
  [[-4.2, 0.5, 0.6], [-3.2, 0.9, -0.4], [4.4, 0.2, -0.5], [3.5, 0.5, 0.4], [-6, -3.5, 0.2], [6, -3.2, -0.3]].forEach(([x, z, y]) => people.push(base('idle', x, z, y, 'stand', { chat: true })));
  const nSeat = Math.round(12 * live.crowd);
  SEATS.forEach((s, i) => { if (i % 5 === 2 || people.filter((p) => p.kind === 'seated').length >= nSeat + 2) return; people.push(base('seated', s.x, s.z, s.yaw, 'seated', { group: 'side' + Math.floor(i / 5) })); });
  return { people, graph };
}

const J = { tx: 0, ty: 0, hp: 0, hy: 0, uaL: 0, uaR: 0, azL: 0, azR: 0, elL: 0, elR: 0, thL: 0, thR: 0, knL: 0, knR: 0, bob: 0, hip: 0.95 };
function animate(p: P, pose: Pose, t: number, T: number) {
  J.tx = J.ty = J.hp = J.hy = 0; J.uaL = J.uaR = 0.04; J.azL = -0.08; J.azR = 0.08; J.elL = J.elR = 0.22; J.thL = J.thR = J.knL = J.knR = 0; J.bob = 0; J.hip = 0.95;
  switch (pose) {
    case 'walk': { const s = Math.sin(p.sc), c = Math.cos(p.sc); J.thL = s * 0.62; J.thR = -s * 0.62; J.knL = Math.max(0, c) * 0.8; J.knR = Math.max(0, -c) * 0.8; J.uaL = -s * 0.5; J.uaR = s * 0.5; J.elL = 0.28 + Math.max(0, s) * 0.3; J.elR = 0.28 + Math.max(0, -s) * 0.3; J.tx = 0.05; J.ty = s * 0.12; J.hy = -s * 0.06; J.bob = Math.abs(c) * 0.025; break; }
    case 'stand': J.uaL = 0.05 + Math.sin(t * 0.9 + p.ph) * 0.04; if (p.chat) { J.uaR = 0.9 + Math.sin(t * 2.6 + p.ph) * 0.35; J.elR = 1.1 + Math.sin(t * 3.1 + p.ph) * 0.4; } else J.uaR = 0.05 + Math.sin(t * 0.8 + p.ph) * 0.04; J.hy = Math.sin(t * 0.45 + p.ph) * 0.5; J.hp = Math.sin(t * 0.3 + p.ph) * 0.08; J.tx = Math.sin(t * 0.7 + p.ph) * 0.02; J.ty = Math.sin(t * 0.5 + p.ph) * 0.06; break;
    case 'seated': J.hip = 0.52; J.thL = J.thR = 1.55; J.knL = J.knR = 1.5; J.uaL = 0.55; J.uaR = 0.6 + Math.max(0, Math.sin(t * 0.9 + p.ph * 2)) * 0.25; J.elL = 1.05; J.elR = 1.0 + Math.max(0, Math.sin(t * 0.9 + p.ph * 2)) * 0.3; J.tx = 0.08; J.hy = Math.sin(t * 0.4 + p.ph) * 0.6; J.hp = 0.1; break;
    case 'cheer': J.uaL = J.uaR = 2.75 + Math.sin(t * 10 + p.ph) * 0.2; J.elL = J.elR = 0.3; J.azL = 0.25; J.azR = -0.25; J.bob = Math.abs(Math.sin(t * 9 + p.ph)) * 0.04; J.hp = -0.2; if (p.kind === 'seated') { J.hip = 0.52; J.thL = J.thR = 1.55; J.knL = J.knR = 1.5; J.bob = 0; } break;
    case 'wave': J.uaR = 2.7; J.azR = -0.2; J.elR = 0.6 + Math.sin(t * 9) * 0.7; J.hy = 0.1; break;
    case 'point': J.uaR = 1.5; J.elR = 0.1; J.hy = 0.1; break;
    case 'deal': {
      J.uaL = 0.9; J.uaR = 0.9 + Math.sin(t * 0.8 + p.ph) * 0.05; J.elL = J.elR = 0.9; J.hy = Math.sin(t * 0.5 + p.ph) * 0.35; J.tx = 0.06;
      if (p.group === 'bj') { const B = live.bj; const q = T - B.last; if (B.n + B.dn > 0 && q > 0 && q < 0.6) { J.uaR = 0.9 + Math.sin((q / 0.6) * Math.PI) * 0.6; J.elR = 0.9 - Math.sin((q / 0.6) * Math.PI) * 0.6; } }
      if (p.group === 'roul' && live.roul.spinning) { const q = T - live.roul.t0; if (q < 1.0) { J.uaR = 0.9 + Math.sin(q * Math.PI) * 1.3; J.elR = 0.5; } }
      break;
    }
  }
}


import { CircleGeometry, MeshBasicMaterial as MBM } from 'three';
import { radialShadow } from '@/lib/tex';
const BLOB_GEO = new CircleGeometry(0.5, 20);
const AX = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const _a = new Quaternion(), _b = new Quaternion(), _r = new Quaternion(), _rel = new Quaternion(), _inv = new Quaternion();
/** Rotate a bone about an axis of the person's own frame, on top of whatever the animation did this frame. */
function rot(bone: Object3D | undefined, holder: Object3D, ax: 'x' | 'y' | 'z', ang: number) {
  if (!bone || !bone.parent || Math.abs(ang) < 1e-4) return;
  bone.parent.getWorldQuaternion(_a); holder.getWorldQuaternion(_b); _rel.copy(_b).invert().multiply(_a); _inv.copy(_rel).invert();
  _r.setFromAxisAngle(AX[ax], ang); bone.quaternion.premultiply(_rel).premultiply(_r).premultiply(_inv);
}
const BONES = ['Hips', 'Head', 'Spine', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine1'] as const;
type BoneMap = Partial<Record<(typeof BONES)[number], Object3D>>;
interface Rig { holder: Group; mixer: AnimationMixer; walk: AnimationAction; idle: AnimationAction; bones: BoneMap; over: Group; head: Group; torso: Group; hips: Group; cur: 'walk' | 'idle'; k: number; ratio: number }

/** Paint regions into vertex colours once: R = shirt and arms, G = trousers, B = head and hands. A per-person shader then picks real colours. */
function paintRegions(root: Object3D) {
  root.traverse((o) => {
    const m = o as SkinnedMesh; if (!m.isSkinnedMesh || (m.geometry as { userData: { painted?: boolean } }).userData.painted) return;
    const g = m.geometry, pos = g.getAttribute('position'), n = pos.count, col = new Float32Array(n * 3);
    g.computeBoundingBox(); const H = g.boundingBox!.max.y - g.boundingBox!.min.y, y0 = g.boundingBox!.min.y;
    for (let i = 0; i < n; i++) {
      const y = (pos.getY(i) - y0) / H, x = Math.abs(pos.getX(i)) / H;
      let r = 1, gg = 0, b = 0;
      if (y < 0.5) { r = 0; gg = 1; } else if (y > 0.835) { r = 0; b = 1; } else if (x > 0.4 && y > 0.56) { r = 0; b = 1; }
      col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new BufferAttribute(col, 3)); g.userData.painted = true;
  });
}
function dressMaterial(src: Material, shirt: Color, pants: Color, skin: Color): Material {
  const m = (src as MeshStandardMaterial).clone(); m.vertexColors = true; (m as MeshStandardMaterial).roughness = 0.62; (m as MeshStandardMaterial).metalness = 0;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShirt = { value: shirt }; sh.uniforms.uPants = { value: pants }; sh.uniforms.uSkin = { value: skin };
    sh.fragmentShader = 'uniform vec3 uShirt; uniform vec3 uPants; uniform vec3 uSkin;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vColor.r * uShirt + vColor.g * uPants + vColor.b * uSkin;');
  };
  m.customProgramCacheKey = () => 'people-regions';
  return m;
}

export function People() {
  const tier = useHouse((s) => s.tier);
  const { camera } = useThree();
  const gltf = useGLTF('/models/xbot.glb');
  const { people, graph } = useMemo(() => make(tier), [tier]);
  const group = useRef<Group>(null!);
  const chairs = useRef<InstancedMesh>(null!);
  const chairGeo = useMemo(() => new CylinderGeometry(0.22, 0.2, 0.48, 14), []);
  const chairMat = useMemo(() => new MeshStandardMaterial({ color: '#6b0f2c', roughness: 0.4, metalness: 0.2 }), []);
  const o = useMemo(() => new Object3D(), []);
  const v = useMemo(() => new Vector3(), []);
  const last = useRef({ shown: -1, fired: false, jack: false });

  const rigs = useMemo<Rig[]>(() => {
    paintRegions(gltf.scene); const blobMat = new MBM({ map: radialShadow(), transparent: true, depthWrite: false });
    let seed = 23; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const probe = cloneSkinned(gltf.scene); probe.updateMatrixWorld(true); const bb = new Box3().setFromObject(probe), height = Math.max(0.5, bb.max.y - bb.min.y);
    const walkClip = gltf.animations.find((c) => c.name === 'walk')!, idleClip = gltf.animations.find((c) => c.name === 'idle')!;
    return people.map((p) => {
      const root = cloneSkinned(gltf.scene) as Group; root.rotation.y = Math.PI;
      const holder = new Group(); holder.add(root);
      const skin = pick(SKIN, r), shirt = p.kind === 'dealer' ? new Color('#f4f0e6') : p.kind === 'croupier' ? new Color('#f4f0e6') : p.kind === 'boss' ? new Color('#1a1a22') : pick(SHIRT, r).clone().multiplyScalar(0.85);
      const pants = p.kind === 'boss' || p.kind === 'dealer' || p.kind === 'croupier' ? new Color('#101018') : p.dress ? skin.clone() : pick(PANTS, r);
      root.traverse((ob) => {
        const m = ob as Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = false;
        m.material = dressMaterial(m.material as Material, shirt, pants, skin);
      });
      const bones: BoneMap = {}; root.traverse((ob) => { for (const b of BONES) if (ob.name.endsWith(b) && !ob.name.includes('Hand') && ob.name.indexOf('mixamorig') === 0 && ob.name.replace('mixamorig', '').replace(':', '') === b) bones[b] = ob; });
      const mixer = new AnimationMixer(root), walk = mixer.clipAction(walkClip), idle = mixer.clipAction(idleClip);
      walk.play().setEffectiveWeight(0); idle.play().setEffectiveWeight(1); walk.time = r() * 1.2; idle.time = r() * 3;
      const s = (1.74 * p.h) / height; holder.scale.setScalar(s); holder.userData.s = s;
      // clothing overlays in metres, attached to the holder
      const over = new Group(); holder.add(over); over.scale.setScalar(p.h / s); const head = new Group(), torso = new Group(), hips = new Group(); over.add(head, torso, hips);
      const add = (par: Group, g: import('three').BufferGeometry, c: Color | string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rough = 0.5, metal = 0) => { const m = new Mesh(g, new MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); return m; };
      const hairC = p.kind === 'boss' ? new Color('#9a9a9a') : pick(HAIR, r);
      if (p.dress) add(hips, new CylinderGeometry(0.17, 0.34, 0.62, 28, 1, true), shirt.clone().multiplyScalar(1.05), 0, -0.3, 0, 1, 1, 1, 0.6);
      if (p.kind === 'dealer' || p.kind === 'croupier') add(torso, new CapsuleGeometry(0.175, 0.28, 6, 14), p.kind === 'dealer' ? '#0e0e14' : '#7a0f2c', 0, 0.03, 0.0, 1.22, 1, 0.78);
      if (!p.dress && p.kind !== 'dealer' && p.kind !== 'croupier') add(torso, new BoxGeometry(0.06, 0.26, 0.02), p.kind === 'boss' ? new Color('#FF2E78') : pick(SHIRT, r), 0, 0.06, -0.12);
      if (p.kind === 'dealer' || p.kind === 'croupier') add(torso, new BoxGeometry(0.16, 0.06, 0.03), '#c9a24a', 0, 0.26, -0.12, 1, 1, 1, 0.3, 1);
      add(head, new SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairC, 0, 0.125, 0.01, 1, 1, 1, 0.55);
      if (p.long) add(head, new CapsuleGeometry(0.1, 0.2, 5, 12), hairC, 0, -0.01, 0.085, 1.15, 1, 0.7, 0.55);
      if (p.kind === 'boss') add(head, new CylinderGeometry(0.15, 0.17, 0.12, 24), '#111116', 0, 0.22, 0, 1, 1, 1, 0.4);
      const blob = new Mesh(BLOB_GEO, blobMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015; blob.scale.setScalar(0.9 / s); blob.renderOrder = -1; holder.add(blob);
      return { holder, mixer, walk, idle, bones, over, head, torso, hips, cur: 'idle', k: 0, ratio: s / p.h };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, gltf]);

  useEffect(() => {
    rigs.forEach((rg) => group.current.add(rg.holder));
    ALL_CHAIRS.forEach((c, i) => { o.position.set(c.x, 0.24, c.z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); chairs.current.setMatrixAt(i, o.matrix); });
    chairs.current.instanceMatrix.needsUpdate = true;
    const g = group.current; return () => { rigs.forEach((rg) => g.remove(rg.holder)); };
  }, [rigs, o]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = state.clock.elapsedTime, T = now();
    const px = live.cam.x, pz = live.cam.z, seated = live.mode === 'explore' ? live.seat >= 0 : live.track % 2 === 0 && live.track >= 2 && live.trackP > 0.1 && live.trackP < 0.9;
    const L = last.current;
    if (live.roul.shown !== L.shown) { if (live.roul.shown >= 0) people.forEach((p) => { if (p.group === 'roul' && p.kind === 'idle') p.cheer = T + 1.8; }); L.shown = live.roul.shown; }
    if (live.bj.fired !== L.fired) { if (live.bj.fired) people.forEach((p) => { if (p.group === 'bj') p.cheer = T + 2; }); L.fired = live.bj.fired; }
    if (live.slot.jackpot !== L.jack) { if (live.slot.jackpot) people.forEach((p) => { if (p.group === 'slot') p.cheer = T + 2; }); L.jack = live.slot.jackpot; }
    let speaker: P | null = null, sd = 1e9;
    const say = (p: P, text: string, dur = 4.2, cd = 24) => { if (T < p.cool) return; p.say = text; p.sayUntil = T + dur; p.cool = T + cd; speak(text); };
    people.forEach((p, i) => {
      let pose: Pose = p.pose; const rg = rigs[i];
      const dp = Math.hypot(px - p.x, pz - p.z);
      if (p.kind === 'walker' || (p.kind === 'boss' && p.state === 'patrol')) {
        if (p.wait > 0) { p.wait -= dt; pose = 'stand'; } else {
          const n = graph[p.node], dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), step = p.speed * dt;
          if (d < 0.35) { const opts = n.n.filter((q) => q !== p.prev); const nx = opts.length ? opts[Math.floor(Math.random() * opts.length)] : p.prev; p.prev = p.node; p.node = nx; if (p.kind === 'walker' && Math.random() < 0.18) p.wait = 2 + Math.random() * 4; }
          else { p.x += (dx / d) * step; p.z += (dz / d) * step; p.yaw += wrap(yawTo(0, 0, dx, dz) - p.yaw) * Math.min(1, 6 * dt); }
          pose = 'walk';
        }
        if (p.kind === 'boss' && !seated && dp < 7.5 && T > p.cool) { p.state = 'greet'; p.stateT = T; }
      }
      if (p.kind === 'boss' && p.state !== 'patrol') {
        const el = T - p.stateT; p.yaw += wrap(yawTo(p.x, p.z, px, pz) - p.yaw) * Math.min(1, 7 * dt);
        if (el < 3.2) { pose = 'wave'; if (el < 0.1) say(p, 'Feeling lucky? Come and join the table.', 3.2, 0); }
        else if (el < 6.4) {
          let best: typeof STATIONS[number] = STATIONS[0], bd = 1e9; STATIONS.forEach((s) => { const d = Math.hypot(px - s.cx, pz - s.cz); if (d < bd) { bd = d; best = s; } });
          p.yaw += wrap(yawTo(p.x, p.z, best.cx, best.cz) - p.yaw) * Math.min(1, 5 * dt); pose = 'point';
          if (el < 3.4) say(p, `${best.label[0].toUpperCase()}${best.label.slice(1)} has a seat for you.`, 3, 0);
        } else { p.state = 'patrol'; p.cool = T + 28; }
        if (p.state === 'patrol') p.cool = T + 28;
      }
      if (p.kind === 'croupier' || p.kind === 'dealer') {
        if (dp < 14 && !seated) { p.yaw += wrap(yawTo(p.x, p.z, px, pz) - p.yaw) * Math.min(1, 3 * dt); if (dp < 12) say(p, p.kind === 'croupier' ? 'Place your bets!' : 'Cards on the house. Take a seat.', 3.2, 26); } else p.yaw += wrap(Math.PI - p.yaw) * Math.min(1, 2 * dt);
        pose = 'deal';
      }
      if (p.cheer > T) pose = 'cheer';
      if (p.kind === 'idle' && p.group === '' && dp < 4 && !seated) { p.yaw += wrap(yawTo(p.x, p.z, px, pz) - p.yaw) * Math.min(1, 2 * dt); }
      if (p.sayUntil > T && dp < sd) { sd = dp; speaker = p; }
      animate(p, pose, t, T);
      // ---- skip people you cannot see: far away or behind you ----
      { const ddx = p.x - px, ddz = p.z - pz, dist = Math.hypot(ddx, ddz); const fwdx = -Math.sin(live.mode === 'explore' ? live.walk.yaw : 0), fwdz = -Math.cos(live.mode === 'explore' ? live.walk.yaw : 0);
        const behind = live.mode === 'explore' && live.seat < 0 && dist > 4 && (ddx * fwdx + ddz * fwdz) / (dist || 1) < -0.35;
        const hide = dist > 30 || behind; rg.holder.visible = !hide; if (hide) { rg.holder.position.set(p.x, 0, p.z); return; } }
      // ---- drive the real skeleton ----
      const walking = pose === 'walk', want = walking ? 'walk' : 'idle';
      if (rg.cur !== want) rg.cur = want;
      rg.k += ((walking ? 1 : 0) - rg.k) * Math.min(1, 7 * dt);
      rg.walk.setEffectiveWeight(rg.k); rg.idle.setEffectiveWeight(1 - rg.k); rg.walk.timeScale = Math.max(0.5, p.speed / 1.15);
      rg.mixer.update(dt);
      const h = rg.holder, s = h.userData.s as number, sitDrop = pose === 'seated' || (pose === 'cheer' && p.kind === 'seated') ? 0.43 * p.h : 0;
      h.position.set(p.x, -sitDrop, p.z); h.rotation.y = p.yaw; h.updateMatrixWorld(true);
      rg.over.position.y = 0; // overlays are authored at standing height; lowering the holder lowers them too
      const B = rg.bones;
      if (sitDrop > 0) { rot(B.LeftUpLeg, h, 'x', 1.55); rot(B.RightUpLeg, h, 'x', 1.55); rot(B.LeftLeg, h, 'x', -1.5); rot(B.RightLeg, h, 'x', -1.5); }
      if (!walking) {
        rot(B.LeftArm, h, 'x', J.uaL - 0.04); rot(B.RightArm, h, 'x', J.uaR - 0.04); rot(B.LeftForeArm, h, 'x', J.elL - 0.2); rot(B.RightForeArm, h, 'x', J.elR - 0.2);
        rot(B.Head, h, 'y', J.hy); rot(B.Head, h, 'x', J.hp);
      } else rot(B.Head, h, 'y', J.hy * 0.5);
      const follow = (g: Group, b: Object3D | undefined) => { if (!b) return; b.getWorldPosition(v); h.worldToLocal(v); g.position.copy(v).multiplyScalar(rg.ratio); };
      follow(rg.head, B.Head); follow(rg.torso, B.Spine1); follow(rg.hips, B.Hips);
      void s;
    });
    const B = live.bubble;
    if (speaker) { const s = speaker as P; v.set(s.x, 1.95 * s.h + 0.15, s.z).project(camera as PerspectiveCamera); B.on = v.z < 1 && Math.abs(v.x) < 1.2; B.text = s.say; B.sx = (v.x * 0.5 + 0.5) * innerWidth; B.sy = (-v.y * 0.5 + 0.5) * innerHeight; } else B.on = false;
  });
  return (<>
    <group ref={group} />
    <instancedMesh ref={chairs} args={[chairGeo, chairMat, ALL_CHAIRS.length]} frustumCulled={false} />
  </>);
}
useGLTF.preload('/models/xbot.glb');

/** The side tables: felt, brass, a neon ring and a sign each. People sit around them. */
export function SideTables() {
  const ring = useRef<(import('three').Mesh | null)[]>([]);
  useFrame((s) => { ring.current.forEach((m, i) => { if (!m) return; (m.material as MeshBasicMaterial).color.set(i % 2 ? '#FFC66B' : '#ffe2b0').multiplyScalar(2.0); }); });
  return (<>
    {SIDE_TABLES.map((t, i) => (
      <group key={i} position={[t.x, 0, t.z]}>
        <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.9, 1.1, 0.7, 24]} /><meshStandardMaterial color="#1A0B14" roughness={0.3} metalness={0.4} /></mesh>
        <mesh position={[0, 0.74, 0]}><cylinderGeometry args={[1.75, 1.75, 0.12, 48]} /><meshStandardMaterial color={t.felt} roughness={1} /></mesh>
        <mesh position={[0, 0.76, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[1.82, 0.13, 14, 64]} /><meshPhysicalMaterial color="#5a1022" roughness={0.3} clearcoat={1} /></mesh>
        <mesh position={[0, 0.9, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[1.82, 0.03, 10, 64]} /><meshStandardMaterial color="#e0b552" metalness={1} roughness={0.15} /></mesh>
        <group position={[0, 0, 0]} rotation-y={t.x < 0 ? Math.PI / 2 : -Math.PI / 2}>
          {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 5.55, 0]}><cylinderGeometry args={[0.02, 0.02, 3.3, 8]} /><meshStandardMaterial color="#c9a24a" metalness={1} roughness={0.25} /></mesh>)}
          <mesh position={[0, 3.9, 0]}><boxGeometry args={[2.3, 0.62, 0.06]} /><meshStandardMaterial color="#1c0f08" roughness={0.45} /></mesh>
          <Text position={[0, 3.9, 0.04]} font="/fonts/monoton.woff" fontSize={0.34} anchorX="center" anchorY="middle">{t.name}<meshBasicMaterial toneMapped={false} color={new Color('#FFE2B0').multiplyScalar(1.7)} /></Text>
        </group>
        {[0, 1, 2].map((c) => <mesh key={c} position={[Math.cos(c * 2.1) * 0.9, 0.84 + 0.02, Math.sin(c * 2.1) * 0.9]}><cylinderGeometry args={[0.1, 0.1, 0.05 + c * 0.03, 16]} /><meshStandardMaterial color={['#B3123F', '#C8A24A', '#F4EBDD'][c]} roughness={0.3} /></mesh>)}
      </group>
    ))}
  </>);
}
