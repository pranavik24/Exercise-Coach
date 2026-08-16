# ReForm

ReForm is a personal movement-awareness coach. It learns a fresh baseline from comfortable reps, tracks meaningful movement change during a set, and gives one useful focus for the next set.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Camera access is requested only in the browser. Pose landmarks are calculated locally; video is not recorded or uploaded.

## Environment variables

Set `GEMINI_API_KEY` in `.env.local` for local post-set coaching. The deployed project needs the same variable configured in Vercel; do not commit `.env.local`.

`GEMINI_MODEL` defaults to `gemini-3.6-flash` and can be overridden for a model available to your API key. Gemini speech variables are optional and fall back to browser speech when unavailable.

## Verify

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run build
```

## Deploy preparation

This is a Next.js app and can be imported into Vercel with the default Next.js build settings. Before the first deployment, add `GEMINI_API_KEY` to the Vercel project environment variables for the environments you intend to use.
