import { STAGE } from '@/content/stage';
import { fromProfile } from './adapter';
import { LIVE } from '@/content/live';

/** A dossier is one "file" in the portfolio. Sections render only when present, so nothing is ever invented. */
export interface Dossier {
  id: string; code: string; title: string; tag: string; summary: string; stack: string[];
  role?: string; problem?: string; built?: string[];
  architecture?: { nodes: string[]; note?: string };
  decisions?: { t: string; d: string }[]; results?: { k: string; v: string }[];
  archNotes?: string[]; limits?: string[]; resultsText?: string[]; howItWorks?: string[];
  demo?: 'casino' | 'huffman' | 'career' | 'airline'; liveUrl?: string | null; repo?: string;
  learned?: string; next?: string[]; links?: { label: string; href: string }[]; flagship?: boolean;
}

/** SYNC with content/profile.ts: for each project id, merge in role, problem, built, architecture, results, links, learned.
 *  Leave a field out when profile.ts has nothing for it. The UI hides empty sections. */
export const EXTRA: Record<string, Partial<Dossier>> = {
  portfolio: {
    stack: ['Next.js', 'React Three Fiber', 'GSAP ScrollTrigger', 'Motion', 'Lenis', 'Canvas 2D'], repo: 'https://github.com/ashish10-aga/Ashish-sPortfolio',
    built: ['A hero of physical objects you can drag and throw: a record, polaroids, a keychain and a scratch card that hides my email.', 'A 3D studio the camera flies into as you scroll, where each object on the desk opens a project.', 'A project index whose previews follow the cursor with a refraction distortion, and skill cubes you can grab and spin.', 'Every effect respects reduced motion, works with a keyboard and keeps a plain path for recruiters.'],
  },
  'career-path-prediction': {
    demo: 'career', repo: 'https://github.com/ashish10-aga/tailored-career-prediction', stack: ['Python', 'scikit-learn', 'pandas', 'KMeans', 'Random Forest', 'SVM', 'KNN'],
    built: ['Standardized the five Big Five trait scores and clustered respondents with KMeans (k=4).', 'Mapped each cluster to a career family: analyst and project roles, software and technical roles, creative and research roles, and people-focused roles.', 'Trained Random Forest, SVM and KNN classifiers on the cluster labels.', 'Saved the model with joblib and wrote a prediction snippet for new individuals.', 'Shipped it as a FastAPI web app with a ranked list of career families and a trait radar.'],
    limits: ['The respondent dataset is private, so it is not in the repository and the live lab uses illustrative centroids.', 'Cluster labels are a modelling choice, not ground truth about anyone’s career.'],
  },
  pixelpeek: {
    stack: ['React', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Gemini API', 'Unsplash API', 'Vercel Functions'], repo: 'https://github.com/ashish10-aga/PixelPeek',
    built: ['A guessing game: a blurred photo sharpens as AI hints get more specific.', 'Gemini and Unsplash calls run in Vercel serverless functions, so no API key reaches the browser.', 'Prompts are built on the server, so the endpoint cannot be used as an open AI proxy.', 'A one-use preload queue means photos never repeat, with photographer credit per Unsplash guidelines.'],
  },
  'huffman-compression': {
    demo: 'huffman', stack: ['C++', 'Algorithms', 'Data structures'],
    problem: 'Store text in fewer bits without losing anything, by giving frequent symbols shorter codes.',
    howItWorks: ['Count how often each symbol appears.', 'Put every symbol in a min-heap, then repeatedly merge the two lightest nodes into one until a single tree remains.', 'Walk the tree: left is 0, right is 1. The path to a leaf is that symbol’s prefix-free code.', 'Encode the text with those codes, then decode it again to prove the round trip is lossless.'],
  },
  'airline-management': {
    demo: 'airline', stack: ['SQL', 'MySQL', 'DBMS', 'Relational design'],
    howItWorks: ['Airports, aircraft, flights, passengers and bookings are separate tables linked by foreign keys.', 'Operational questions become joins: load factor per flight, revenue per route, who is on a given flight.', 'The lab loads a sample schema into SQLite in your browser so you can run your own queries.'],
  },
  'vibe-commerce': {
    repo: 'https://github.com/ashish10-aga/Vibe-commerce', stack: ['React', 'Material UI', 'Node.js', 'Express', 'SQLite', 'REST APIs'],
    built: ['A product catalog with a detail modal and a cart that updates in real time.', 'A responsive React front end using Material UI and React Router.', 'A Node and Express API with SQLite storage. Every visitor gets a private cart.', 'Checkout prices the order on the server from its own catalogue, so a tampered client total is ignored.', 'Nine API tests run against a real in-memory database.'],
  },
  'pdf-ai-scoper': {
    repo: 'https://github.com/ashish10-aga/pdf-ai-scoper', stack: ['React', 'TypeScript', 'Vite', 'Groq (LLM)', 'Web Speech', 'Vercel Functions'],
    built: ['A PDF viewer with canvas rendering, zoom and drag-and-drop upload.', 'A voice narrator that reads the document in 12+ languages at 0.75x to 2x speed.', 'An AI document chat powered by Groq (Llama 3.3 70B and 3.1 8B), called through a serverless proxy that keeps the key off the client.', 'Client-side caching and code splitting with React.lazy to keep the first load small.'],
  },
};

export const FLAGSHIP: Dossier = {
  id: 'the-house', code: 'D-00', flagship: true, demo: 'casino', repo: 'https://github.com/ashish10-aga/Ashish-sPortfolio', title: 'Inside The House', tag: 'Real-time 3D · game engines · design system',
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
const MORE = [
  { id: 'vibe-commerce', title: 'Vibe Commerce', tag: 'Full-stack e-commerce', line: 'A full-stack shopping app: React front end, Express API and SQLite storage.' },
  { id: 'pdf-ai-scoper', title: 'PDF AI Scoper', tag: 'LLM · document tools', line: 'Read a PDF, have it narrated in your language, and ask it questions.' },
  { id: 'portfolio', title: 'This portfolio', tag: 'Interaction design · WebGL', line: 'The page you are on: a desk of objects you can throw around, a 3D studio you scroll into, and labs that run real code.' },
];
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
DOSSIERS.push(...MORE.map((m, i) => ({ id: m.id, code: `D-0${STAGE.projects.length + i + 1}`, title: m.title, tag: m.tag, summary: m.line, stack: [], links: [{ label: 'Repository', href: EXTRA[m.id].repo as string }], ...EXTRA[m.id] }) as Dossier));
for (const d of DOSSIERS) {
  if (LIVE[d.id]) d.liveUrl = LIVE[d.id];
  if (d.liveUrl) d.links = [{ label: 'Live site', href: d.liveUrl }, ...(d.links ?? []).filter((l) => l.href !== d.liveUrl)];
  if (d.repo && !d.links?.some((l) => l.href === d.repo)) d.links = [...(d.links ?? []), { label: 'Repository', href: d.repo }];
}

export const SKILLS = [
  { group: 'Languages', blurb: 'What I write.', items: ['Python', 'TypeScript', 'JavaScript', 'C++', 'SQL', 'Rust'] },
  { group: 'Web and product', blurb: 'Interfaces and the services behind them.', items: ['React', 'Next.js', 'Vite', 'Tailwind CSS', 'Material UI', 'Node.js', 'Express', 'REST APIs', 'Three.js', 'GSAP'] },
  { group: 'Data and intelligence', blurb: 'Models, data and LLM integration.', items: ['scikit-learn', 'pandas', 'KMeans', 'Random Forest', 'Groq (LLM)', 'Gemini API', 'SQLite', 'MySQL'] },
  { group: 'Foundations', blurb: 'The fundamentals under everything else.', items: ['Algorithms', 'Data structures', 'DBMS', 'Operating systems', 'Computer networks', 'OOP', 'System design', 'Git', 'Linux'] },
];
/** Skills that are proven by a specific file even when the stack list does not name them. */
export const PROOF: Record<string, string[]> = { Algorithms: ['huffman-compression'], 'Data structures': ['huffman-compression'], DBMS: ['airline-management'], SQL: ['airline-management', 'vibe-commerce'], 'Relational design': ['airline-management'], 'REST APIs': ['vibe-commerce'], JavaScript: ['vibe-commerce', 'pixelpeek'], TypeScript: ['pdf-ai-scoper', 'the-house'], Python: ['career-path-prediction'] };
export const proofFor = (skill: string) => Array.from(new Set([...DOSSIERS.filter((d) => d.stack.some((x) => x.toLowerCase() === skill.toLowerCase())).map((d) => d.id), ...(PROOF[skill] ?? [])]));

export const REPOS = [
  { name: 'Ashish-sPortfolio', desc: 'This site: portfolio plus a 3D casino playground.', url: 'https://github.com/ashish10-aga/Ashish-sPortfolio' },
  { name: 'PixelPeek', desc: 'React, Vite and Tailwind app using the Gemini API.', url: 'https://github.com/ashish10-aga/PixelPeek' },
  { name: 'tailored-career-prediction', desc: 'KMeans and classifier pipeline over Big Five traits.', url: 'https://github.com/ashish10-aga/tailored-career-prediction' },
  { name: 'Vibe-commerce', desc: 'Full-stack e-commerce: React, Express, SQLite.', url: 'https://github.com/ashish10-aga/Vibe-commerce' },
  { name: 'pdf-ai-scoper', desc: 'PDF reader with voice narration and AI chat.', url: 'https://github.com/ashish10-aga/pdf-ai-scoper' },
  { name: 'Python-dev', desc: 'Python practice and internship exercises.', url: 'https://github.com/ashish10-aga/Python-dev' },
  { name: 'eye', desc: 'Early experiment with an AI memory system.', url: 'https://github.com/ashish10-aga/eye' },
];
