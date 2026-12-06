/** Mutable per-frame state. Read inside useFrame / gsap ticker. Never put this in React state. */
import type { Card } from './games/blackjack';
export const now = () => performance.now() / 1000;
export const live = {
  v: 0, track: 0, trackP: 0, px: 0, py: 0,
  gate: 0, signT: -1, flash: 0, shake: 0, signPulse: 0,
  reduced: false, app: 'portfolio' as 'portfolio' | 'play', overUI: false,
  mode: 'tour' as 'tour' | 'explore', seat: -1, glide: 0,
  walk: { x: 0, z: 6, yaw: 0, pitch: 0, tx: null as number | null, tz: null as number | null, vel: 0 }, cam: { x: 0, y: 1.7, z: 6 },
  keys: {} as Record<string, boolean>, joy: { x: 0, y: 0 }, dragged: false, prompt: -1,
  bubble: { on: false, text: '', sx: 0, sy: 0 },
  crowd: 1, // QA only: ?crowd=0.2 spawns fewer people
  lite: false, // QA only: ?lite=1 drops shadows, AO and resolution so a software renderer can take screenshots
  snap: false, // QA only: ?snap=1 disables camera damping so screenshots are exact
  /** Roulette: scroll never drives it. The visitor spins it. */
  roul: { shown: -1, spinning: false, t0: 0, dur: 5.6, to: 0, toAng: 0, prevRel: 0, fan: false, spins: 0, lastNum: -1 },
  /** Slots: lever drag/click/button drives it. */
  slot: { idx: [0, 0, 0] as number[], jackpot: false, spinning: false, big: false, spins: 0, pull: 0 },
  /** Blackjack: Deal / Hit / Stand drive it. n = cards dealt (0..4). */
  bj: { n: 0, dn: 0, t: [0, 0, 0, 0, 0, 0, 0, 0] as number[], dt: [0, 0, 0, 0, 0, 0, 0, 0] as number[], stood: false, fired: false, player: [] as Card[], dealer: [] as Card[], reveal: false, last: 0 },
  dice: { total: 0, rolled: false },
};
export const fx = {
  burst: (_x: number, _y: number, _z: number, _n: number) => {},
  spinWheel: (_target?: number) => {}, spinToPocket: (_k: number) => {}, slotSpinTo: (_stops: number[]) => {}, startPlay: () => {},
  pullLever: () => {},
  bjDeal: () => {}, bjHit: () => {}, bjStand: () => {}, bjReset: () => {},
  roll: () => {},
  openProject: (_id: string) => {},
  sit: (_k: number) => {}, stand: () => {}, setMode: (_m: 'tour' | 'explore') => {},
};
