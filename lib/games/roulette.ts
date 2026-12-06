import { randInt } from './rng';
/** European single-zero roulette. Pocket order is the physical wheel order. */
export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export type BetKind = 'straight' | 'red' | 'black' | 'odd' | 'even' | 'low' | 'high' | 'dozen1' | 'dozen2' | 'dozen3';
export interface Bet { kind: BetKind; n?: number; stake: number }
/** Total returned to the player (stake included) for a winning bet. */
export function payout(b: Bet, num: number): number {
  const win = (() => {
    switch (b.kind) {
      case 'straight': return num === b.n ? 36 : 0;
      case 'red': return num > 0 && RED.has(num) ? 2 : 0;
      case 'black': return num > 0 && !RED.has(num) ? 2 : 0;
      case 'odd': return num > 0 && num % 2 === 1 ? 2 : 0;
      case 'even': return num > 0 && num % 2 === 0 ? 2 : 0;
      case 'low': return num >= 1 && num <= 18 ? 2 : 0;
      case 'high': return num >= 19 ? 2 : 0;
      case 'dozen1': return num >= 1 && num <= 12 ? 3 : 0;
      case 'dozen2': return num >= 13 && num <= 24 ? 3 : 0;
      case 'dozen3': return num >= 25 ? 3 : 0;
    }
  })();
  return win * b.stake;
}
export function spin(): number { return randInt(37); }
export function settle(bets: Bet[], num: number) { const staked = bets.reduce((a, b) => a + b.stake, 0), returned = bets.reduce((a, b) => a + payout(b, num), 0); return { staked, returned, net: returned - staked }; }
