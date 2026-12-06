import { create } from 'zustand';
export type Tier = 'high' | 'mid' | 'low' | 'none';
interface S {
  tier: Tier; mode: 'tour' | 'explore'; view: 'choose' | 'simple' | 'portfolio' | 'play'; seat: number; reduced: boolean; sound: boolean; entered: boolean; quick: boolean;
  chips: number; awarded: Record<string, boolean>; toast: string | null; hoverLabel: string | null;
  set: (p: Partial<S>) => void;
  adjust: (delta: number) => void;
  award: (key: string, n: number, label?: string) => void;
}
const KEY = 'house-v1';
export const useHouse = create<S>((set, get) => ({
  tier: 'high', mode: 'tour', view: 'choose', seat: -1, reduced: false, sound: false, entered: false, quick: false,
  chips: 0, awarded: {}, toast: null, hoverLabel: null,
  set: (p) => set(p),
  adjust: (delta) => { const chips = Math.max(0, get().chips + delta); try { localStorage.setItem(KEY, JSON.stringify({ chips, awarded: get().awarded })); } catch {} set({ chips }); },
  award: (key, n, label) => {
    if (get().awarded[key] || get().view !== 'play') return;
    const awarded = { ...get().awarded, [key]: true };
    const chips = get().chips + n;
    try { localStorage.setItem(KEY, JSON.stringify({ chips, awarded })); } catch {}
    set({ awarded, chips, toast: label ? `+${n} ${label}` : `+${n}` });
    setTimeout(() => get().toast && set({ toast: null }), 1600);
  },
}));
export function hydrateChips() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); useHouse.setState({ chips: typeof d.chips === 'number' ? d.chips : 1000, awarded: d.awarded || {} }); } else useHouse.setState({ chips: 1000 });
  } catch {}
}
