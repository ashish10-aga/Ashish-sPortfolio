/**
 * The river, in the order things happened, taken from the résumé (public/Ashish_Agarwal_Resume.pdf).
 * Builds point at dossiers; education, leadership and jobs carry their own copy and slot in by `sort`.
 */
export type Stop = {
  sort: string;            // 'YYYY-MM' for ordering
  when: string;            // what the raft says, e.g. 'Jul 2025'
  kind: 'build' | 'work' | 'study' | 'lead';
  id: string;              // a dossier id for builds; any unique id otherwise
  // work, study and lead stops carry their own copy:
  title?: string;
  org?: string;
  summary?: string;
  points?: string[];
  link?: { label: string; href: string };
};

/** Dates follow the résumé; coursework without a date sits in the year it began. */
export const BUILDS: Stop[] = [
  { sort: '2022-09~', when: 'coursework', kind: 'build', id: 'airline-management' },
  { sort: '2024-03', when: 'Mar 2024', kind: 'build', id: 'huffman-compression' },
  { sort: '2024-10', when: 'Oct 2024', kind: 'build', id: 'pixelpeek' },
  { sort: '2025-01', when: 'Jan – May 2025', kind: 'build', id: 'career-path-prediction' },
  { sort: '2025-11', when: 'Nov 2025', kind: 'build', id: 'vibe-commerce' },
  { sort: '2026-07', when: 'Jul – Aug 2026', kind: 'build', id: 'pdf-ai-scoper' },
  { sort: '2026-10', when: 'Oct – Dec 2026', kind: 'build', id: 'the-house' },
  { sort: '2026-10', when: 'Oct – Dec 2026', kind: 'build', id: 'portfolio' },
];

export const EXPERIENCE: Stop[] = [
  {
    sort: '2022-09', when: 'Sep 2022 – Jun 2026', kind: 'study', id: 'juit',
    title: 'B.Tech, Computer Science and Engineering', org: 'Jaypee University of Information Technology, Waknaghat',
    summary: 'Coursework in data structures and algorithms, object-oriented programming, operating systems, DBMS, computer networks, cloud computing and compiler design.',
  },
  {
    sort: '2022-09', when: 'Sep 2022 – May 2025', kind: 'lead', id: 'events-committee',
    title: 'Events committee coordinator', org: 'Procurement & Events Management Committee, JUIT',
    summary: 'Led a 150+ member team handling logistics, vendors and budgets for 10+ university events with 3,000+ attendees.',
    points: ['Finance Committee member (Sep 2022 – Apr 2023)', 'TIED Cell member: Startup Mania 2023 pitching event'],
  },
  {
    sort: '2025-11', when: 'Nov – Dec 2025', kind: 'work', id: 'python-internship',
    title: 'Python Development Intern', org: 'CodexIntern (virtual)',
    summary: 'Seven projects across data, machine learning and AI integration.',
    points: ['A Pandas and NumPy analysis dashboard over 5,000+ records', 'A linear-regression house-price model (~18% more accurate)', 'A matrix utility and a Gemini assistant with live search'],
    link: { label: 'See the projects', href: 'https://github.com/ashish10-aga/Python-dev' },
  },
];

const rank = { study: 0, lead: 1, build: 2, work: 3 } as const;
/** Everything on the river, oldest first. */
export const JOURNEY: Stop[] = [...BUILDS, ...EXPERIENCE].sort((a, b) => a.sort.localeCompare(b.sort) || rank[a.kind] - rank[b.kind]);

/** The signpost a stop sits under: its year. */
export const stretch = (s: Stop) => s.sort.slice(0, 4);

/** The résumé PDF in /public. */
export const RESUME: string | null = '/Ashish_Agarwal_Resume.pdf';
