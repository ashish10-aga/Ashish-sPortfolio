'use client';
import { useEffect, useRef } from 'react';
import { PerspectiveCamera, Vector3, Mesh } from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { fx, live } from '@/lib/live';
import { STATIONS, MACHINES, resolve } from '@/lib/world';
import { useHouse } from '@/lib/store';
import { audio } from '@/lib/audio';
import { getLenis, scrollToTrack } from '@/lib/scroll';
import { TRACKS } from '@/lib/tracks';

const MOVE = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
const TRACK_OF = [2, 4, 6, 8];

/** First-person walking: WASD / arrows, drag to look, joystick on touch. E sits you at a table, Esc stands you up. */
export function Walker() {
  const { camera, gl } = useThree();
  const marker = useRef<Mesh>(null!), stuck = useRef({ t: 0, x: 0, z: 0 });
  useEffect(() => {
    const st = useHouse.getState;
    const setMode = (m: 'tour' | 'explore') => {
      if (live.mode === m) return;
      if (m === 'explore') {
        const parked = live.track % 2 === 0 && live.trackP > 0.1 && live.trackP < 0.9 && live.track >= 2;
        live.mode = 'explore'; live.glide = 1.2;
        if (parked) { live.seat = (live.track - 2) / 2; }
        else { live.seat = -1; live.walk.x = camera.position.x; live.walk.z = camera.position.z; const d = camera.getWorldDirection(camera.position.clone()); live.walk.yaw = Math.atan2(-d.x, -d.z); live.walk.pitch = 0; }
        document.documentElement.classList.add('locked'); getLenis()?.stop();
        st().set({ mode: 'explore' });
      } else {
        live.mode = 'tour'; live.glide = 1.2;
        const k = live.seat >= 0 ? live.seat : nearest(live.cam.x, live.cam.z);
        live.seat = -1; document.documentElement.classList.remove('locked'); getLenis()?.start();
        scrollToTrack(TRACK_OF[k], 0.3, true); st().set({ mode: 'tour' });
      }
    };
    const nearest = (x: number, z: number) => { let b = 0, bd = 1e9; STATIONS.forEach((s) => { const d = Math.hypot(x - s.cx, z - s.cz); if (d < bd) { bd = d; b = s.k; } }); return b; };
    fx.setMode = setMode;
    fx.sit = (k) => {
      if (live.mode !== 'explore') return; live.seat = k; live.glide = 1.2; live.prompt = -1; live.walk.tx = null; st().set({ seat: k }); audio.chip();
      if (k < 100) { audio.station(k + 1); st().award('st' + TRACK_OF[k], 50, 'at the table'); }
    };
    fx.stand = () => {
      if (live.seat < 0) return;
      if (live.seat >= 100) { const m = MACHINES[live.seat - 100]; live.walk.x = m.stand.x; live.walk.z = m.stand.z; live.walk.yaw = Math.atan2(-(m.x - m.stand.x), -(m.z - m.stand.z)); }
      else { const s = STATIONS[live.seat], a = s.approach; live.walk.x = a.x; live.walk.z = a.z; live.walk.yaw = Math.atan2(-(s.cx - a.x), -(s.cz - a.z)); }
      live.walk.pitch = -0.1; live.seat = -1; live.glide = 1.2; st().set({ seat: -1 });
    };
    fx.startPlay = () => {
      live.mode = 'explore'; live.seat = -1; live.glide = 1.2; live.walk.x = 0; live.walk.z = 6; live.walk.yaw = 0; live.walk.pitch = -0.05; live.walk.tx = null;
      document.documentElement.classList.add('locked'); getLenis()?.stop(); st().set({ mode: 'explore', seat: -1 });
    };
    if (st().entered && live.app === 'play') fx.startPlay();
    const ready = () => st().entered && !st().quick;
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea')) return;
      const k = e.key.toLowerCase();
      if (!ready()) return;
      if (MOVE.has(k)) {
        if (live.mode === 'tour') { setMode('explore'); }
        if (live.mode === 'explore' && live.seat >= 0) fx.stand();
        live.keys[k] = true; e.preventDefault();
      } else if (k === 'e' && live.mode === 'explore' && live.prompt >= 0) fx.sit(live.prompt);
      else if (k === 'escape' && live.mode === 'explore' && live.seat >= 0) fx.stand();
      else if (k === 'shift') live.keys.shift = true;
    };
    const up = (e: KeyboardEvent) => { live.keys[e.key.toLowerCase()] = false; };
    const blur = () => { live.keys = {}; };
    // drag to look
    let drag: { x: number; y: number; moved: number } | null = null;
    const ptr = (e: PointerEvent) => { live.overUI = e.target !== gl.domElement; };
    window.addEventListener('pointermove', ptr);
    const pd = (e: PointerEvent) => { if (live.mode !== 'explore' || live.seat >= 0 || e.target !== gl.domElement || st().hoverLabel) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; live.dragged = false; };
    const pm = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 0) live.overUI = false; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved > 6) live.dragged = true; live.walk.yaw += dx * 0.0035; live.walk.pitch = Math.max(-0.9, Math.min(0.9, live.walk.pitch + dy * 0.0025)); };
    const pu = () => { drag = null; setTimeout(() => { live.dragged = false; }, 0); };
    const clickGuard = (e: MouseEvent) => { if (live.dragged) { e.stopPropagation(); e.preventDefault(); } };
    const ray = new Vector3();
    const click = (e: MouseEvent) => {
      if (live.mode !== 'explore' || live.seat >= 0 || live.dragged || e.target !== gl.domElement || st().hoverLabel) return;
      const cam = camera as PerspectiveCamera; ray.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
      if (ray.y > -0.02) return; const tt = -cam.position.y / ray.y; if (tt > 40) return;
      live.walk.tx = cam.position.x + ray.x * tt; live.walk.tz = cam.position.z + ray.z * tt; audio.hover();
    };
    const wheel = (e: WheelEvent) => { if (live.mode !== 'explore' || live.seat >= 0 || !ready()) return; e.preventDefault(); live.walk.tx = null; live.walk.vel = Math.max(-7, Math.min(7, live.walk.vel - e.deltaY * 0.012)); };
    window.addEventListener('click', click); window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    window.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); window.addEventListener('click', clickGuard, true);
    return () => { window.removeEventListener('pointermove', ptr); window.removeEventListener('click', click); window.removeEventListener('wheel', wheel); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('click', clickGuard, true); gsap.killTweensOf(live.walk); };
  }, [camera, gl]);

  useFrame((_, dtRaw) => {
    const mk = marker.current;
    if (live.mode !== 'explore' || live.seat >= 0) { if (live.mode === 'explore') live.prompt = -1; if (mk) mk.visible = false; live.walk.tx = null; return; }
    const dt = Math.min(dtRaw, 0.05), K = live.keys, W = live.walk;
    if (!live.dragged && !live.overUI && !live.reduced) { // natural mouse look: just move the mouse. Centre = still, edges = turn, up/down = tilt
      const dead = 0.3, ax = Math.abs(live.px), ex = ax > dead ? Math.sign(live.px) * ((ax - dead) / (1 - dead)) : 0;
      W.yaw -= ex * 1.9 * dt; W.pitch += (Math.max(-0.7, Math.min(0.7, live.py * 0.55)) - W.pitch) * Math.min(1, 4 * dt);
    }
    let fwd = ((K.w || K.arrowup) ? 1 : 0) - ((K.s || K.arrowdown) ? 1 : 0) - live.joy.y;
    const str = (K.d ? 1 : 0) - (K.a ? 1 : 0) + live.joy.x;
    W.yaw += (((K.arrowleft ? 1 : 0) - (K.arrowright ? 1 : 0)) * 1.8) * dt;
    let sp = (K.shift ? 5.2 : 3.1) * dt, mx = 0, mz = 0;
    if (fwd || str) W.tx = null;
    if (W.tx != null && W.tz != null) {
      const dx = W.tx - W.x, dz = W.tz - W.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { W.tx = null; } else {
        const hd = Math.atan2(-dx, -dz); let df = hd - W.yaw; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; W.yaw += df * Math.min(1, 4 * dt);
        mx = (dx / d) * 3.3 * dt; mz = (dz / d) * 3.3 * dt;
        const S = stuck.current; S.t += dt; if (S.t > 0.5) { if (Math.hypot(W.x - S.x, W.z - S.z) < 0.5) W.tx = null; S.t = 0; S.x = W.x; S.z = W.z; }
      }
    }
    if (Math.abs(W.vel) > 0.02) { fwd += W.vel * dt * 2; W.vel *= Math.exp(-5 * dt); sp = Math.max(sp, 0.0001); }
    const fx_ = -Math.sin(W.yaw), fz = -Math.cos(W.yaw), rx = Math.cos(W.yaw), rz = -Math.sin(W.yaw);
    const fwdMove = (K.w || K.arrowup || K.s || K.arrowdown || live.joy.y) ? fwd * sp : fwd * 0.5;
    let nx = W.x + (fx_ * fwdMove + rx * str * sp) + mx, nz = W.z + (fz * fwdMove + rz * str * sp) + mz;
    [nx, nz] = resolve(nx, nz); W.x = nx; W.z = nz;
    let p = -1; for (const s of STATIONS) if (Math.hypot(W.x - s.approach.x, W.z - s.approach.z) < 3.4) p = s.k;
    for (const m of MACHINES) if (Math.hypot(W.x - m.stand.x, W.z - m.stand.z) < 1.5) p = 100 + m.i;
    live.prompt = p;
    if (mk) { const on = W.tx != null; mk.visible = on; if (on) { mk.position.set(W.tx as number, 0.04, W.tz as number); mk.scale.setScalar(1 + Math.sin(performance.now() / 160) * 0.12); } }
  });
  return (
    <mesh ref={marker} rotation-x={-Math.PI / 2} visible={false}>
      <ringGeometry args={[0.22, 0.32, 32]} /><meshBasicMaterial color="#FFB020" toneMapped={false} transparent opacity={0.9} />
    </mesh>
  );
}
