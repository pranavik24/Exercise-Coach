# Body Buffering Implementation Plan

## Goal

Build the browser-first Body Buffering MVP described in `DESIGN.md`: calibrate a personal movement baseline, detect sustained movement drift locally, deliver deterministic live cues, and generate a grounded post-set coaching report with Google Gemini.

## Architecture decisions

- Next.js App Router, React, and TypeScript in a single modular monolith.
- MediaPipe Pose Landmarker runs in the browser; raw video never leaves the device.
- Pure movement-analysis functions are separated from React and camera lifecycle code.
- The live loop uses a reducer/state machine and drops stale frames to protect latency.
- Rep segmentation distinguishes valid full-depth cycles from discarded partial cycles; partial cycles are counted separately for feedback and never enter the valid-rep baseline or Buffer Score.
- Gemini Native Audio TTS handles live cues and rep-count announcements when configured; browser SpeechSynthesis remains a graceful local fallback.
- `POST /api/coach` and `POST /api/speech` are the server AI boundaries and use Gemini provider adapters; speech audio is generated server-side so the API key never reaches the browser.
- Session data is ephemeral in the MVP; no auth, database, recording, or cloud history.
- The LLM receives verified structured metrics only and has a deterministic fallback.

## Implementation slices

1. **Foundation** — scaffold the app, shared types, scripts, and this plan.
2. **Movement engine** — implement pose quality, normalization, baseline statistics, exercise segmentation, temporal drift, Buffer Score, and cue logic with unit tests.
3. **Camera/session** — add MediaPipe integration, camera guidance, session state machine, calibration, live view, and audio transcript/cues.
4. **Gemini/report** — add validated server route, Gemini adapter, fallback coach, report aggregation, and report UI.
5. **Verification** — run typecheck, lint, unit tests, build, and E2E smoke coverage; document remaining work in `HANDOFF.md` if the implementation cannot be completed in this run.

## Acceptance criteria

- Squat, lunge, and lateral arm raise have usable segmentation and baseline-relative metrics.
- A single noisy frame or missing landmark cannot trigger a cue or lower the score.
- Sustained drift produces an explainable Buffer state and one rate-limited cue.
- A first meaningful post-calibration drift can produce an immediate cue, while shallow reps explicitly say they were not counted and explain how to complete the range.
- The user can see tracking failure guidance and recover without a false warning.
- The post-set report renders even when Gemini is not configured or fails.
- Gemini receives no video and only validated movement summaries.
- The UI is keyboard operable, readable, high contrast, and does not rely on color alone.

## Current status

- [x] Repository inspection completed.
- [x] Product and architecture decisions captured.
- [x] Application scaffold.
- [x] Movement engine and tests.
- [x] Camera/session experience.
- [x] Gemini coaching and report.
- [x] Final verification completed for unit/build/HTTP paths.

## Remaining manual validation

- Add `GEMINI_API_KEY` and verify a live Gemini response in a deployed HTTPS environment.
- Run a real camera session with a laptop webcam and tune exercise thresholds using clear squat, lunge, and push-up videos.
- Install the Playwright Chromium binary in the execution environment and run `npm run test:e2e`.
- Replace the MVP in-memory rate limiter with a shared platform limiter before multi-instance production deployment.
- Revisit the three high-severity transitive `npm audit` findings before a public release; the available automatic fix currently requires a breaking Next upgrade.

## Development reliability

- Next.js development output is isolated in `.next-dev`, while production builds continue to use `.next`.
- This prevents a concurrent `next build` or `next start` from invalidating the dev server's stylesheet and JavaScript asset manifest.

## Pose diagnostics

- Append `debug=1` to a session URL during local development to send sampled pose decisions to the Next.js terminal.
- Debug output includes non-unusable-frame landmark visibility, left/right/average knee angles, normalized depth, segmenter phases, and the reason a frame was accepted or held below a threshold.
- The debug route is disabled outside `NODE_ENV=development` and does not receive camera frames or images.
