/** Shared floor plan: used by walking collision, NPC pathing and the seat prompts. Hall runs along -Z. */
export type Obst = { t: 'c'; x: number; z: number; r: number } | { t: 'b'; x: number; z: number; hx: number; hz: number };
export const STATIONS = [
  { k: 0, label: 'the roulette table', cx: 0, cz: -18, approach: { x: 0, z: -11.2 } },
  { k: 1, label: 'the slot machine', cx: -2.3, cz: -36, approach: { x: -2.3, z: -30.6 } },
  { k: 2, label: 'the blackjack table', cx: -1.3, cz: -54, approach: { x: -1.3, z: -47.3 } },
  { k: 3, label: 'the cashier', cx: 0, cz: -70, approach: { x: 0, z: -64.6 } },
] as const;
export const SIDE_TABLES: { x: number; z: number; name: string; felt: string }[] = [
  { x: -8, z: -26, name: 'POKER', felt: '#0B3B2E' }, { x: 8, z: -26, name: 'BACCARAT', felt: '#4a0f26' },
  { x: -8, z: -44, name: 'BLACKJACK', felt: '#0d2f5a' }, { x: 8, z: -44, name: 'CRAPS', felt: '#0B3B2E' },
  { x: -8, z: -62, name: 'POKER', felt: '#3a1458' }, { x: 8, z: -62, name: 'BACCARAT', felt: '#0B3B2E' },
];
export const OBST: Obst[] = [
  { t: 'c', x: 0, z: -18, r: 5.2 }, { t: 'b', x: -2.3, z: -36, hx: 1.9, hz: 1.2 }, { t: 'c', x: -3.3, z: -33, r: 0.5 },
  { t: 'c', x: -1.3, z: -54, r: 4.3 }, { t: 'b', x: 0, z: -70, hx: 3.9, hz: 1.2 },
  { t: 'c', x: -3.4, z: -6, r: 0.6 }, { t: 'c', x: 3.4, z: -6, r: 0.6 },
  ...SIDE_TABLES.map((s) => ({ t: 'c' as const, x: s.x, z: s.z, r: 2.4 })),
];
export const BOUNDS = { x: 11.9, z0: 7.5, z1: -83 };
/** The 22 wall machines. Every one is playable. dir = which way it faces (+1 faces +x). */
export const MACHINES = Array.from({ length: 11 }, (_, i) => i).flatMap((i) => {
  const z = 2 - i * 8; return [{ i: i * 2, x: -13, z, dir: 1 }, { i: i * 2 + 1, x: 13, z: z - 1, dir: -1 }];
}).map((m) => ({ ...m, theme: m.i % 10, stand: { x: m.x + m.dir * 1.75, z: m.z } }));
export const WALL = 14; // half-width of the hall

/** Push (x,z) out of every obstacle and keep it inside the hall. */
export function resolve(x: number, z: number, pad = 0.4): [number, number] {
  for (const o of OBST) {
    if (o.t === 'c') { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), m = o.r + pad; if (d < m) { const k = d < 1e-4 ? 1 : m / d; x = o.x + (d < 1e-4 ? m : dx * k); z = o.z + (d < 1e-4 ? 0 : dz * k); } }
    else {
      const dx = x - o.x, dz = z - o.z, ox = o.hx + pad - Math.abs(dx), oz = o.hz + pad - Math.abs(dz);
      if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; }
    }
  }
  return [Math.max(-BOUNDS.x, Math.min(BOUNDS.x, x)), Math.max(BOUNDS.z1, Math.min(BOUNDS.z0, z))];
}

/** Waypoint graph for walkers: two outer lanes plus centre crossings between the tables. */
export const LANE_Z = [4, -8, -19, -30, -39, -48, -57, -66.5, -76];
export const CROSS = [1, 3, 5, 7, 8];
export const LANE_X = 11.8;
export type Node = { x: number; z: number; n: number[] };
export function buildGraph(): Node[] {
  const nodes: Node[] = [], L: number[] = [], R: number[] = [], C: Record<number, number> = {};
  const add = (x: number, z: number) => { nodes.push({ x, z, n: [] }); return nodes.length - 1; };
  const link = (a: number, b: number) => { nodes[a].n.push(b); nodes[b].n.push(a); };
  LANE_Z.forEach((z) => { L.push(add(-LANE_X, z)); R.push(add(LANE_X, z)); });
  for (let i = 0; i < LANE_Z.length - 1; i++) { link(L[i], L[i + 1]); link(R[i], R[i + 1]); }
  CROSS.forEach((i) => { C[i] = add(0, LANE_Z[i]); link(L[i], C[i]); link(C[i], R[i]); });
  return nodes;
}
