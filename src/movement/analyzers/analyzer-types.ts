import type { ExerciseId } from "@/domain/exercises";
import type { FeatureSpec, FeatureVector } from "@/domain/metrics";
import type { PoseFrame } from "@/domain/pose";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";

export interface ExerciseAnalyzer {
  readonly exercise: ExerciseId;
  readonly featureSpecs: readonly FeatureSpec[];
  readonly toFrameSample: (frame: PoseFrame) => FrameSample | null;
  readonly summarizeFrames: (frames: readonly FrameSample[]) => FeatureVector;
}
