/** Cryptographically secure randomness. Never Math.random for anything that decides money. */
export function rand(): number {
  const a = new Uint32Array(2); crypto.getRandomValues(a);
  return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; // 53-bit float in [0,1)
}
export const randInt = (n: number) => Math.floor(rand() * n);
export function shuffle<T>(arr: T[]): T[] { for (let i = arr.length - 1; i > 0; i--) { const j = randInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
