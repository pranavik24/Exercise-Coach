"use client";

import { useEffect, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, CircleHelp, Mic2, Pause, RotateCcw, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getExerciseDefinition } from "@/domain/exercises";
import type { CoachInput } from "@/domain/coaching";
import { speakCue, speakRepCount } from "@/audio/speech-synthesizer";
import { CameraView } from "@/components/camera/CameraView";
import { createInitialSession, sessionReducer } from "@/session/session-reducer";
import type { ExerciseId } from "@/domain/exercises";
import type { PoseFrame } from "@/domain/pose";
import type { SessionState } from "@/session/session-reducer";
import { PENDING_SUMMARY_STORAGE_KEY, type PendingSummary } from "@/domain/summary";
import { createPoseDebugPayload, shouldEmitPoseDebug } from "@/debug/pose-debug";
import { getAnalyzer } from "@/movement/analyzers";
import { stepRepSegmenter } from "@/movement/segmentation/rep-segmenter";

interface SessionClientProps { readonly exercise: ExerciseId; readonly debug?: boolean; }

function snapshotLabel(state: SessionState["snapshot"]["state"]): string {
  switch (state) {
    case "fully-loaded": return "Movement steady";
    case "working": return "Finding your baseline";
    case "correctable-drift": return "Change noticed";
    case "buffering": return "Change emerging";
    case "reconnect": return "Reset may help";
    case "buffer-restored": return "Movement returned";
    case "tracking-paused": return "Tracking paused";
  }
}

function snapshotMessage(state: SessionState["snapshot"]["state"]): string {
  switch (state) {
    case "fully-loaded": return "Your movement is close to the fresh baseline you gave me.";
    case "working": return "Start with three comfortable reps so I can learn your baseline.";
    case "correctable-drift": return "One movement signal is changing. Use the next rep to return to your starting pattern.";
    case "buffering": return "Small changes are appearing. Keep moving and watch what changes next.";
    case "reconnect": return "A short reset may help you return to your starting movement.";
    case "buffer-restored": return "Your movement has returned closer to its fresh baseline.";
    case "tracking-paused": return "Move back into frame so the score stays honest.";
  }
}

function phaseLabel(phase: SessionState["phase"]): string {
  switch (phase) {
    case "setup": return "Set up";
    case "calibrating": return "Calibration";
    case "ready": return "Ready";
    case "active": return "In set";
    case "complete": return "Complete";
    case "error": return "Needs attention";
  }
}

function createCoachInput(state: SessionState): CoachInput | null {
  if (!state.baseline) return null;
  const latest = state.units.at(-1);
  const primarySignals = state.timeline.flatMap((snapshot) => snapshot.primarySignals);
  const uniqueSignals = new Map(primarySignals.map((signal) => [signal.featureId, signal]));
  return {
    exercise: state.exercise,
    repCount: state.units.length,
    baseline: { metrics: Object.fromEntries(Object.entries(state.baseline.featureStats).map(([id, stats]) => [id, stats.median])), score: 100 },
    endState: { metrics: latest?.metrics ?? {}, score: state.snapshot.score },
    driftEvents: [...uniqueSignals.values()].map((signal) => ({ featureId: signal.featureId, label: signal.label, firstObservedUnit: Math.max(1, state.units.findIndex((unit) => unit.metrics[signal.featureId] !== undefined) + 1), severity: signal.severity })),
    cues: state.cues.map((cue) => ({ type: cue.type, message: cue.message, outcome: "unknown" as const })),
  };
}

export function SessionClient({ exercise, debug = false }: SessionClientProps) {
  const definition = getExerciseDefinition(exercise);
  const router = useRouter();
  const [state, dispatch] = useReducer(sessionReducer, exercise, createInitialSession);
  const spokenCueRef = useRef<string | null>(null);
  const stateRef = useRef(state);
  const lastDebugPostMsRef = useRef(0);
  const lastDebugDecisionRef = useRef<string | null>(null);
  const lastAnnouncedRepCountRef = useRef(0);
  stateRef.current = state;
  const latestSample = state.latestFrame ? getAnalyzer(exercise).toFrameSample(state.latestFrame) : null;
  const liveDepth = latestSample ? latestSample.signal.toFixed(2) : "Not ready";
  const displayedRepCount = state.phase === "calibrating" ? state.calibrationUnits.length : state.units.length;

  useEffect(() => {
    const repCount = state.units.length;
    if (repCount === 0) {
      lastAnnouncedRepCountRef.current = 0;
      return;
    }
    if (repCount > lastAnnouncedRepCountRef.current) {
      lastAnnouncedRepCountRef.current = repCount;
      speakRepCount(repCount);
    }
  }, [state.units.length]);

  useEffect(() => {
    const newestCue = state.cues.at(-1);
    if (newestCue && newestCue.id !== spokenCueRef.current) {
      spokenCueRef.current = newestCue.id;
      speakCue(newestCue.message);
    }
  }, [state.cues]);

  function finishSet() {
    const input = createCoachInput(state);
    if (!input) return;
    try {
      const pendingSummary: PendingSummary = {
        exercise: state.exercise,
        units: state.units,
        incompleteRepCount: state.incompleteRepCount,
        timeline: state.timeline,
        cues: state.cues,
        input,
      };
      window.sessionStorage.setItem(PENDING_SUMMARY_STORAGE_KEY, JSON.stringify(pendingSummary));
      dispatch({ type: "end-set" });
      router.push("/session/summary");
    } catch {
      dispatch({ type: "error", message: "Your summary could not be prepared. Please try again." });
    }
  }

  function handlePoseFrame(frame: PoseFrame) {
    const currentState = stateRef.current;
    const sample = getAnalyzer(exercise).toFrameSample(frame);
    const segmenterStep = (currentState.phase === "calibrating" || currentState.phase === "active") && sample
      ? stepRepSegmenter(exercise, currentState.segmenter, sample)
      : null;
    const completesRep = Boolean(segmenterStep?.completedUnit);
    const rejectsRep = Boolean(segmenterStep?.rejectedUnit);
    if (debug) {
      const payload = createPoseDebugPayload(frame, currentState);
      const now = performance.now();
      const decisionChanged = payload.decision !== lastDebugDecisionRef.current;
      if (shouldEmitPoseDebug(payload) && (decisionChanged || now - lastDebugPostMsRef.current >= 400)) {
        lastDebugPostMsRef.current = now;
        lastDebugDecisionRef.current = payload.decision;
        void fetch("/api/debug/pose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => undefined);
      }
    }
    if (completesRep || rejectsRep) flushSync(() => dispatch({ type: "pose-frame", frame }));
    else dispatch({ type: "pose-frame", frame });
  }

  return (
    <main id="main-content" className="app-shell exercise-shell session-shell">
      <header className="topbar"><Link className="brand" href="/">Re<span>Form</span></Link><div className="topbar-actions"><span className="privacy-chip">Local camera, no recording</span><Link className="icon-link" href="/" aria-label="Back to exercise selection"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" /></Link></div></header>
      <div className="session-layout">
        <section className={`session-camera-column${debug ? " session-camera-debug" : ""}`}>
          <div className="camera-main">
            <CameraView exercise={exercise} onPoseFrame={handlePoseFrame} onReady={() => dispatch({ type: "camera-ready" })} onStatus={(message) => dispatch({ type: "camera-status", message })} />
            <div className="camera-help"><CircleHelp size={18} strokeWidth={1.5} aria-hidden="true" /><span>{definition.cameraHint}</span></div>
          </div>
          {debug && <aside className="depth-monitor" aria-live="polite" aria-label={`Live ${definition.name} signal`}>
            <span className="depth-monitor-label">Live depth</span>
            <strong>{liveDepth}</strong>
            <span className="depth-monitor-scale">0.00 start, 1.00 deepest movement</span>
            {!latestSample && <span className="depth-monitor-status">Waiting for a usable pose</span>}
          </aside>}
        </section>
        <section className="session-control-column" aria-labelledby="session-title">
          <div className="session-heading"><p className="eyebrow">{definition.name} / personal baseline</p><h1 id="session-title">Notice the moment your movement changes.</h1><p className="lede">{definition.description}</p></div>
          <div className={`buffer-card state-${state.snapshot.state}`} aria-live="polite" aria-atomic="true">
            <div className="buffer-card-top"><span className="state-label">{snapshotLabel(state.snapshot.state)}</span><span className="buffer-score">{state.snapshot.score ?? "Not ready"}</span></div>
            <p>{snapshotMessage(state.snapshot.state)}</p>
          </div>
          <dl className="session-stats"><div><dt className="stat-label">{state.phase === "calibrating" ? "Calibration reps" : "Valid reps"}</dt><dd>{displayedRepCount}</dd></div><div><dt className="stat-label">Set phase</dt><dd>{state.phase === "calibrating" ? `${Math.min(3, state.calibrationUnits.length)} of 3` : phaseLabel(state.phase)}</dd></div><div><dt className="stat-label">Audio</dt><dd><Mic2 size={16} strokeWidth={1.5} aria-hidden="true" /> on</dd></div></dl>
          {state.incompleteRepCount > 0 && <p className="status-message status-warning" role="status">{state.incompleteRepCount} {state.incompleteRepCount === 1 ? "rep was" : "reps were"} not counted. {exercise === "squat" ? "Reach full squat depth before standing." : exercise === "lunge" ? "Reach full lunge depth before standing." : "Raise both arms to shoulder height before lowering."}</p>}
          {state.cameraMessage && <p className="status-message status-info" role="status">{state.cameraMessage}</p>}
          {state.error && <p className="status-message status-error" role="alert">{state.error}</p>}
          {debug && <p className="status-message status-info" role="status">Pose debug is active. Watch the terminal running <code>npm run dev</code> for <code>[pose-debug]</code> lines.</p>}
          {state.cues.at(-1) && <div className="cue-transcript" role="status" aria-atomic="true"><Mic2 size={18} strokeWidth={1.5} aria-hidden="true" /><span>{state.cues.at(-1)?.message}</span></div>}
          <div className="session-actions">
            {state.phase === "setup" && <button type="button" className="button button-primary" disabled={!state.cameraReady} onClick={() => dispatch({ type: "begin-calibration" })}>Start calibration</button>}
            {state.phase === "calibrating" && <p className="action-hint">Complete three comfortable reps. I’m learning your starting movement.</p>}
            {state.phase === "ready" && <button type="button" className="button button-primary" onClick={() => dispatch({ type: "begin-set" })}>Start set</button>}
            {state.phase === "active" && <><button type="button" className="button button-primary" onClick={finishSet}><Square size={17} strokeWidth={1.5} fill="currentColor" aria-hidden="true" /> Finish set</button><button type="button" className="button button-secondary" onClick={() => dispatch({ type: "restart" })}><RotateCcw size={17} strokeWidth={1.5} aria-hidden="true" /> Restart</button></>}
            {state.phase === "error" && <button type="button" className="button button-secondary" onClick={() => dispatch({ type: "restart" })}><RotateCcw size={17} strokeWidth={1.5} aria-hidden="true" /> Try again</button>}
          </div>
          <p className="session-footnote"><Pause size={14} strokeWidth={1.5} aria-hidden="true" /> You can stop at any time. ReForm is a wellness awareness tool, not medical advice.</p>
        </section>
      </div>
    </main>
  );
}
