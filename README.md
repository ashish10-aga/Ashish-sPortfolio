# Ashish Agarwal: portfolio + THE HOUSE

My portfolio, drawn like a notebook, plus a walkable 3D casino I built from scratch.

- **Portfolio (AGENTSH):** the ASH → AGENTSH intro, a desk of things you can pick up and throw, projects floating down a hand-drawn river to an island, four 3D notebooks with paper-like pages for my toolbox, and live labs that run in the browser (a Huffman encoder, a SQL sandbox, a career-prediction model and the casino engines). Selecting text draws a pen underline.
- **THE HOUSE:** a first-person 3D casino with a moving crowd, 22 slot machines, roulette and blackjack. Every game runs on a pure TypeScript engine, and every outcome comes from secure randomness.

## Stack
Next.js 15 · React 19 · TypeScript · React Three Fiber / Three.js · GSAP · Motion · roughjs · Lenis · Zustand · Playwright

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
```

## Checks
```bash
npm run typecheck && npm run lint && npm run build
npx playwright test
```

## Deploy
Import the repo on [Vercel](https://vercel.com/new). It is detected as Next.js; no environment variables are needed.

## Layout
```
app/              routes and styles (wow.css is the notebook portfolio)
components/wow/   the portfolio: hero desk, river, notebooks, ink helpers
components/house/ THE HOUSE (3D casino) and the project pages, search and labs
lib/              game engines, audio, state, math
content/          all copy and project data (edit here, not in components)
public/           3D character model, SQL engine (WASM), fonts
tests/            Playwright end-to-end tests
```

## Other projects
[Career Prediction](https://github.com/ashish10-aga/tailored-career-prediction) ·
[PixelPeek](https://github.com/ashish10-aga/PixelPeek) ·
[PDF AI Scoper](https://github.com/ashish10-aga/pdf-ai-scoper) ·
[Vibe Commerce](https://github.com/ashish10-aga/Vibe-commerce)

© Ashish Agarwal. All rights reserved.
