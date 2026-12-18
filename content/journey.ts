/**
 * The river, in the order things happened. Dates are the month each repository's first commit
 * landed; coursework has no repository, so it carries no date. Add education and jobs to
 * EXPERIENCE (from the résumé only): they slot into the river by `sort`.
 */
export type Stop = {
  sort: string;            // 'YYYY-MM' for ordering; '0000' for undated coursework
  when: string;            // what the raft says, e.g. 'Jul 2025'
  kind: 'build' | 'work' | 'study';
  id: string;              // a dossier id for builds; any unique id otherwise
  // work and study stops carry their own copy:
  title?: string;
  org?: string;
  summary?: string;
  points?: string[];
  link?: { label: string; href: string };
};

export const BUILDS: Stop[] = [
  { sort: '0000-01', when: 'coursework', kind: 'build', id: 'huffman-compression' },
  { sort: '0000-02', when: 'coursework', kind: 'build', id: 'airline-management' },
  { sort: '2025-07', when: 'Jul 2025', kind: 'build', id: 'pixelpeek' },
  { sort: '2025-08', when: 'Aug 2025', kind: 'build', id: 'career-path-prediction' },
  { sort: '2025-11', when: 'Nov 2025', kind: 'build', id: 'vibe-commerce' },
  { sort: '2026-07', when: 'Jul 2026', kind: 'build', id: 'pdf-ai-scoper' },
  { sort: '2026-10', when: 'Oct 2026', kind: 'build', id: 'the-house' },
  { sort: '2026-10', when: 'Oct 2026', kind: 'build', id: 'portfolio' },
];

export const EXPERIENCE: Stop[] = [
  {
    sort: '2025-11', when: 'Nov 2025', kind: 'work', id: 'python-internship',
    title: 'Python internship', org: 'Project track: two levels, seven projects',
    summary: 'Seven projects across data, machine learning and AI integration, each with its own setup guide and security pass.',
    points: ['pandas + Matplotlib analysis, linear regression, a matrix tool', 'A voice assistant and a sentiment-analysis web app', 'Gemini integration and speech-to-image generation'],
    link: { label: 'See the projects', href: 'https://github.com/ashish10-aga/Python-dev' },
  },
];

/** Everything on the river, oldest first. */
export const JOURNEY: Stop[] = [...BUILDS, ...EXPERIENCE].sort((a, b) => a.sort.localeCompare(b.sort) || (a.kind === 'work' ? 1 : 0) - (b.kind === 'work' ? 1 : 0));

/** The marker a stop sits under: its year, or 'coursework'. */
export const stretch = (s: Stop) => (s.sort.startsWith('0000') ? 'coursework' : s.sort.slice(0, 4));

/** The résumé PDF in /public, once there is one. */
export const RESUME: string | null = null;
