import { live, now } from './live';
import type { Card } from './games/blackjack';

/** Push the engine's current hands to the 3D table. New cards fly in from the shoe in dealing order. */
export function syncBj(player: Card[], dealer: Card[], reveal: boolean) {
  const B = live.bj, t = now(); let at = t;
  const order: ['p' | 'd', number][] = [];
  const firstDeal = B.n === 0 && B.dn === 0;
  if (firstDeal) { for (let i = 0; i < Math.max(player.length, 2); i++) { if (i < player.length) order.push(['p', i]); if (i < dealer.length && i < 2) order.push(['d', i]); } for (let i = 2; i < dealer.length; i++) order.push(['d', i]); }
  else { for (let i = B.n; i < player.length; i++) order.push(['p', i]); for (let i = B.dn; i < dealer.length; i++) order.push(['d', i]); }
  for (const [who, i] of order) { if (who === 'p') B.t[i] = at; else B.dt[i] = at; at += 0.5; }
  B.player = player.slice(); B.dealer = dealer.slice(); B.n = player.length; B.dn = dealer.length; B.reveal = reveal; B.last = at - 0.5;
}
export function resetBj() { const B = live.bj; B.n = 0; B.dn = 0; B.player = []; B.dealer = []; B.reveal = false; B.stood = false; B.fired = false; B.last = 0; }
