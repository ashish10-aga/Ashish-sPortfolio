'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, MathUtils, PerspectiveCamera } from 'three';
import { live } from '@/lib/live';
import { MACHINES } from '@/lib/world';
import { lerp, sm, damp } from '@/lib/mathx';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Pose = { p: Vector3; l: Vector3; fov: number };
const mk = (p: Vector3, l: Vector3, fov: number, push = 0): { s: Pose; e: Pose } => {
  const dir = l.clone().sub(p).normalize();
  return { s: { p, l, fov }, e: { p: p.clone().addScaledVector(dir, push), l: l.clone(), fov } };
};
/** Dock poses. Index = station number (track / 2). Positions in metres, hall runs along -Z. */
const DOCKS = [
  { s: { p: V(0, 1.7, 6), l: V(0, 2.6, 0), fov: 55 }, e: { p: V(0, 1.7, 1.5), l: V(0, 1.8, -8), fov: 55 } }, // lobby: pushes 4.5m forward
  mk(V(0, 3.5, -11.2), V(0, 1.5, -18), 42, 0.4),   // roulette
  mk(V(1.0, 2.2, -26.6), V(0, 1.6, -36), 38, 0.5), // slots
  mk(V(0, 3.7, -46.6), V(0, 0.9, -54), 40, 0.4),   // blackjack
  mk(V(0, 1.9, -63.2), V(0, 3.0, -70), 46, 0.4),     // cashier
];
export function dockPose(k: number, f: number) { return fit(DOCKS[k].s, k === 0 ? 1 : f); }
const MID_X = [3, -3, 3, -3];
const _a = V(0, 0, 0), _b = V(0, 0, 0), _m = V(0, 0, 0);
const cur = { p: V(0, 1.7, 9), l: V(0, 2.6, 0), fov: 70, init: false };
const tgt = { p: V(0, 0, 0), l: V(0, 0, 0), fov: 50, roll: 0 };

function fit(pose: Pose, f: number): Pose {
  if (f === 1) return pose;
  return { p: pose.l.clone().add(pose.p.clone().sub(pose.l).multiplyScalar(f)), l: pose.l, fov: pose.fov };
}
function solve(track: number, tp: number, f: number) {
  if (track % 2 === 0) {
    const k = track / 2, d = DOCKS[k], a = sm(0, 1, tp), ff = k === 0 ? 1 : f;
    const s = fit(d.s, ff), e = fit(d.e, ff);
    tgt.p.lerpVectors(s.p, e.p, a); tgt.l.lerpVectors(s.l, e.l, a); tgt.fov = lerp(s.fov, e.fov, a); tgt.roll = 0;
  } else {
    const k = (track - 1) / 2, A = DOCKS[k].e, B = DOCKS[k + 1].s, ff = k + 1 === 0 ? 1 : f;
    const a = fit(A, k === 0 ? 1 : f), b = fit(B, ff), t = sm(0, 1, tp);
    _a.copy(a.p); _b.copy(b.p); _m.copy(_a).lerp(_b, 0.5); _m.x += MID_X[k]; _m.y += 0.35;
    const u = 1 - t; // quadratic bezier = S-curve walk
    tgt.p.set(u * u * _a.x + 2 * u * t * _m.x + t * t * _b.x, u * u * _a.y + 2 * u * t * _m.y + t * t * _b.y, u * u * _a.z + 2 * u * t * _m.z + t * t * _b.z);
    tgt.l.lerpVectors(a.l, b.l, t); tgt.fov = lerp(a.fov, b.fov, t);
    tgt.roll = MathUtils.degToRad(1.5) * Math.sin(Math.PI * t) * Math.sign(MID_X[k]);
  }
}

export function CameraRig() {
  const { camera, size } = useThree();
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), cam = camera as PerspectiveCamera, t = state.clock.elapsedTime;
    const aspect = size.width / size.height, f = aspect < 1 ? 1.75 : aspect < 1.3 ? 1.25 : 1;
    const ex = live.mode === 'explore', walking = ex && live.seat < 0;
    if (ex) {
      if (live.seat >= 100) { const m = MACHINES[live.seat - 100]; tgt.p.set(m.x + m.dir * 3.7, 1.7, m.z); tgt.l.set(m.x, 1.7, m.z); tgt.fov = 50; tgt.roll = 0; }
      else if (live.seat >= 0) { const d = dockPose(live.seat + 1, f); tgt.p.copy(d.p); tgt.l.copy(d.l); tgt.fov = d.fov; tgt.roll = 0; }
      else { const W = live.walk, c = Math.cos(W.pitch); tgt.p.set(W.x, 1.7, W.z); tgt.l.set(W.x - Math.sin(W.yaw) * c * 10, 1.7 + Math.sin(W.pitch) * 10, W.z - Math.cos(W.yaw) * c * 10); tgt.fov = 66; tgt.roll = 0; }
    } else {
      let tr = live.track, tp = live.trackP;
      if (live.reduced && tr % 2 === 1) { tr = tp < 0.5 ? tr - 1 : tr + 1; tp = tp < 0.5 ? 1 : 0; } // cut instead of travel
      solve(tr, tp, f);
    }
    live.glide = Math.max(0, live.glide - dt);
    tgt.p.z += (1 - live.gate) * 4; tgt.fov += (1 - live.gate) * 15;
    if (!live.reduced && !walking) {
      tgt.p.x += (Math.sin(t * 0.9) + Math.sin(t * 1.7 + 2)) * 0.006; tgt.p.y += Math.sin(t * 1.3 + 1) * 0.006; // handheld
      tgt.l.x += live.px * 0.45; tgt.l.y += live.py * 0.28;                                                      // pointer parallax
    }
    tgt.fov += live.reduced ? 0 : Math.min(Math.abs(live.v) / 4000, 3);                                         // velocity kick
    if (!cur.init) { cur.p.copy(tgt.p); cur.l.copy(tgt.l); cur.fov = tgt.fov; cur.init = true; }
    const lam = live.reduced || live.snap ? 1000 : walking && live.glide <= 0 ? 16 : 4;
    cur.p.set(damp(cur.p.x, tgt.p.x, lam, dt), damp(cur.p.y, tgt.p.y, lam, dt), damp(cur.p.z, tgt.p.z, lam, dt));
    cur.l.set(damp(cur.l.x, tgt.l.x, lam, dt), damp(cur.l.y, tgt.l.y, lam, dt), damp(cur.l.z, tgt.l.z, lam, dt));
    cur.fov = damp(cur.fov, tgt.fov, lam, dt);
    cam.position.copy(cur.p); live.cam.x = cur.p.x; live.cam.y = cur.p.y; live.cam.z = cur.p.z;
    if (live.shake > 0) { cam.position.x += (Math.random() - 0.5) * 0.14 * live.shake; cam.position.y += (Math.random() - 0.5) * 0.1 * live.shake; live.shake = Math.max(0, live.shake - dt * 2.2); } cam.lookAt(cur.l); cam.rotateZ(tgt.roll);
    if (Math.abs(cam.fov - cur.fov) > 0.01) { cam.fov = cur.fov; cam.updateProjectionMatrix(); }
  });
  return null;
}
