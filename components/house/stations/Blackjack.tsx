'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, DoubleSide, MeshStandardMaterial, Texture } from 'three';
import { fx, live, now } from '@/lib/live';
import { clamp, damp, sm } from '@/lib/mathx';
import { cardBack, cardFace, feltTex } from '@/lib/tex';
import { audio } from '@/lib/audio';
import { useHouse } from '@/lib/store';
import { syncBj, resetBj } from '@/lib/bjsync';
import type { Card } from '@/lib/games/blackjack';

/** Portfolio mode plays a scripted hand (5, 3, 2, then the Ace for 21). Play mode shows whatever the real engine dealt. */
export const SCRIPT: Card[] = [{ rank: '5', suit: '♦' }, { rank: '3', suit: '♥' }, { rank: '2', suit: '♣' }, { rank: 'A', suit: '♠' }];
const HOUSE_HAND: Card[] = [{ rank: 'K', suit: '♠' }, { rank: '8', suit: '♦' }];
const SHOE = [2.6, 1.2, 1.0], MAXC = 8;
const em = { emissive: '#ffffff', emissiveIntensity: 0.2 } as const;

export function Blackjack() {
  const g = useRef<Group>(null!), dealerG = useRef<Group>(null!);
  const pg = useRef<Group[]>([]), pf = useRef<Group[]>([]), dgp = useRef<Group[]>([]), df = useRef<Group[]>([]);
  const pm = useRef<MeshStandardMaterial[]>([]), dm = useRef<MeshStandardMaterial[]>([]);
  const felt = useMemo(() => { const t = feltTex(); t.repeat.set(5, 3); return t; }, []);
  const back = useMemo(() => cardBack(), []);
  const cache = useRef(new Map<string, Texture>());
  const face = (c: Card) => { const k = c.rank + c.suit; let t = cache.current.get(k); if (!t) { t = cardFace(c.rank, c.suit); cache.current.set(k, t); } return t; };
  const st = useRef({ pk: Array<string>(MAXC).fill(''), dk: Array<string>(MAXC).fill(''), pcur: Array.from({ length: MAXC }, () => [SHOE[0], SHOE[1], SHOE[2]]), dcur: Array.from({ length: MAXC }, () => [SHOE[0], SHOE[1], SHOE[2]]), hole: Math.PI, landed: Array<boolean>(2 * MAXC).fill(false) });

  useEffect(() => {
    const B = live.bj;
    fx.bjDeal = () => { if (live.app !== 'portfolio' || B.n > 0) return; B.stood = false; B.fired = false; syncBj(SCRIPT.slice(0, 2), HOUSE_HAND, false); audio.card(); setTimeout(() => audio.card(), 500); };
    fx.bjHit = () => { if (live.app !== 'portfolio' || B.n < 2 || B.n >= 4 || now() - B.last < 0.9) return; B.stood = false; syncBj(SCRIPT.slice(0, B.n + 1), HOUSE_HAND, false); audio.card(); };
    fx.bjStand = () => { if (live.app !== 'portfolio' || B.n < 2 || B.n >= 4) return; B.stood = true; B.reveal = true; audio.chip(); live.shake = 0.2; };
    fx.bjReset = () => { resetBj(); };
    resetBj();
  }, []);

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), B = live.bj, t = now(), S = st.current;
    g.current.position.x = s.size.width / s.size.height < 1 ? 0 : -1.3;
    const place = (i: number, who: 'p' | 'd') => {
      const n = who === 'p' ? B.n : B.dn, grp = (who === 'p' ? pg : dgp).current[i], fl = (who === 'p' ? pf : df).current[i], mat = (who === 'p' ? pm : dm).current[i];
      if (!grp) return;
      const card = i < n ? (who === 'p' ? B.player[i] : B.dealer[i]) : undefined, t0 = who === 'p' ? B.t[i] : B.dt[i];
      if (!card || t < t0) { grp.visible = false; (who === 'p' ? S.landed : S.landed)[(who === 'p' ? 0 : MAXC) + i] = false; return; }
      const key = card.rank + card.suit, keys = who === 'p' ? S.pk : S.dk;
      if (keys[i] !== key) { keys[i] = key; const tx = face(card); mat.map = tx; mat.emissiveMap = tx; mat.needsUpdate = true; }
      const q = clamp((t - t0) / 0.9), u = 1 - q, cur = (who === 'p' ? S.pcur : S.dcur)[i];
      const tx = (i - (n - 1) / 2) * 0.56, ty = 1.035 + i * 0.004, tz = who === 'p' ? 1.7 : -1.45;
      if (q < 1) { cur[0] = u * u * SHOE[0] + 2 * u * q * ((SHOE[0] + tx) / 2) + q * q * tx; cur[1] = u * u * SHOE[1] + 2 * u * q * (SHOE[1] + 1.1) + q * q * ty; cur[2] = u * u * SHOE[2] + 2 * u * q * ((SHOE[2] + tz) / 2) + q * q * tz; }
      else { cur[0] = damp(cur[0], tx, 9, dt); cur[1] = ty; cur[2] = tz; }
      grp.visible = true; grp.position.set(cur[0], cur[1], cur[2]); grp.rotation.y = (1 - q) * 1.1 + (i % 2 ? -0.08 : 0.08) * q;
      const isHole = who === 'd' && i === 1;
      fl.rotation.y = isHole ? S.hole : Math.PI * (1 - sm(0.55, 0.95, q));
      const idx = (who === 'p' ? 0 : MAXC) + i;
      if (q >= 1 && !S.landed[idx]) { S.landed[idx] = true; audio.chip(); }
    };
    S.hole = damp(S.hole, B.reveal ? 0 : Math.PI, 8, dt);
    for (let i = 0; i < MAXC; i++) { place(i, 'p'); place(i, 'd'); }
    if (B.n === 0 && B.dn === 0) S.landed.fill(false);
    // scripted Ace burst (portfolio)
    if (live.app === 'portfolio' && B.n === 4 && !B.fired && S.landed[3]) { B.fired = true; fx.burst(0, 1.4, -52, 140); live.flash = 1; live.shake = 0.8; audio.jackpot(); }
    if (B.n < 4) B.fired = false;
    const sh = B.stood ? Math.max(0, 1 - Math.abs(S.hole - 1.5)) : 0; dealerG.current.rotation.z = Math.sin(s.clock.elapsedTime * 60) * 0.015 * sh;
  });

  const cardEl = (who: 'p' | 'd', i: number) => (
    <group key={who + i} ref={(r) => { if (r) (who === 'p' ? pg : dgp).current[i] = r; }} visible={false}>
      <group rotation-x={-Math.PI / 2}>
        <group ref={(r) => { if (r) (who === 'p' ? pf : df).current[i] = r; }} rotation-y={Math.PI}>
          <mesh><planeGeometry args={[0.62, 0.9]} /><meshStandardMaterial ref={(m) => { if (m) (who === 'p' ? pm : dm).current[i] = m; }} {...em} transparent alphaTest={0.5} side={DoubleSide} roughness={0.5} /></mesh>
          <mesh rotation-y={Math.PI} position-z={-0.002}><planeGeometry args={[0.62, 0.9]} /><meshStandardMaterial map={back} emissiveMap={back} {...em} transparent alphaTest={0.5} roughness={0.5} /></mesh>
        </group>
      </group>
    </group>
  );
  return (
    <group position={[0, 0, -54]}>
      <group ref={g}>
        <mesh position={[0, 0.9, 0]} rotation-y={-Math.PI / 2}><cylinderGeometry args={[3.9, 3.9, 0.22, 72, 1, false, 0, Math.PI]} /><meshStandardMaterial map={felt} roughness={1} /></mesh>
        <mesh position={[0, 0.9, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[3.9, 0.12, 16, 72, Math.PI]} /><meshStandardMaterial color="#C8A24A" metalness={1} roughness={0.25} /></mesh>
        <mesh position={[0, 0.45, -0.4]}><boxGeometry args={[6.2, 0.9, 2.8]} /><meshStandardMaterial color="#1A0B14" roughness={0.3} metalness={0.4} /></mesh>
        <mesh position={[SHOE[0], SHOE[1] - 0.15, SHOE[2]]}><boxGeometry args={[0.7, 0.34, 1.0]} /><meshStandardMaterial color="#0a0608" roughness={0.3} metalness={0.6} /></mesh>
        <group ref={dealerG}>{Array.from({ length: MAXC }, (_, i) => cardEl('d', i))}</group>
        {Array.from({ length: MAXC }, (_, i) => cardEl('p', i))}
      </group>
    </group>
  );
}
void useHouse;
