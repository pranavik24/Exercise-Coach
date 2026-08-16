import type { FeatureSpec } from "@/domain/metrics";
import { landmarkMap, type PoseFrame } from "@/domain/pose";
import { angleFromVertical, averagePoint, clamp, toPoint } from "@/movement/metric-utils";
import { summarizeMetrics } from "./common";
import type { ExerciseAnalyzer } from "./analyzer-types";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";

export const LATERAL_RAISE_FEATURES: readonly FeatureSpec[] = [
  { id: "range", label: "Shoulder-height range", unit: "normalized", weight: 0.4, tolerance: 0.08, direction: "lower", userVisible: true },
  { id: "tempo", label: "Rep tempo", unit: "seconds", weight: 0.2, tolerance: 0.25, direction: "higher", userVisible: true },
  { id: "symmetry", label: "Left/right symmetry", unit: "normalized", weight: 0.25, tolerance: 0.08, direction: "higher", userVisible: true },
  { id: "stability", label: "Stability", unit: "normalized", weight: 0.15, tolerance: 0.08, direction: "higher", userVisible: false },
];

function armElevation(shoulder: ReturnType<typeof toPoint>, elbow: ReturnType<typeof toPoint>): number {
  return clamp((angleFromVertical(shoulder, elbow) - 10) / 80, 0, 1);
}

export const lateralRaiseAnalyzer: ExerciseAnalyzer = {
  exercise: "lateral-raise",
  featureSpecs: LATERAL_RAISE_FEATURES,
  toFrameSample(frame: PoseFrame): FrameSample | null {
    if (frame.quality.status !== "good") return null;
    const map = landmarkMap(frame.landmarks);
    const leftShoulder = map.get("left_shoulder");
    const rightShoulder = map.get("right_shoulder");
    const leftElbow = map.get("left_elbow");
    const rightElbow = map.get("right_elbow");
    const leftWrist = map.get("left_wrist");
    const rightWrist = map.get("right_wrist");
    if (!leftShoulder || !rightShoulder || !leftElbow || !rightElbow || !leftWrist || !rightWrist) return null;

    const leftElevation = armElevation(toPoint(leftShoulder), toPoint(leftElbow));
    const rightElevation = armElevation(toPoint(rightShoulder), toPoint(rightElbow));
    const shoulderCenter = averagePoint([toPoint(leftShoulder), toPoint(rightShoulder)]);
    return {
      timestampMs: frame.timestampMs,
      signal: (leftElevation + rightElevation) / 2,
      metrics: {
        range: (leftElevation + rightElevation) / 2,
        symmetry: clamp(Math.abs(leftElevation - rightElevation), 0, 1),
        stability: clamp(Math.abs(shoulderCenter.x - 0.5) / 0.25, 0, 1),
      },
      quality: frame.quality.status,
    };
  },
  summarizeFrames(frames) {
    return summarizeMetrics(frames, LATERAL_RAISE_FEATURES);
  },
};
