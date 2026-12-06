/** Scroll map. Lengths are in vh of scroll distance. Even indexes are stations, odd are camera travel. */
export const TRACKS = [
  { id: 'lobby', len: 120 },
  { id: 'travelA', len: 60 },
  { id: 'floor', len: 140 },
  { id: 'travelB', len: 60 },
  { id: 'back', len: 140 },
  { id: 'travelC', len: 60 },
  { id: 'vip', len: 140 },
  { id: 'travelD', len: 60 },
  { id: 'cashier', len: 120 },
] as const;
export const STARTS: number[] = [];
let acc = 0;
for (const t of TRACKS) { STARTS.push(acc); acc += t.len; }
export const TOTAL = acc; // 900
export const TRACK = { lobby: 0, floor: 2, back: 4, vip: 6, cashier: 8 } as const;
