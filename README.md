# Ashish Agarwal: portfolio + THE HOUSE

My portfolio, plus a walkable 3D casino I built from scratch.

- **Portfolio (AGENTSH):** a short identity intro, a real-time 3D hero, a GSAP scroll story, and live labs that run in the browser (a Huffman encoder, a SQL sandbox, a career-prediction model and the casino engines).
- **THE HOUSE:** a first-person 3D casino with a moving crowd, 22 slot machines, roulette and blackjack. Every game runs on a pure TypeScript engine, and every outcome comes from secure randomness.

## Stack
Next.js 15 · React 19 · TypeScript · React Three Fiber / Three.js · GSAP · Motion · Zustand · Playwright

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

## Layout
```
app/          routes, global styles
components/   house/ (3D casino), house/signal/ (portfolio UI, labs)
lib/          game engines, audio, state, math
content/      all copy and project data (edit here, not in components)
public/       3D character model, SQL engine (WASM), fonts
tests/        Playwright end-to-end tests
```

## Other projects
[Career Prediction](https://github.com/ashish10-aga/tailored-career-prediction) ·
[PixelPeek](https://github.com/ashish10-aga/PixelPeek) ·
[PDF AI Scoper](https://github.com/ashish10-aga/pdf-ai-scoper) ·
[Vibe Commerce](https://github.com/ashish10-aga/Vibe-commerce)

© Ashish Agarwal. All rights reserved.
