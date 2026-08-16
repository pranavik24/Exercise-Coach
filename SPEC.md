# Body Buffering — DESIGN.md

## 1. Product Summary

**Body Buffering** is a real-time movement-awareness and exercise feedback system that helps users notice when the way they move begins to change over the course of a set.

Most fitness tools focus on quantity: reps, duration, calories, or distance. Traditional computer-vision fitness tools often compare a user against a fixed definition of “correct form.”

Body Buffering takes a different approach:

> **It compares users against their own fresh movement baseline and detects meaningful movement drift over time.**

The product combines real-time pose estimation, lightweight movement analysis, temporal pattern detection, immediate audio feedback, and an LLM-powered post-set coach.

The core experience is:

**Calibrate → Move → Detect → Coach → Reset → Compare**

---

## 2. Product Goals

Body Buffering should help users:

- Become more aware of how their movement changes during exercise.
- Notice sustained changes in movement without needing to stare at a screen.
- Receive simple, timely cues when one aspect of their movement begins to drift.
- Recognize when several movement signals are changing enough that a short reset may be useful.
- Understand what happened during a set through clear post-set feedback.
- Compare their movement against their own baseline rather than an idealized body or universal movement standard.
- Track personal movement patterns across sets and, eventually, across sessions.

Body Buffering should feel like a **personalized movement-awareness tool**, not a medical device and not a generic workout generator.

---

## 3. Product Principles

### 3.1 Personal baseline over universal “perfect form”

The system should primarily ask:

> “How is this user moving now compared with how they moved when fresh?”

rather than:

> “Does this user match one universal ideal pose?”

This makes the experience more personalized and avoids overclaiming that every body should move identically.

Exercise-specific safety or technique rules may still exist where appropriate, but the product’s central intelligence is **within-person change detection**.

### 3.2 Temporal patterns over single-frame judgments

A single noisy frame or unusual rep should not trigger strong feedback.

The system should prioritize:

- magnitude of change,
- persistence across multiple reps or seconds,
- direction of change,
- agreement across several movement signals.

The user should receive feedback only when there is enough evidence that a pattern is meaningful.

### 3.3 Real-time feedback must be fast and deterministic

The real-time loop should not depend on an LLM.

Live feedback needs to be:

- low latency,
- predictable,
- consistent,
- explainable,
- robust to API outages.

Computer vision, movement analysis, temporal detection, and immediate coaching cues should run without waiting for generative AI.

### 3.4 LLMs should interpret verified data, not invent it

The LLM is used **after a set**.

It receives structured metrics produced by the movement pipeline and turns them into concise, personalized coaching.

The LLM should never be responsible for deciding where body landmarks are, measuring joint angles, counting reps, or inventing movement observations.

### 3.5 Feedback should be supportive, not alarmist

Body Buffering should describe observed changes without diagnosing the user or making unsupported safety claims.

Prefer:

- “Your range of motion decreased relative to your baseline.”
- “Your reps became slower over the final part of the set.”
- “Several movement signals changed across consecutive reps.”

Avoid:

- “You are injured.”
- “Your muscles are exhausted.”
- “You are about to get hurt.”
- “This movement is medically unsafe.”

---

## 4. Core User Experience

### 4.1 Exercise selection

For the hackathon MVP, Body Buffering should support a small number of exercises extremely well rather than many exercises unreliably.

Recommended initial set:

1. **Squat** — primary demo exercise.
2. **Lunge** — useful for left/right symmetry and stability.
3. **Push-up** — demonstrates upper-body analysis.
4. **Plank** — optional stretch goal that demonstrates temporal drift during a static hold rather than repetition-based movement.

Each exercise may monitor different features.

### 4.2 Baseline calibration

At the beginning of a set, the user performs a small number of comfortable repetitions or holds the starting position.

These early movements establish the user’s **fresh baseline**.

The interface should communicate this clearly:

> “Complete a few comfortable reps so Body Buffering can learn your starting movement.”

The baseline is session-specific by default. Historical data may later be used to understand longer-term patterns.

### 4.3 Live set mode

During the set, the user sees:

- camera preview,
- pose/skeleton overlay,
- current Buffer state,
- a small number of high-value metrics,
- current rep count or hold duration.

The live UI should avoid overwhelming the user with biomechanics data.

The primary task is exercise, not reading a dashboard.

### 4.4 Feedback states

The product should distinguish between different types of movement change.

#### Fully Loaded

Movement remains close to the user’s fresh baseline.

No unnecessary audio feedback.

#### Working

Minor changes are emerging, but they are not yet strong or persistent enough to require intervention.

The UI may reflect the change without speaking.

#### Correctable Drift

One meaningful pattern is changing while the rest of the movement remains relatively stable.

Examples:

- range of motion is consistently shortening,
- torso angle is drifting,
- left/right symmetry is becoming less consistent.

The user receives one short audio cue.

Example:

> “Your depth is getting shorter. Try to maintain your starting range.”

#### Buffering

Several signals are drifting, or one important signal has degraded persistently.

The system recommends a short reset.

Example:

> “Your movement has changed across several reps. Take a short reset before continuing.”

### 4.5 Closed-loop correction

The system should observe whether the user responds to a cue.

If a user receives a correction and their movement returns closer to baseline, Body Buffering should recognize that improvement and avoid repeating the warning unnecessarily.

This creates the core feedback loop:

**detect → cue → observe → adapt**

### 4.6 Recovery check

After a suggested break, the user may perform another rep or resume the hold.

Body Buffering compares the new movement to the fresh baseline and the pre-break state.

Possible feedback:

> “You’re back near your starting movement.”

The recovery test is an important differentiator because the product does not stop at detection; it evaluates what happens after intervention.

---

## 5. Movement Analysis

### 5.1 Pose estimation

Use **MediaPipe Pose** as the primary real-time pose-estimation tool.

Reasons:

- designed for real-time body landmark tracking,
- works well for browser/mobile-style experiences,
- familiar and mature tooling,
- provides the landmarks needed for joint-angle and movement analysis,
- appropriate for a hackathon prototype where inference speed matters.

The pose layer should produce body landmarks continuously while keeping the rest of the application independent from raw model details.

### 5.2 Landmark quality and smoothing

Pose data will contain occasional noise.

The system should account for this before making user-facing decisions.

Important design expectations:

- ignore frames where required landmarks are unreliable,
- smooth trajectories enough to prevent jitter,
- avoid allowing a single bad frame to trigger feedback,
- communicate when the camera view is insufficient.

The system should prefer saying:

> “I can’t clearly see your full movement.”

rather than generating questionable feedback.

### 5.3 Exercise-specific movement features

The Movement Analyzer converts pose landmarks into interpretable features.

Possible features include:

#### Squat
- range/depth,
- rep duration,
- torso inclination,
- left/right symmetry,
- hip and knee trajectory,
- stability.

#### Lunge
- depth,
- left/right differences,
- torso movement,
- knee/hip alignment trends,
- stability.

#### Push-up
- range of motion,
- torso/hip alignment,
- rep tempo,
- shoulder/elbow symmetry,
- stability.

#### Plank
- torso alignment drift,
- hip-position drift,
- shoulder positioning,
- stability over time.

Only metrics that can be measured reliably should be exposed to the user.

### 5.4 Rep or movement segmentation

The system needs to recognize meaningful movement units:

- individual repetitions for dynamic exercises,
- time windows for static holds.

A completed unit becomes the basic object used by the temporal model.

---

## 6. Temporal Pattern Model

The temporal layer is the central intelligence of Body Buffering.

Its purpose is to identify **sustained movement drift relative to the fresh baseline**.

It should consider:

### Magnitude
How far has the current movement moved from baseline?

### Persistence
Has the change appeared over several consecutive reps or seconds?

### Direction
Is the signal consistently drifting rather than randomly fluctuating?

### Agreement
Are multiple movement characteristics changing together?

The model should avoid overreacting to isolated anomalies.

The initial hackathon version does not need to claim physiological fatigue detection. The user-facing concept should be framed as:

- movement drift,
- movement degradation,
- deviation from baseline,
- Buffer Score.

---

## 7. Buffer Score

The **Buffer Score** is the main user-facing representation of temporal movement consistency.

It summarizes how closely current movement resembles the user’s fresh baseline.

Example states:

- **Fully Loaded** — movement remains highly consistent.
- **Working** — small changes are appearing.
- **Buffering…** — sustained movement drift has been detected.
- **Reconnect** — take a short reset.
- **Buffer Restored** — movement has returned closer to baseline after recovery.

The score should be explainable.

If the Buffer Score drops, the interface should be able to identify the primary signals contributing to that drop.

The score should never imply a medical diagnosis or injury probability.

---

## 8. Real-Time Audio Feedback

Audio is a primary interaction modality because users should not need to watch the screen while exercising.

Use a fast text-to-speech solution such as:

- browser-native speech synthesis for the hackathon MVP,
- or another low-latency TTS provider if higher-quality voice output is desired.

### During-set audio

During a set, feedback should be:

- brief,
- deterministic,
- based on verified movement metrics,
- limited to the highest-priority issue,
- rate-limited so the user is not constantly interrupted.

Examples:

> “Maintain your starting depth.”

> “Your left and right sides are becoming less even.”

> “Your movement has changed across several reps. Take a short reset.”

The real-time feedback engine should use predefined or templated messages rather than an LLM.

---

## 9. LLM Post-Set Coach

At the end of each set, Body Buffering should use an LLM to transform structured movement data into personalized coaching.

### 9.1 LLM responsibility

The LLM should:

- summarize what remained consistent,
- identify the one or two most important movement changes,
- explain when those changes began,
- mention whether the user responded to live cues,
- recommend one clear focus for the next set,
- keep feedback concise and supportive.

### 9.2 LLM input

The LLM should receive a structured summary, such as:

- exercise type,
- number of reps,
- fresh baseline metrics,
- end-of-set metrics,
- largest changes,
- rep/time where drift began,
- live cues issued,
- response to those cues,
- recovery behavior if applicable.

The LLM should **not** receive raw video as its primary input for coaching.

### 9.3 LLM output

The preferred output is structured rather than unconstrained prose.

Suggested fields:

- headline,
- what went well,
- primary change,
- optional secondary change,
- next-set focus,
- short audio summary.

The UI can then render each element consistently.

### 9.4 LLM guardrails

The LLM must:

- use only supplied measurements,
- never invent metrics,
- avoid diagnosing injuries or medical conditions,
- avoid claiming physiological fatigue with certainty,
- avoid predicting injury,
- avoid declaring an exercise universally safe or unsafe,
- compare movement to the user’s own baseline.

---

## 10. Post-Set Report

The post-set report should balance technical insight with consumer-friendly UX.

Recommended content:

- total reps or hold duration,
- baseline consistency,
- point where sustained movement drift began,
- lowest Buffer Score,
- largest movement changes,
- cues delivered,
- whether the user corrected after a cue,
- recovery response,
- LLM-generated coaching summary.

The report should visually show how the Buffer Score evolved throughout the set.

The user should leave the report knowing:

1. what stayed strong,
2. what changed,
3. what to focus on next.

---

## 11. Multi-Set and Longitudinal Intelligence

If time permits, Body Buffering should compare sets within the same workout.

Example:

- Set 1: drift begins around rep 11.
- Set 2: drift begins around rep 9.
- Longer recovery.
- Set 3: drift begins around rep 12.

The LLM can explain these patterns after verified analytics are calculated.

Longer term, Body Buffering can build a **Buffer Signature**.

### Buffer Signature

The Buffer Signature describes the order in which a user’s movement characteristics tend to change.

Example:

1. range of motion decreases,
2. rep duration increases,
3. stability declines,
4. symmetry remains relatively stable.

The signature should be based on repeated observed data rather than generated speculation.

This is a major product differentiator and should be treated as a stretch goal if the hackathon timeline is limited.

---

## 12. Accessibility and Inclusive Design

Accessibility should be built into the product rather than added at the end.

### Multimodal feedback

Users should be able to choose:

- voice + visual,
- voice only,
- visual only,
- haptic feedback in future mobile versions.

Warnings should never depend on color alone.

### Personal baselines

The personal-baseline philosophy is part of the accessibility strategy.

Body Buffering should not assume every person’s movement should look identical.

### Camera accessibility

The experience should:

- provide clear camera-positioning guidance,
- tell the user when required landmarks are not visible,
- work with reasonable variation in body size and clothing,
- avoid presenting unreliable output when tracking confidence is poor.

### Exercise accessibility

As the product expands, it should support:

- seated movements,
- low-impact movements,
- different experience levels,
- alternative movement variations.

The hackathon prototype does not need to implement every variation, but the architecture and product language should not imply that only one body type or ability level is valid.

### UI accessibility

The interface should include:

- readable text,
- strong contrast,
- large controls,
- keyboard-accessible controls where applicable,
- captions/transcripts for audio,
- reduced-motion support,
- meaningful labels in addition to icons and colors.

---

## 13. Privacy and Health-Data Safety

Body Buffering operates on potentially sensitive body and movement data.

For the prototype, minimize data collection.

Preferred principles:

- process live video locally when practical,
- avoid storing raw video unless explicitly required and consented to,
- store derived movement metrics rather than recordings when possible,
- explain what data is being used,
- let users delete saved session data,
- do not send raw camera footage to an LLM,
- do not expose API keys in the client.

The product should make clear that it is a wellness and movement-awareness tool, not a diagnostic medical system.

---

## 14. Failure Handling

Body Buffering should fail safely.

If pose confidence is low, the user moves out of frame, or important landmarks are obscured:

- pause scoring,
- avoid generating corrective feedback,
- tell the user what needs to change in the camera setup.

Examples:

> “Step back so I can see your full body.”

> “Your lower body is partially out of frame.”

> “Tracking is unstable. Pausing feedback until your pose is clear.”

A missing signal should never be interpreted as movement degradation.

---

## 15. Visual Design Direction

The interface should feel playful and consumer-friendly rather than clinical.

The **buffering/loading metaphor** should define the visual identity.

Possible states:

- Fully Loaded
- Working
- Buffering…
- Reconnect
- Buffer Restored

The live experience should prioritize:

1. camera/skeleton,
2. Buffer Score,
3. one current cue.

Detailed metrics belong primarily in the post-set report.

The brand should make advanced movement analytics feel approachable without trivializing health or implying medical authority.

---

## 16. Tooling Summary

### MediaPipe Pose
Used for low-latency real-time human pose estimation and body-landmark extraction.

### Camera / Browser Media APIs
Used to capture live exercise video for pose processing.

### Movement Analysis Layer
Custom application logic that converts landmarks into exercise-specific metrics such as range, tempo, symmetry, and stability.

### Temporal Pattern Model
Custom logic or lightweight modeling that detects sustained movement drift relative to the user’s fresh baseline.

### Text-to-Speech
Used for immediate hands-free coaching. Prefer low-latency local/browser speech for the MVP.

### LLM API
Used only for post-set interpretation of verified structured metrics. It should summarize, prioritize, and communicate rather than perform measurement.

### Application Backend
Used for secure LLM calls, optional session persistence, rate limiting, and any server-side analytics required by the prototype.

### Frontend
Responsible for the camera experience, skeleton visualization, Buffer state, live feedback, post-set reports, settings, and accessibility controls.

---

## 17. MVP Scope

The MVP is successful if it can reliably demonstrate this loop:

1. User selects an exercise.
2. Camera detects the user’s pose in real time.
3. Body Buffering identifies repetitions or hold intervals.
4. Early movement establishes a fresh baseline.
5. Movement metrics are calculated continuously.
6. Sustained deviation from baseline is detected within seconds.
7. The user receives an appropriate short audio cue.
8. The system observes whether the user corrects or takes a reset.
9. A structured set summary is created.
10. The LLM produces concise post-set coaching based only on verified data.
11. The user sees a clear Buffer Report.

Primary exercises:

- Squat
- Lunge
- Push-up

Stretch exercise:

- Plank

---

## 18. Stretch Goals

Only pursue these after the primary loop is reliable:

- Buffer Signature across sessions.
- Multi-set comparison.
- Personalized sensitivity learned over time.
- Haptic mobile feedback.
- Additional exercises.
- Longitudinal progress visualization.
- Better voice/TTS personalization.
- Optional wearable integration.
- Adaptive rest suggestions based on observed recovery.
- User-defined accessibility and movement preferences.

---

## 19. Non-Goals for the Hackathon

Body Buffering is **not** intended to:

- diagnose injury,
- diagnose fatigue,
- replace a physical therapist, trainer, or physician,
- prescribe rehabilitation,
- guarantee injury prevention,
- classify every possible exercise,
- provide a full workout program,
- judge users against one universal “perfect” body or form standard.

Keeping these boundaries explicit will improve product trust and keep the project focused.

---

## 20. Success Criteria

A strong hackathon version of Body Buffering should demonstrate:

- reliable pose tracking in clear exercise videos,
- accurate segmentation for 3–4 supported movements,
- meaningful personal-baseline calibration,
- temporal rather than single-frame movement analysis,
- real-time feedback with low perceived latency,
- minimal false warnings,
- understandable audio cues,
- a clear post-set report,
- LLM feedback grounded entirely in verified analytics,
- visible accessibility considerations,
- clear health-data and safety boundaries,
- a polished, memorable buffering-themed user experience.

The defining product promise is:

> **Body Buffering helps you notice when your movement starts changing—not by comparing you to everyone else, but by understanding how you move when you’re at your best.**
