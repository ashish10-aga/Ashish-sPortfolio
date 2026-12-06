import { rand } from './rng';

/** Symbols in the fixed order of every 3D reel strip. */
export const SYMBOLS = ['cherry', 'bell', 'star', 'diamond', 'crown', 'heart', 'bar', 'seven'] as const;
export type Sym = (typeof SYMBOLS)[number];
export interface Theme { name: string; color: string; weights: number[]; pays: number[]; c1: number; c2: number; rtp: number; hit: number }

/** Ten machines. Every paytable is tuned to roughly 95% return to player (rtp is computed exactly, hit is the win frequency). */
export const THEMES: Theme[] = [
  { name: 'Lucky Sevens', color: '#B5485F', weights: [20, 16, 14, 13, 11, 10, 9, 7], pays: [3, 5, 9, 15, 33, 39, 61, 136], c1: 1, c2: 3, rtp: 0.9482, hit: 0.5 },
  { name: 'Gold Rush', color: '#C9A24A', weights: [22, 18, 15, 12, 11, 9, 8, 5], pays: [2, 3, 6, 14, 25, 40, 65, 253], c1: 1, c2: 3, rtp: 0.9519, hit: 0.539 },
  { name: 'Neon Nights', color: '#4C8F86', weights: [22, 15, 14, 12, 11, 10, 9, 7], pays: [3, 7, 11, 22, 39, 45, 71, 150], c1: 1, c2: 2, rtp: 0.9519, hit: 0.537 },
  { name: 'Royal Crown', color: '#8A74B8', weights: [20, 15, 14, 13, 12, 10, 9, 7], pays: [3, 6, 9, 15, 26, 39, 61, 134], c1: 1, c2: 3, rtp: 0.9483, hit: 0.5 },
  { name: 'Cherry Bomb', color: '#B8553F', weights: [24, 14, 12, 11, 10, 10, 10, 9], pays: [2, 4, 7, 13, 22, 20, 22, 13], c1: 1, c2: 3, rtp: 0.9514, hit: 0.571 },
  { name: 'Diamond Dash', color: '#5D93B8', weights: [18, 14, 14, 14, 12, 10, 10, 8], pays: [6, 9, 11, 15, 32, 49, 56, 109], c1: 1, c2: 3, rtp: 0.9493, hit: 0.461 },
  { name: 'Emerald Isle', color: '#4B8F62', weights: [24, 17, 15, 12, 10, 9, 8, 5], pays: [2, 2, 4, 10, 22, 27, 44, 77], c1: 1, c2: 3, rtp: 0.9519, hit: 0.573 },
  { name: 'High Voltage', color: '#D9B650', weights: [22, 13, 13, 12, 11, 10, 10, 9], pays: [2, 7, 9, 14, 25, 29, 33, 46], c1: 1, c2: 3, rtp: 0.9508, hit: 0.536 },
  { name: 'Midnight Bar', color: '#9C6AAE', weights: [21, 15, 13, 13, 11, 10, 9, 8], pays: [3, 5, 10, 13, 29, 34, 53, 75], c1: 1, c2: 3, rtp: 0.9516, hit: 0.518 },
  { name: 'Star Fortune', color: '#C9783A', weights: [23, 16, 14, 12, 11, 9, 8, 7], pays: [2, 3, 6, 12, 21, 33, 54, 66], c1: 1, c2: 3, rtp: 0.9518, hit: 0.555 },
];

export interface SpinResult { stops: number[]; win: number; mult: number; kind: 'none' | 'cherry1' | 'cherry2' | 'triple'; sym: number }

/** One spin. The server (or this module for now) is the only place a result is decided. */
export function spin(theme: Theme, bet: number): SpinResult {
  const W = theme.weights.reduce((a, b) => a + b, 0);
  const pick = () => { let r = rand() * W; for (let i = 0; i < 8; i++) { r -= theme.weights[i]; if (r < 0) return i; } return 7; };
  const stops = [pick(), pick(), pick()];
  return score(theme, stops, bet);
}
export function score(theme: Theme, stops: number[], bet: number): SpinResult {
  const [a, b, c] = stops;
  if (a === b && b === c) { const m = theme.pays[a]; return { stops, win: m * bet, mult: m, kind: 'triple', sym: a }; }
  const ch = stops.filter((s) => s === 0).length;
  if (ch === 2) return { stops, win: theme.c2 * bet, mult: theme.c2, kind: 'cherry2', sym: 0 };
  if (ch === 1) return { stops, win: theme.c1 * bet, mult: theme.c1, kind: 'cherry1', sym: 0 };
  return { stops, win: 0, mult: 0, kind: 'none', sym: -1 };
}
/** Exact return to player by enumerating all 512 outcomes. */
export function exactRtp(theme: Theme) {
  const W = theme.weights.reduce((x, y) => x + y, 0); let tot = 0, hit = 0;
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) {
    const p = (theme.weights[a] / W) * (theme.weights[b] / W) * (theme.weights[c] / W), r = score(theme, [a, b, c], 1);
    tot += p * r.win; if (r.win > 0) hit += p;
  }
  return { rtp: tot, hit };
}
