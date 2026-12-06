import type Lenis from 'lenis';
import { STARTS, TRACKS } from './tracks';
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { lenis = l; };
export const getLenis = () => lenis;
export function scrollToTrack(i: number, tp = 0, immediate = false) {
  const vh = window.innerHeight / 100, y = (STARTS[i] + TRACKS[i].len * tp) * vh;
  if (lenis) lenis.scrollTo(y, { duration: immediate ? 0 : 1.6, immediate, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
}
