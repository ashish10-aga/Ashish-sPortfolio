import { shuffle } from './rng';
export interface Card { rank: string; suit: '♠' | '♥' | '♦' | '♣' }
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS: Card['suit'][] = ['♠', '♥', '♦', '♣'];
export const cardValue = (c: Card) => (c.rank === 'A' ? 11 : ['J', 'Q', 'K'].includes(c.rank) ? 10 : Number(c.rank));
export function handValue(h: Card[]): { total: number; soft: boolean } {
  let t = h.reduce((a, c) => a + cardValue(c), 0), aces = h.filter((c) => c.rank === 'A').length;
  while (t > 21 && aces > 0) { t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}
export const isBlackjack = (h: Card[]) => h.length === 2 && handValue(h).total === 21;
export type Outcome = 'blackjack' | 'win' | 'push' | 'lose' | 'bust';
export interface Round { bet: number; player: Card[]; dealer: Card[]; phase: 'player' | 'done'; doubled: boolean; outcome?: Outcome; returned?: number }

/** Six-deck shoe, dealer stands on all 17s, blackjack pays 3:2, double on any two cards. No split or insurance (yet). */
export class Table {
  private shoe: Card[] = [];
  private fresh() { const s: Card[] = []; for (let d = 0; d < 6; d++) for (const r of RANKS) for (const u of SUITS) s.push({ rank: r, suit: u }); this.shoe = shuffle(s); }
  draw(): Card { if (this.shoe.length < 78) this.fresh(); return this.shoe.pop() as Card; }
  start(bet: number): Round {
    const r: Round = { bet, player: [this.draw()], dealer: [this.draw()], phase: 'player', doubled: false };
    r.player.push(this.draw()); r.dealer.push(this.draw());
    if (isBlackjack(r.player) || isBlackjack(r.dealer)) return this.finish(r);
    return r;
  }
  hit(r: Round): Round { r.player.push(this.draw()); if (handValue(r.player).total >= 21) return this.finish(r); return r; }
  stand(r: Round): Round { return this.finish(r); }
  double(r: Round): Round { r.doubled = true; r.bet *= 2; r.player.push(this.draw()); return this.finish(r); }
  private finish(r: Round): Round {
    const p = handValue(r.player).total;
    if (p <= 21 && !(isBlackjack(r.player) || isBlackjack(r.dealer))) while (handValue(r.dealer).total < 17) r.dealer.push(this.draw());
    const d = handValue(r.dealer).total, pb = isBlackjack(r.player), db = isBlackjack(r.dealer);
    let o: Outcome, mult: number;
    if (p > 21) { o = 'bust'; mult = 0; } else if (pb && db) { o = 'push'; mult = 1; } else if (pb) { o = 'blackjack'; mult = 2.5; } else if (db) { o = 'lose'; mult = 0; }
    else if (d > 21 || p > d) { o = 'win'; mult = 2; } else if (p === d) { o = 'push'; mult = 1; } else { o = 'lose'; mult = 0; }
    r.phase = 'done'; r.outcome = o; r.returned = r.bet * mult; return r;
  }
}
