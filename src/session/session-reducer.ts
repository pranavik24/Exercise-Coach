import type { ExerciseId } from "@/domain/exercises";
import type { PoseFrame } from "@/domain/pose";
import type { BufferSnapshot, CueEvent, MovementUnit, BaselineProfile } from "@/domain/session";
import { getAnalyzer } from "@/movement/analyzers";
import { buildBaseline } from "@/movement/baseline/baseline";
import { chooseCue, INITIAL_CUE_STATE, type CueEngineState } from "@/movement/feedback/cue-engine";
import { evaluateBuffer } from "@/movement/temporal/buffer-score";
import { INITIAL_SEGMENTER_STATE, stepRepSegmenter, type SegmenterState } from "@/movement/segmentation/rep-segmenter";

export type SessionPhase = "setup" | "calibrating" | "ready" | "active" | "complete" | "error";

const PARTIAL_REP_CUE_COOLDOWN_MS = 3000;

export interface SessionState {
  readonly exercise: ExerciseId;
  readonly phase: SessionPhase;
  readonly calibrationUnits: readonly MovementUnit[];
  readonly units: readonly MovementUnit[];
  readonly incompleteRepCount: number;
  readonly lastPartialRepAtMs: number | null;
  readonly baseline: BaselineProfile | null;
  readonly snapshot: BufferSnapshot;
  readonly timeline: readonly BufferSnapshot[];
  readonly cues: readonly CueEvent[];
  readonly cueState: CueEngineState;
  readonly segmenter: SegmenterState;
  readonly latestFrame: PoseFrame | null;
  readonly cameraReady: boolean;
  readonly cameraMessage: string | null;
  readonly error: string | null;
}

export type SessionAction =
  | { readonly type: "camera-ready" }
  | { readonly type: "camera-status"; readonly message: string }
  | { readonly type: "begin-calibration" }
  | { readonly type: "begin-set" }
  | { readonly type: "pose-frame"; readonly frame: PoseFrame }
  | { readonly type: "end-set" }
  | { readonly type: "restart" }
  | { readonly type: "error"; readonly message: string };

export function createInitialSession(exercise: ExerciseId): SessionState {
  return {
    exercise,
    phase: "setup",
    calibrationUnits: [],
    units: [],
    incompleteRepCount: 0,
    lastPartialRepAtMs: null,
    baseline: null,
    snapshot: { state: "working", score: null, primarySignals: [], validUnitCount: 0 },
    timeline: [],
    cues: [],
    cueState: INITIAL_CUE_STATE,
    segmenter: INITIAL_SEGMENTER_STATE,
    latestFrame: null,
    cameraReady: false,
    cameraMessage: null,
    error: null,
  };
}

function partialRepMessage(exercise: ExerciseId): string {
  if (exercise === "squat") return "Rep not counted. Reach full squat depth before standing.";
  if (exercise === "lunge") return "Rep not counted. Reach full lunge depth before standing.";
  return "Rep not counted. Raise both arms to shoulder height before lowering.";
}

function addMovementUnit(state: SessionState, frame: PoseFrame): SessionState {
  const analyzer = getAnalyzer(state.exercise);
  const sample = analyzer.toFrameSample(frame);
  if (!sample) {
    return {
      ...state,
      latestFrame: frame,
      // Do not carry a partial rep across a tracking gap. Otherwise a brief
      // ankle-confidence drop can leave the segmenter stuck in ascending or
      // bottom and prevent the next clean rep from starting.
      segmenter: INITIAL_SEGMENTER_STATE,
      snapshot: state.baseline
        ? evaluateBuffer(state.units, state.baseline, analyzer.featureSpecs, { trackingPaused: true })
        : { state: "tracking-paused", score: null, primarySignals: [], validUnitCount: state.calibrationUnits.length },
    };
  }
  const step = stepRepSegmenter(state.exercise, state.segmenter, sample);
  const completedUnit = step.completedUnit
    ? { ...step.completedUnit, metrics: analyzer.summarizeFrames([...state.segmenter.frames, sample]) }
    : null;
  const calibrationUnits = state.phase === "calibrating" && completedUnit
    ? [...state.calibrationUnits, completedUnit]
    : state.calibrationUnits;
  const units = state.phase === "active" && completedUnit
    ? [...state.units, completedUnit]
    : state.units;
  const baseline = state.phase === "calibrating" && calibrationUnits.length >= 3
    ? buildBaseline(state.exercise, calibrationUnits, analyzer.featureSpecs)
    : state.baseline;
  const phase = state.phase === "calibrating" && baseline ? "ready" : state.phase;
  const shouldScore = phase === "active" || state.phase === "active";
  const snapshot = baseline && shouldScore
    ? evaluateBuffer(units, baseline, analyzer.featureSpecs, { previousState: state.snapshot.state })
    : baseline
      ? { state: "fully-loaded" as const, score: 100, primarySignals: [], validUnitCount: calibrationUnits.length }
      : { state: "working" as const, score: null, primarySignals: [], validUnitCount: state.units.length };
  const partialRepDetected = step.rejectedUnit !== null;
  const partialRepCounted = state.phase === "active" && partialRepDetected;
  const partialCueAllowed = state.lastPartialRepAtMs === null || frame.timestampMs - state.lastPartialRepAtMs >= PARTIAL_REP_CUE_COOLDOWN_MS;
  const partialCue = partialRepDetected && shouldScore && partialCueAllowed
    ? {
        id: `partial-rep-${frame.timestampMs}`,
        type: "correction" as const,
        featureIds: ["range"],
        message: partialRepMessage(state.exercise),
        timestampMs: frame.timestampMs,
      }
    : null;
  const cueDecision = partialCue
    ? { state: state.cueState, cue: partialCue }
    : shouldScore ? chooseCue(snapshot, state.cueState, frame.timestampMs) : { state: state.cueState, cue: null };
  return {
    ...state,
    phase,
    calibrationUnits,
    units,
    incompleteRepCount: state.incompleteRepCount + (partialRepCounted ? 1 : 0),
    lastPartialRepAtMs: partialRepCounted && partialCue ? frame.timestampMs : state.lastPartialRepAtMs,
    baseline,
    segmenter: step.state,
    latestFrame: frame,
    snapshot,
    timeline: state.phase === "active" && completedUnit ? [...state.timeline, snapshot] : state.timeline,
    cues: cueDecision.cue ? [...state.cues, cueDecision.cue] : state.cues,
    cueState: cueDecision.state,
  };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "camera-ready":
      return { ...state, cameraReady: true, cameraMessage: null, error: null };
    case "camera-status":
      return { ...state, cameraMessage: action.message };
    case "begin-calibration":
      return state.cameraReady ? { ...state, phase: "calibrating", cameraMessage: null, error: null } : state;
    case "begin-set":
      return state.baseline ? {
        ...state,
        phase: "active",
        units: [],
        incompleteRepCount: 0,
        lastPartialRepAtMs: null,
        snapshot: { state: "fully-loaded", score: 100, primarySignals: [], validUnitCount: 0 },
        timeline: [],
        cues: [],
        cueState: INITIAL_CUE_STATE,
        segmenter: INITIAL_SEGMENTER_STATE,
      } : state;
    case "pose-frame":
      return { ...state, latestFrame: action.frame, ...((state.phase === "calibrating" || state.phase === "active") ? addMovementUnit(state, action.frame) : {}) };
    case "end-set":
      return { ...state, phase: "complete" };
    case "restart":
      return createInitialSession(state.exercise);
    case "error":
      return { ...state, phase: "error", error: action.message };
    default:
      return state;
  }
}
