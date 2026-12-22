# Abhinav Singh — Portfolio

Next.js portfolio for a backend and systems engineering profile.

## Stack

- Next.js App Router + TypeScript
- Tailwind-ready CSS token system using project-local CSS
- Three.js scenes, loaded only when they are about to appear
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

## Structure

- `data/projects.ts` holds every project. Add an entry and it gets a card on the home page and its own page at `/projects/<slug>`.
- `lib/tax.ts` is the tax maths behind both TaxSaathi visuals. It mirrors `calculator.js` in the taxsaathi repository, so update both together.
- `lib/pipelineScene.ts`, `lib/taxScene.ts` and `lib/railScene.ts` are the WebGL scenes. With `prefers-reduced-motion`, or without WebGL, the page shows a static version instead.
- `next.config.ts` sets the security headers. A new third-party script, font or image host has to be added to the Content-Security-Policy there.

`/#archive` is linked from the READMEs of the other repositories, so keep that id. The TaxSaathi and RailCache READMEs also load `taxsaathi.png` and `railcache.png` from `public/projects/`, so keep those file names.
