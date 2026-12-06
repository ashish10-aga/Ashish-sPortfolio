import { STAGE } from '@/content/stage';
import { fromProfile } from './adapter';

/** A dossier is one "file" in the portfolio. Sections render only when present, so nothing is ever invented. */
export interface Dossier {
  id: string; code: string; title: string; tag: string; summary: string; stack: string[];
  role?: string; problem?: string; built?: string[];
  architecture?: { nodes: string[]; note?: string };
  decisions?: { t: string; d: string }[]; results?: { k: string; v: string }[];
  archNotes?: string[]; limits?: string[]; resultsText?: string[];
  learned?: string; next?: string[]; links?: { label: string; href: string }[]; flagship?: boolean;
}

/** SYNC with content/profile.ts: for each project id, merge in role, problem, built, architecture, results, links, learned.
 *  Leave a field out when profile.ts has nothing for it. The UI hides empty sections. */
export const EXTRA: Record<string, Partial<Dossier>> = {
  'career-path-prediction': {}, pixelpeek: {}, 'huffman-compression': {}, 'airline-management': {},
};

export const FLAGSHIP: Dossier = {
  id: 'the-house', code: 'D-00', flagship: true, title: 'Inside The House', tag: 'Real-time 3D · game engines · design system',
  summary: 'This site. A walkable 3D casino whose machines are real game engines, with a separate futuristic portfolio on top. Built to show the whole stack in action instead of listing it.',
  stack: ['TypeScript', 'React', 'Next.js', 'React Three Fiber', 'Three.js', 'GSAP', 'Motion', 'WebGL (GLSL)', 'Web Audio'],
  role: 'Design, engineering and content, end to end.',
  problem: 'A portfolio that only lists skills proves nothing. I wanted visitors to see real engineering running in front of them.',
  built: [
    'First-person walking with collision, click-to-walk and natural mouse look.',
    'A crowd of skinned, motion-captured characters with a custom region shader, waypoint pathfinding and a pit boss who greets you.',
    '22 playable slot machines, roulette and blackjack, each decided by a pure TypeScript engine.',
    'Secure randomness for every outcome (crypto.getRandomValues, never Math.random).',
    'A liquid-glass design system: CSS glass everywhere, SVG refraction on Chromium.',
    'Procedural audio synthesized in code, with no audio files.',
    'Adaptive resolution and a deliberately small post-processing chain to hold frame rate.',
  ],
  architecture: { nodes: ['Typed content', 'Game engines (TS)', '3D scene (R3F)', 'Interface (glass)', 'Python API (next)'], note: 'Engines import nothing from the UI or the renderer, so they can move behind a Python service without touching the scene.' },
  decisions: [
    { t: 'Engines are pure functions', d: 'No rendering or UI imports in game logic. The same functions can be called from a server later.' },
    { t: 'Measure, do not guess', d: 'Slot payouts are checked two ways: exact enumeration of all 512 outcomes and Monte Carlo simulation.' },
    { t: 'Cut what lagged', d: 'After the first build struggled on a MacBook Air, a live mirror floor, ambient occlusion and soft shadows were replaced with cheaper techniques plus adaptive resolution.' },
  ],
  results: [
    { k: 'Slot return to player', v: '94.8% to 95.2% per machine (exact)' },
    { k: 'Verification', v: '400,000 simulated spins per machine' },
    { k: 'Playable machines', v: '22, across 10 paytables' },
    { k: 'Roulette', v: '37 pockets, ball lands on the engine result' },
  ],
  learned: 'Stylized code-built assets hit a ceiling. The next step up is licensed models, and the pipeline is ready for them.',
  next: ['Python services behind the same engine interface', 'A machine-learned blackjack coach and a poker bot', 'Razorpay in test mode, with no real money', 'Deploy on Cloudflare'],
  links: [{ label: 'GitHub', href: STAGE.github }],
};

const stripUndef = <T extends object>(o: T): Partial<T> => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
export const DOSSIERS: Dossier[] = [
  FLAGSHIP,
  ...STAGE.projects.map((p, i) => ({ id: p.id, code: `D-0${i + 1}`, title: p.title, tag: p.tag, summary: p.line, stack: p.stack, links: [{ label: 'Case study', href: `/projects/${p.id}` }], ...stripUndef(fromProfile(p.id)), ...EXTRA[p.id] }) as Dossier),
];

/** What is happening right now. Only true statements. */
export const STATUS = [
  { k: 'BUILDING', v: 'THE HOUSE: real-time 3D portfolio and game engines' },
  { k: 'NEXT', v: 'Python + ML services behind the same engine interface' },
];
export const TICKER = ['TypeScript', 'React', 'Next.js', 'Three.js', 'GSAP', 'WebGL', 'Python', 'C++', 'SQL', 'Machine learning', 'Algorithms', 'Relational design'];

export const NOTES = [
  { id: 'n1', t: 'How I checked a slot machine really pays 95%', d: 'Every machine has 512 possible outcomes. I enumerated all of them to get the exact return, then ran 400,000 simulated spins per machine and confirmed the simulation sat inside normal sampling error. The paytable shown in the game reads those same numbers.' },
  { id: 'n2', t: 'Why the game logic knows nothing about the screen', d: 'Slots, roulette and blackjack are plain TypeScript with no rendering imports. The 3D scene only displays a result the engine already decided. That is what lets the same functions sit behind a Python API later.' },
  { id: 'n3', t: 'Liquid glass without lying to Safari', d: 'The glass is backdrop-filter plus layered highlights, which works everywhere. On Chromium an SVG displacement map adds real refraction at the edges. Browsers that cannot do that keep the clean version.' },
];
export const PERSONAS = [{ id: 'recruiter', label: 'Recruiter' }, { id: 'engineer', label: 'Engineer' }, { id: 'founder', label: 'Founder' }, { id: 'any', label: 'Just browsing' }] as const;
export type Persona = (typeof PERSONAS)[number]['id'];
