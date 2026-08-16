import type { ExerciseId } from "./exercises";

export interface VerifiedMetricSummary {
  readonly metrics: Readonly<Record<string, number>>;
  readonly score: number | null;
}

export interface DriftEvent {
  readonly featureId: string;
  readonly label: string;
  readonly firstObservedUnit: number;
  readonly severity: number;
}

export interface CueOutcome {
  readonly type: string;
  readonly message: string;
  readonly outcome: "unknown" | "improved" | "unchanged" | "worsened";
}

export interface CoachInput {
  readonly exercise: ExerciseId;
  readonly repCount: number;
  readonly holdDurationMs?: number;
  readonly baseline: VerifiedMetricSummary;
  readonly endState: VerifiedMetricSummary;
  readonly driftEvents: readonly DriftEvent[];
  readonly cues: readonly CueOutcome[];
}

export interface CoachReport {
  readonly headline: string;
  readonly whatWentWell: string;
  readonly primaryChange: string;
  readonly secondaryChange: string | null;
  readonly nextSetFocus: string;
  readonly shortAudioSummary: string;
  readonly source: "gemini" | "fallback";
}
