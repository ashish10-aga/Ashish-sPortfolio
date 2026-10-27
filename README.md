# CODE / COSMOS

A cinematic, accessible personal portfolio for software engineering and AI/ML work. It combines one persistent React Three Fiber world with a conventional, semantic editorial portfolio—so the site remains useful when motion or WebGL is unavailable.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Validate

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

## Architecture

- `app/`: Next.js App Router pages and global styling
- `components/3d/`: one persistent WebGL world with scroll-driven camera waypoints, project objects, the research lab, and workstation
- `components/`: interactive portfolio layer
- `content/profile.ts`: shared, typed source for portfolio copy, projects, and case studies
- `tests/`: Playwright coverage for project focus, routes, desktop/mobile navigation, overflow, and reduced motion

## Experience architecture

The camera travels through six deterministic states as the natural document scrolls: entry, portal approach, universe overview, engineering lab, workstation, and contact finale. Selecting a project from either the editorial index or an interactive 3D object enters project focus; **Return to overview** releases focus and resumes the scroll journey. GSAP ScrollTrigger only observes scroll progress—it does not hijack scrolling.

The canvas is dynamically imported, limits device pixel ratio, reuses procedural geometry/materials, and is surrounded by an error boundary. If it cannot initialize, the semantic portfolio, project controls, links, and case studies remain usable.

## Content notes

Project descriptions only make claims supported by the supplied specification and linked public repositories. The Huffman and airline case studies deliberately flag unconfirmed implementation details instead of fabricating evidence. Update `content/profile.ts` when source documentation becomes available. Résumé and LinkedIn details remain intentionally unpopulated until supplied by the owner.

## Deployment

The app uses no environment variables. Build with `npm run build` and deploy to any standard Next.js-compatible provider.
