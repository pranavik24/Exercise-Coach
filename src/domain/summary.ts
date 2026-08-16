import type { CoachInput } from "./coaching";
import type { BufferSnapshot, CueEvent, MovementUnit } from "./session";
import type { ExerciseId } from "./exercises";

export const PENDING_SUMMARY_STORAGE_KEY = "reform.pending-summary";

export interface PendingSummary {
  readonly exercise: ExerciseId;
  readonly units: readonly MovementUnit[];
  readonly incompleteRepCount: number;
  readonly timeline: readonly BufferSnapshot[];
  readonly cues: readonly CueEvent[];
  readonly input: CoachInput;
}
