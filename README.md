# CODE / COSMOS

A cinematic, accessible personal portfolio for software engineering and AI/ML work. It combines a lightweight React Three Fiber entry scene with a conventional, semantic editorial portfolio—so the site remains useful when motion or WebGL is unavailable.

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
```

## Architecture

- `app/`: Next.js App Router pages and global styling
- `components/3d/`: the isolated WebGL scene
- `components/`: interactive portfolio layer
- `data/projects.ts`: shared, typed project source for the index and case studies

## Content notes

Project descriptions only make claims supported by the supplied specification and linked public repositories. The Huffman and airline case studies deliberately flag unconfirmed implementation details instead of fabricating evidence. Update `data/projects.ts` when source documentation becomes available.

## Deployment

The app uses no environment variables. Build with `npm run build` and deploy to any standard Next.js-compatible provider.
