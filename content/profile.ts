export type Project = {
  id: string;
  number: string;
  title: string;
  category: string;
  summary: string;
  overview: string;
  stack: string[];
  repository?: string;
  architecture: string[];
  challenge: string;
  limitation: string;
  next: string;
  color: string;
};

export type SkillGroup = {
  number: string;
  title: string;
  description: string;
};

/**
 * The single factual source for portfolio copy and project information.
 * Keep claims here grounded in supplied material and public repositories.
 */
export const profile = {
  name: "Ashish Agarwal",
  role: "Software Engineer",
  email: "agarwal10.ashish@gmail.com",
  github: "https://github.com/ashish10-aga",
  // TODO(ashish): add a verified resume path before exposing a "Cash out" link.
  resume: null as string | null,
  navigation: [
    { href: "#games", label: "THE FLOOR" },
    { href: "#backroom", label: "BACK ROOM" },
    { href: "#lounge", label: "VIP LOUNGE" },
    { href: "#cashier", label: "CONTACT" },
  ],
  hero: {
    kicker: "EST. 2026 · ASHISH AGARWAL · SOFTWARE ENGINEER",
    eyebrow: "WELCOME TO",
    title: "THE HOUSE",
    rule: "FOUR PROJECTS · A MIND FOR SYSTEMS",
    description:
      "An engineering portfolio built with intention, technical curiosity, and a taste for difficult problems.",
    cta: "ENTER THE FLOOR",
    scrollCue: "SCROLL TO DEAL",
  },
  floor: {
    kicker: "01 — THE GAMING FLOOR",
    title: "THE WORK IS ON THE TABLE.",
    instruction: "SELECT A HAND",
    viewHand: "VIEW HAND",
    selectedHand: "SELECTED HAND",
    stack: "THE STACK",
    openCaseStudy: "OPEN CASE STUDY",
    returnToTable: "RETURN TO TABLE",
  },
  backRoom: {
    kicker: "02 — THE BACK ROOM",
    title: "BUILT FOR THE LONG GAME.",
    ledgerTitle: "DEALER’S LEDGER",
    ledgerSubtitle: "ENGINEERING PRACTICE",
    footer: "INPUTS / IMPLEMENTATION / TESTING / LEARNING",
  },
  skillGroups: [
    {
      number: "01",
      title: "Systems",
      description:
        "Full-stack interfaces and application layers designed to make useful ideas legible.",
    },
    {
      number: "02",
      title: "Intelligence",
      description:
        "Grounded AI/ML exploration: preprocessing, model selection, classification, and evaluation.",
    },
    {
      number: "03",
      title: "Structure",
      description:
        "Algorithms, relational data design, and careful problem-solving underneath the surface.",
    },
  ] satisfies SkillGroup[],
  lounge: {
    kicker: "03 — VIP LOUNGE / ABOUT",
    title: "QUIET CONFIDENCE. CURIOUS HANDS.",
    paragraphs: [
      "I’m Ashish, a computer science engineer focused on creating useful software and learning deeply from every system I build.",
      "My work moves between web development, algorithms, databases, and responsible AI/ML exploration.",
    ],
    cta: "START A CONVERSATION",
  },
  cashier: {
    kicker: "04 — THE CASHIER / OPEN CHANNEL",
    title: "YOUR NEXT MOVE.",
    description: "Have a project worth building? Let’s talk.",
    githubLabel: "GITHUB",
    backToFloor: "BACK TO THE FLOOR",
  },
  footer: ["THE HOUSE / ASHISH AGARWAL", "DESIGNED FOR THE OPEN WEB"],
} as const;

export const projects: Project[] = [
  {
    id: "career-path-prediction", number: "01", title: "Career Path Prediction", category: "AI / ML research",
    summary: "A research-oriented exploration of personality-informed career recommendation.",
    overview: "A career guidance concept that investigates how Big Five personality traits and video-derived features can inform classification and recommendation workflows.",
    stack: ["Python", "Machine learning", "Computer vision", "Data preprocessing"],
    repository: "https://github.com/ashish10-aga/tailored-career-prediction",
    architecture: ["Annotated input data", "Feature preparation", "Model selection", "Classification and evaluation"],
    challenge: "Making subjective and video-derived signals useful without overstating what a model can infer.",
    limitation: "Dataset quality, annotation consistency, bias, and generalization need ongoing validation.",
    next: "Improve data documentation, evaluate fairness, and validate with diverse unseen samples.", color: "#ff5a1f"
  },
  {
    id: "pixelpeek", number: "02", title: "PixelPeek", category: "Frontend · AI",
    summary: "A blur-to-reveal image guessing game with AI hints from Google Gemini.",
    overview: "A React game where a photo starts fully blurred and sharpens as you guess. Google Gemini writes hints at five difficulty levels, Unsplash supplies the images, and three themes (Retro, Minimal, Sci-Fi) restyle the whole interface.",
    stack: ["React", "Vite", "Tailwind CSS", "Framer Motion", "Gemini API", "Unsplash API"],
    repository: "https://github.com/ashish10-aga/PixelPeek",
    architecture: ["React + Vite client", "Gemini hint service", "Unsplash image source", "IndexedDB and in-memory LRU cache"],
    challenge: "Keeping the game responsive while two third-party APIs load images and hints at unpredictable speeds.",
    limitation: "The browser calls Gemini directly, so the API key ships to every visitor and has to be restricted or rotated.",
    next: "Move the Gemini and Unsplash calls behind a serverless function so no key reaches the browser.", color: "#f2f0e8"
  },
  {
    id: "huffman-compression", number: "03", title: "Huffman Compression Tool", category: "Algorithms / C++",
    summary: "A compact study in lossless compression through prefix-code construction.",
    overview: "A C++ implementation concept centered on frequency counting, Huffman-tree construction, encoding, and decoding.",
    stack: ["C++", "Data structures", "Algorithms"],
    architecture: ["Frequency count", "Priority queue tree build", "Prefix-code generation", "Encoding / decoding"],
    challenge: "Maintaining a deterministic, reversible code map while handling edge cases such as a single symbol.",
    limitation: "Repository and benchmark details have not yet been confirmed for publication.",
    next: "Add fixture-based tests and a transparent compression-ratio report.", color: "#858585"
  },
  {
    id: "airline-management", number: "04", title: "Airline Management System", category: "Database systems",
    summary: "A relational-system exploration for airline operations and records.",
    overview: "A database-centered project focused on modeling airline entities, their relationships, and operational SQL workflows.",
    stack: ["MySQL", "SQL", "Relational design"],
    architecture: ["Entity model", "Relational schema", "SQL operations", "Application workflow"],
    challenge: "Designing relationships that preserve operational consistency across interconnected records.",
    limitation: "Detailed source and schema documentation require confirmation before making stronger claims.",
    next: "Publish the ER diagram, seed data, and a documented query catalogue.", color: "#ff5a1f"
  }
];

export const projectById = (id: string) => projects.find((project) => project.id === id);
