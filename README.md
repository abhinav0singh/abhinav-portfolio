# Abhinav Singh — Portfolio

Next.js portfolio for a backend and systems engineering profile.

## Stack

- Next.js App Router + TypeScript
- Tailwind-ready CSS token system using project-local CSS
- Direct Three.js for one lazy-loaded TitanServer network topology
- Uploaded landing-page screenshots in `public/projects/`
- Vercel deployment target

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build

```bash
npm run typecheck
npm run build
npm run start
```

## Three.js behavior

The topology is isolated in `components/TitanTopology.tsx` and loaded client-side through `components/HeroScene.tsx`. It responds subtly to pointer movement, pauses when the hero is offscreen, reduces pixel ratio on narrow viewports, and stops animation when `prefers-reduced-motion` is enabled. The surrounding CSS topology remains available as a visual fallback.

## Content

Project copy lives in `data/projects.ts` so the lineup can be updated without rewriting the page layout. The featured order is intentionally:

1. TitanServer — hero
2. TaxSaathi — shipped serverless product
3. RailCache — shipped predictive-navigation product
4. BankingTransactionSystem — backend deep dive
5. DBMS Prac and Java Visual Memory Trainer — learning builds
6. Monte Carlo VaR/CVaR and Bangalore house-price prediction — low-weight pinned work
