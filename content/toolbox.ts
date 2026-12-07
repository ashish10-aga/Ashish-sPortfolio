/**
 * What each tool in the toolbox was actually used for. One entry per skill in SKILLS (data.ts):
 * `how` is the right-hand page of the book, `where` names the projects. Keep it factual;
 * skills without a shipped project say so plainly.
 */
export const TOOL_NOTES: Record<string, { how: string; where: string[] }> = {
  // Languages
  Python: { how: 'Trained the career model: scaled Big Five scores, clustered them with KMeans (k = 4), checked the clusters with a Random Forest, and served predictions from a FastAPI app.', where: ['Career Prediction'] },
  TypeScript: { how: 'Every casino game (slots, roulette, blackjack) is a pure, tested TypeScript engine, kept apart from the 3D code. This site and PDF AI Scoper are TypeScript end to end.', where: ['THE HOUSE', 'This portfolio', 'PDF AI Scoper'] },
  JavaScript: { how: 'The PixelPeek game loop and its serverless functions, and the Express API behind Vibe Commerce, with per-visitor carts and server-side pricing.', where: ['PixelPeek', 'Vibe Commerce'] },
  'C++': { how: 'Huffman compression from scratch: count symbols, build a min-heap, grow the tree, assign prefix-free codes, then decode for a lossless round trip.', where: ['Huffman Compression'] },
  SQL: { how: 'Designed the airline schema (flights, bookings, passengers) and the queries over it; the lab runs it in your browser on SQLite compiled to WebAssembly.', where: ['Airline Management', 'Vibe Commerce'] },
  Rust: { how: 'Currently learning it for systems work. No shipped project yet, so it lives in this book as a promise.', where: [] },
  // Web and product
  React: { how: 'Component UIs for PixelPeek, Vibe Commerce and this portfolio, with state kept small and close to where it is used.', where: ['PixelPeek', 'Vibe Commerce', 'This portfolio'] },
  'Next.js': { how: 'This site runs on the Next.js App Router, rendered ahead of time so it loads fast and works with JavaScript off.', where: ['This portfolio'] },
  Vite: { how: 'Dev server and build for PixelPeek and PDF AI Scoper; a small plugin serves the same /api functions locally that Vercel runs in production.', where: ['PixelPeek', 'PDF AI Scoper'] },
  'Tailwind CSS': { how: 'Utility styling for PixelPeek’s game screens and controls.', where: ['PixelPeek'] },
  'Material UI': { how: 'The Vibe Commerce storefront: product grid, cart, checkout dialog and toasts.', where: ['Vibe Commerce'] },
  'Node.js': { how: 'Runs the Vibe Commerce API and the serverless functions that keep Gemini, Unsplash and Groq keys out of the browser.', where: ['Vibe Commerce', 'PixelPeek', 'PDF AI Scoper'] },
  Express: { how: 'Vibe Commerce’s REST API: validated input, private carts per visitor, orders priced from the server’s own catalogue, nine tests on a real database.', where: ['Vibe Commerce'] },
  'REST APIs': { how: 'Designed small, strict endpoints: /api/cart and /api/checkout, /api/ai, /api/groq and the career model’s /predict.', where: ['Vibe Commerce', 'PixelPeek', 'Career Prediction'] },
  'Three.js': { how: 'THE HOUSE’s walkable casino, and these books: each page is bent in real time on a spring, so it curls as it turns.', where: ['THE HOUSE', 'This portfolio'] },
  GSAP: { how: 'Scroll-linked motion on this site: the AGENTSH intro, the river that draws itself, and the raft entrances.', where: ['This portfolio'] },
  // Data and intelligence
  'scikit-learn': { how: 'The career pipeline: StandardScaler and KMeans for the clusters, a Random Forest to measure how well they can be predicted.', where: ['Career Prediction'] },
  pandas: { how: 'Loaded and cleaned the Big Five dataset before training.', where: ['Career Prediction'] },
  KMeans: { how: 'Grouped personality profiles into four clusters, each mapped to a family of careers; the app ranks all four by distance.', where: ['Career Prediction'] },
  'Random Forest': { how: 'Trained on the cluster labels to check they are learnable from the five traits, reported as hold-out accuracy.', where: ['Career Prediction'] },
  'Groq (LLM)': { how: 'Document chat and summaries in PDF AI Scoper, called through a server proxy that caps request size and falls back across models.', where: ['PDF AI Scoper'] },
  'Gemini API': { how: 'PixelPeek’s hints and answer checking; prompts are built on the server so the endpoint cannot be used as an open AI proxy.', where: ['PixelPeek'] },
  SQLite: { how: 'Stores products, carts and orders for Vibe Commerce, and powers the in-browser SQL lab.', where: ['Vibe Commerce', 'Airline Management'] },
  MySQL: { how: 'The airline system’s original relational schema and queries.', where: ['Airline Management'] },
  // Foundations
  Algorithms: { how: 'Greedy coding with a priority queue in Huffman compression; distance ranking in the career model.', where: ['Huffman Compression', 'Career Prediction'] },
  'Data structures': { how: 'Min-heaps and binary trees for Huffman; maps and queues in the casino engines.', where: ['Huffman Compression', 'THE HOUSE'] },
  DBMS: { how: 'Normalised the airline schema and wrote the joins between flights, bookings and passengers.', where: ['Airline Management'] },
  'Operating systems': { how: 'Core coursework: processes, scheduling, memory and file systems.', where: [] },
  'Computer networks': { how: 'Core coursework, put to use in API design, CORS rules and caching headers.', where: [] },
  OOP: { how: 'Clear models and interfaces in the C++ and TypeScript projects.', where: ['Huffman Compression', 'THE HOUSE'] },
  'System design': { how: 'Rules separate from rendering in the casino; keys behind serverless proxies; a stateless API with private carts.', where: ['THE HOUSE', 'PixelPeek', 'Vibe Commerce'] },
  Git: { how: 'Every project: feature branches, small commits and readable history.', where: [] },
  Linux: { how: 'Daily development, servers and command-line tooling.', where: [] },
};
