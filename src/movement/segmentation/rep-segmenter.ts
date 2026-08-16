import type { MovementUnit } from "@/domain/session";
import type { ExerciseId } from "@/domain/exercises";
import type { FeatureVector } from "@/domain/metrics";

export type RepPhase = "idle" | "descending" | "bottom" | "ascending";

export interface FrameSample {
  readonly timestampMs: number;
  readonly signal: number;
  readonly metrics: FeatureVector;
  readonly quality: "good" | "degraded" | "unusable";
}

export interface SegmenterState {
  readonly phase: RepPhase;
  readonly frames: readonly FrameSample[];
}

export interface SegmenterConfig {
  readonly startThreshold: number;
  readonly bottomThreshold: number;
  readonly completionThreshold: number;
  readonly minDurationMs: number;
  readonly maxDurationMs: number;
  readonly minFrameCount: number;
}

export interface SegmenterStep {
  readonly state: SegmenterState;
  readonly completedUnit: MovementUnit | null;
  readonly rejectedUnit: MovementUnit | null;
}

export const DEFAULT_REP_SEGMENTER: SegmenterConfig = {
  startThreshold: 0.5,
  bottomThreshold: 1,
  completionThreshold: 0.5,
  minDurationMs: 350,
  maxDurationMs: 8000,
  minFrameCount: 6,
};

export const INITIAL_SEGMENTER_STATE: SegmenterState = { phase: "idle", frames: [] };

function appendFrame(state: SegmenterState, sample: FrameSample): SegmenterState {
  return { ...state, frames: [...state.frames, sample] };
}

function createUnit(
  exercise: ExerciseId,
  frames: readonly FrameSample[],
  quality: MovementUnit["quality"],
  minFrameCount: number,
  minDurationMs: number,
): MovementUnit | null {
  if (frames.length === 0) return null;
  const first = frames[0];
  const last = frames[frames.length - 1];
  if (frames.length < minFrameCount) return null;
  if (last.timestampMs - first.timestampMs < minDurationMs) return null;
  const metricIds = new Set(frames.flatMap((frame) => Object.keys(frame.metrics)));
  const metrics = Object.fromEntries(
    [...metricIds].map((id) => [id, frames.reduce((sum, frame) => sum + (frame.metrics[id] ?? 0), 0) / frames.length]),
  );
  const maxRange = Math.max(...frames.map((frame) => frame.metrics.range ?? frame.signal));
  return {
    id: `${exercise}-${first.timestampMs}-${last.timestampMs}`,
    exercise,
    startedAtMs: first.timestampMs,
    endedAtMs: last.timestampMs,
    frameCount: frames.length,
    metrics: { ...metrics, range: maxRange, tempo: (last.timestampMs - first.timestampMs) / 1000 },
    quality,
  };
}

function completedUnit(exercise: ExerciseId, frames: readonly FrameSample[], config: SegmenterConfig): MovementUnit | null {
  return createUnit(exercise, frames, "valid", config.minFrameCount, config.minDurationMs);
}

function rejectedUnit(exercise: ExerciseId, frames: readonly FrameSample[], config: SegmenterConfig): MovementUnit | null {
  return createUnit(exercise, frames, "discarded", Math.min(4, config.minFrameCount), config.minDurationMs);
}

export function stepRepSegmenter(
  exercise: ExerciseId,
  current: SegmenterState,
  sample: FrameSample,
  config: SegmenterConfig = DEFAULT_REP_SEGMENTER,
): SegmenterStep {
  if (sample.quality !== "good") {
    return {
      state: sample.quality === "unusable" && current.phase !== "idle" ? INITIAL_SEGMENTER_STATE : current,
      completedUnit: null,
      rejectedUnit: null,
    };
  }

  const active = current.frames.length > 0;
  if (active && sample.timestampMs - current.frames[0].timestampMs > config.maxDurationMs) {
    return stepRepSegmenter(exercise, INITIAL_SEGMENTER_STATE, sample, config);
  }

  if (current.phase === "idle") {
    return sample.signal > config.startThreshold
      ? { state: { phase: "descending", frames: [sample] }, completedUnit: null, rejectedUnit: null }
      : { state: current, completedUnit: null, rejectedUnit: null };
  }

  const nextFrames = [...current.frames, sample];
  if (current.phase === "descending" && sample.signal >= config.bottomThreshold) {
    return { state: { phase: "bottom", frames: nextFrames }, completedUnit: null, rejectedUnit: null };
  }
  if (current.phase === "bottom" && sample.signal < config.bottomThreshold) {
    return { state: { phase: "ascending", frames: nextFrames }, completedUnit: null, rejectedUnit: null };
  }
  if (current.phase === "ascending" && sample.signal <= config.completionThreshold) {
    const unit = completedUnit(exercise, nextFrames, config);
    return unit
      ? { state: INITIAL_SEGMENTER_STATE, completedUnit: unit, rejectedUnit: null }
      : { state: { phase: "ascending", frames: nextFrames }, completedUnit: null, rejectedUnit: null };
  }
  if (current.phase === "descending" && sample.signal <= config.completionThreshold) {
    return {
      state: INITIAL_SEGMENTER_STATE,
      completedUnit: null,
      rejectedUnit: rejectedUnit(exercise, nextFrames, config),
    };
  }

  return { state: appendFrame(current, sample), completedUnit: null, rejectedUnit: null };
}
