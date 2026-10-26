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
    id: "pixelpeek", number: "02", title: "PixelPeek", category: "Full-stack web",
    summary: "An image discovery experience built around search, curation, and the Unsplash API.",
    overview: "A MERN-oriented image platform that connects a React interface with a Node.js application layer and Unsplash-powered visual discovery.",
    stack: ["React", "Node.js", "MongoDB", "Express", "Unsplash API"],
    repository: "https://github.com/ashish10-aga/PixelPeek",
    architecture: ["React client", "Node / Express API", "MongoDB persistence", "Unsplash image search"],
    challenge: "Creating an intuitive visual search flow while keeping API states and image loading legible.",
    limitation: "Results and availability remain dependent on a third-party image API.",
    next: "Add saved collections, stronger caching, and image attribution affordances.", color: "#f2f0e8"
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
