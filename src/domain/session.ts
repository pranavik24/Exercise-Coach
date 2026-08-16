import type { ExerciseId } from "./exercises";
import type { FeatureStats, FeatureVector, SignalDrift } from "./metrics";

export type BufferState =
  | "fully-loaded"
  | "working"
  | "correctable-drift"
  | "buffering"
  | "reconnect"
  | "buffer-restored"
  | "tracking-paused";

export type MovementUnitQuality = "valid" | "discarded";

export interface MovementUnit {
  readonly id: string;
  readonly exercise: ExerciseId;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly frameCount: number;
  readonly metrics: FeatureVector;
  readonly quality: MovementUnitQuality;
}

export interface BaselineProfile {
  readonly exercise: ExerciseId;
  readonly sampleCount: number;
  readonly featureStats: Readonly<Record<string, FeatureStats>>;
}

export interface BufferSnapshot {
  readonly state: BufferState;
  readonly score: number | null;
  readonly primarySignals: readonly SignalDrift[];
  readonly validUnitCount: number;
}

export interface CueEvent {
  readonly id: string;
  readonly type: "correction" | "reset" | "tracking";
  readonly message: string;
  readonly featureIds: readonly string[];
  readonly timestampMs: number;
}

export interface CorrectionResponse {
  readonly cueId: string;
  readonly outcome: "improved" | "unchanged" | "worsened" | "unknown";
  readonly observedAtMs: number;
}

export interface SetSummary {
  readonly exercise: ExerciseId;
  readonly units: readonly MovementUnit[];
  readonly baseline: BaselineProfile;
  readonly bufferTimeline: readonly BufferSnapshot[];
  readonly cues: readonly CueEvent[];
  readonly correctionResponses: readonly CorrectionResponse[];
}
