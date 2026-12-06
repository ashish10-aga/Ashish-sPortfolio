/**
 * Single content source for the 3D experience.
 * Every field marked SYNC must be replaced with the exact string from content/profile.ts.
 * Do not invent or rewrite copy. If a value does not exist in profile.ts, set it to null and the UI hides it.
 */
export type Project = { id: string; title: string; tag: string; line: string; stack: string[]; suit: '♠' | '♦' | '♣' | '♥' };
export const STAGE = {
  name: 'Ashish Agarwal',
  role: 'Software Engineer',
  tagline: 'An engineering portfolio built with intention, technical curiosity, and a taste for difficult problems.', // SYNC hero copy
  github: 'https://github.com/ashish10-aga',
  email: 'ashish10aga@gmail.com' as string | null,      // SYNC profile.email  (Cashier hides the button when null)
  resume: null as string | null,     // SYNC profile.resume (null = no 'Cash out' button)
  projects: [
    { id: 'career-path-prediction', title: 'Career Path Prediction', tag: 'AI / ML research', suit: '♠',
      line: 'A career guidance concept that investigates how Big Five personality traits and video-derived features can inform classification and recommendation workflows.', // SYNC project overview
      stack: ['Python', 'Machine learning', 'Computer vision', 'Data preprocessing'] },                                                   // SYNC project stack
    { id: 'pixelpeek', title: 'PixelPeek', tag: 'Full-stack web', suit: '♦',
      line: 'A MERN-oriented image platform that connects a React interface with a Node.js application layer and Unsplash-powered visual discovery.',           // SYNC
      stack: ['React', 'Node.js', 'MongoDB', 'Express', 'Unsplash API'] },                                                                      // SYNC
    { id: 'huffman-compression', title: 'Huffman Compression Tool', tag: 'Algorithms / C++', suit: '♣',
      line: 'A C++ implementation concept centered on frequency counting, Huffman-tree construction, encoding, and decoding.',                                // SYNC
      stack: ['C++', 'Data structures', 'Algorithms'] },                                                                        // SYNC
    { id: 'airline-management', title: 'Airline Management System', tag: 'Database systems', suit: '♥',
      line: 'A database-centered project focused on modeling airline entities, their relationships, and operational SQL workflows.',                                   // SYNC
      stack: ['MySQL', 'SQL', 'Relational design'] },                                                                 // SYNC
  ] as Project[],
  /** Slot reels: exactly 8 entries each. SYNC with profile skills; pad by repeating real skills only. */
  skills: [
    { group: 'Systems', blurb: 'Full-stack interfaces and application layers designed to make useful ideas legible.',
      reel: ['React', 'Node.js', 'MongoDB', 'Express', 'Unsplash API', 'React', 'Node.js', 'MongoDB'] },
    { group: 'Intelligence', blurb: 'Grounded AI/ML exploration: preprocessing, model selection, classification, and evaluation.',
      reel: ['Python', 'Machine learning', 'Computer vision', 'Data preprocessing', 'Python', 'Machine learning', 'Computer vision', 'Data preprocessing'] },
    { group: 'Structure', blurb: 'Algorithms, relational data design, and careful problem-solving underneath the surface.',
      reel: ['C++', 'Data structures', 'Algorithms', 'MySQL', 'SQL', 'Relational design', 'C++', 'Algorithms'] },
  ],
  /** VIP table: exactly 3 short statements. SYNC with the existing About / VIP lounge copy. */
  lounge: {
    title: 'VIP Lounge',
    statements: [
      'QUIET CONFIDENCE. CURIOUS HANDS.',            // SYNC
      'I’m Ashish, a computer science engineer focused on creating useful software and learning deeply from every system I build.',               // SYNC
      'My work moves between web development, algorithms, databases, and responsible AI/ML exploration.',     // SYNC
    ],
  },
  jackpotLines: ['Systems', 'Intelligence', 'Structure'],
};
export const NAV = [
  { label: 'The Floor', track: 2 }, { label: 'Back Room', track: 4 },
  { label: 'VIP Lounge', track: 6 }, { label: 'Contact', track: 8 },
] as const;
