import type { ExerciseId } from "@/domain/exercises";
import type { PoseFrame } from "@/domain/pose";

export interface PoseEstimator {
  estimate(video: HTMLVideoElement, timestampMs: number, exercise: ExerciseId): PoseFrame;
  close(): void;
}
