# ReForm — five-minute hackathon demo script

## The one-line frame

ReForm is a privacy-first movement-awareness coach that learns how you move when fresh, notices meaningful change during a set, and gives you one useful next step.

The demo should feel like a calm loop:

**Calibrate → Move → Notice → Finish → Reflect**

Do not frame this as diagnosing injury, enforcing perfect form, or replacing a trainer. Frame it as helping someone notice their own movement earlier.

## Run of show

| Time | What the audience sees | What you say |
|---|---|---|
| 0:00–0:25 | Title / opening | “Most fitness apps ask whether your form matches an ideal. ReForm asks a more useful question: how is your movement changing from your own starting point?” |
| 0:25–0:55 | Problem | “When people exercise alone, a set can change before they notice. Universal form standards can feel judgmental or noisy. We wanted feedback that fits into the movement instead of competing with it.” |
| 0:55–1:20 | Product thesis | “ReForm establishes a fresh personal baseline from three comfortable reps. It tracks complete reps, looks for sustained drift over time, and offers one clear adjustment. No perfect-body standard—your movement stays yours.” |
| 1:20–2:25 | Live app: setup + calibration + active set | “I’ll choose squat and start the camera. The first three reps are calibration: the app is learning my range today. Once the set is active, it counts valid reps locally and keeps the signal quiet until it sees a meaningful pattern.” |
| 2:25–2:55 | Live cue + score | “The useful moment is not one bad frame. It is a sustained change. Here the Buffer Score is beginning to move because my range is narrowing, so ReForm gives me one cue: maintain my starting range.” |
| 2:55–3:40 | Finish set + report | “When I’m done, I end the set myself. The report lets me inspect the score rep by rep—hovering a point shows the exact rep and score—and then Gemini turns the verified metrics into a short reflection.” |
| 3:40–4:15 | Technical proof | “Under the hood, MediaPipe Pose runs in the browser. A temporal movement engine segments reps and compares them with my baseline. Live cues are deterministic and rate-limited. Gemini only sees validated structured metrics after the set—not camera frames—and a fallback keeps the report useful if the model is unavailable.” |
| 4:15–4:45 | Community / accessibility | “This is designed for people exercising independently: body-neutral language, no leaderboard pressure, readable visual status, audio cues, keyboard support, and no recording or cloud history in the MVP.” |
| 4:45–5:00 | Close | “ReForm makes exercise feedback feel like a quiet conversation with your own movement: notice, adjust, keep going. If using it daily or weekly helps someone notice one change earlier and leave with one useful next step, that is wellness technology doing its job.” |

## What to do during the live app portion

1. Start with a pre-framed camera and enough light to see the full body.
2. Say “three comfortable calibration reps,” then let the app count them.
3. Use a controlled, repeatable movement so the rep counter and cue are reliable.
4. Do not over-explain the internals while the user is moving. Let the rep count, Buffer Score, and one cue carry the moment.
5. Press **Finish set** when you are done. There is no recovery check in the current flow.
6. On the report, hover a line-graph point and call out one rep-specific score. Then show the Gemini summary.

## Claims to keep precise

- Say “movement signal,” “baseline-relative change,” or “form adjustment,” not “medical measurement.”
- Say “helps people notice” rather than “prevents injury.”
- Say “raw video stays in the browser” and “Gemini receives verified metrics after the set.”
- If Gemini is not configured during recording, use the fallback report and say the product is designed to degrade gracefully.

## Likely judge questions

**“What is the novel part?”**

Most form tools compare people with a universal ideal. ReForm makes the personal baseline the primary reference and uses temporal patterns—not single-frame judgment—to decide when feedback is worth interrupting the set.

**“Why use Gemini?”**

The live loop needs predictability, so deterministic movement logic handles rep counts and cues. Gemini is used after the set, where a natural-language reflection adds value without being responsible for real-time timing.

**“What happens to my camera data?”**

In this MVP, pose estimation runs in the browser. The product does not record a workout or send raw camera frames to Gemini; the post-set AI boundary receives verified structured metrics.

**“What would you build next?”**

Personal history for comparing sessions, more exercise-specific baselines, and broader accessibility testing with people who use different camera setups, mobility patterns, and audio preferences.

## Five-minute recording checklist

- Put the live app at a known URL and test the camera permission first.
- Have a fallback report ready in case the Gemini network call is slow.
- Keep the browser zoom at 100% and the recording at 1080p if possible.
- Record a clean take with the deck, then a second take with only the live app in case you want to cut between them.
- Leave a one-second pause before the opening line and after the final line.
