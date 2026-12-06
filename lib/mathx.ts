export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** smooth in over [a0,a1], smooth out over [b0,b1] */
export const io = (x: number, a0: number, a1: number, b0: number, b1: number) => sm(a0, a1, x) * (1 - sm(b0, b1, x));
export const easeOut3 = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
