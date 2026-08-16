# ReForm

ReForm is a personal movement-awareness coach. It learns a fresh baseline from comfortable reps, tracks meaningful movement change during a set, and gives one useful focus for the next set.

If you want to see the live website: [Exercise Coach](https://exercise-coach-nine.vercel.app/)

![Exercise Coach Image](public/assets/reform-session-camera.png)

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```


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
