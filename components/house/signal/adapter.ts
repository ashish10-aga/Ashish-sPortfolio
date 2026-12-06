import * as mod from '@/content/profile';
import type { Dossier } from './data';

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
/** Finds the array of project records wherever content/profile.ts keeps it. */
function findProjects(o: unknown, depth = 0): Rec[] | null {
  if (!o || typeof o !== 'object' || depth > 3) return null;
  if (Array.isArray(o)) return o.length && o.every((x) => isRec(x) && ('title' in x || 'name' in x) && ('id' in x || 'slug' in x)) ? (o as Rec[]) : null;
  for (const v of Object.values(o as Rec)) { const r = findProjects(v, depth + 1); if (r) return r; }
  return null;
}
const projects = findProjects(mod) ?? [];
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const list = (v: unknown): string[] | undefined => {
  if (typeof v === 'string' && v.trim()) return [v.trim()];
  if (Array.isArray(v)) { const a = v.map((x) => (typeof x === 'string' ? x : isRec(x) ? Object.values(x).filter((y) => typeof y === 'string').join(': ') : '')).map((x) => x.trim()).filter(Boolean); return a.length ? a : undefined; }
  return undefined;
};
const first = (p: Rec, keys: string[]) => { for (const k of keys) if (p[k] !== undefined && p[k] !== null && p[k] !== '') return p[k]; return undefined; };

/** Reads everything profile.ts already says about a project. Nothing is invented: absent fields stay absent. */
export function fromProfile(id: string): Partial<Dossier> {
  const p = projects.find((x) => x.id === id || x.slug === id); if (!p) return {};
  const links: { label: string; href: string }[] = [];
  for (const [k, label] of [['repo', 'Repository'], ['repository', 'Repository'], ['github', 'GitHub'], ['liveUrl', 'Live'], ['live', 'Live'], ['demo', 'Demo'], ['url', 'Link'], ['href', 'Link']] as const) {
    const v = p[k]; if (typeof v === 'string' && /^https?:\/\//.test(v) && !links.some((l) => l.href === v)) links.push({ label, href: v });
  }
  return {
    role: str(first(p, ['role', 'myRole', 'contribution'])), problem: str(first(p, ['problem', 'challenge', 'motivation'])),
    built: list(first(p, ['built', 'highlights', 'features', 'achievements', 'whatIBuilt'])),
    archNotes: list(first(p, ['architecture', 'design', 'approach'])), limits: list(first(p, ['limitations', 'limitation', 'tradeoffs', 'constraints'])),
    resultsText: list(first(p, ['results', 'outcome', 'outcomes', 'impact', 'metrics'])), learned: str(first(p, ['learned', 'lessons', 'reflection'])),
    next: list(first(p, ['nextSteps', 'next', 'futureWork', 'roadmap'])), ...(links.length ? { links } : {}),
  };
}
export const profileProjectCount = projects.length;
