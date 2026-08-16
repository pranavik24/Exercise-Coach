import type { FeatureSpec } from "@/domain/metrics";
import { landmarkMap, type PoseFrame } from "@/domain/pose";
import { angleDegrees, angleFromVertical, averagePoint, clamp, distance, toPoint } from "@/movement/metric-utils";
import { summarizeMetrics, normalizeAngleRange } from "./common";
import type { ExerciseAnalyzer } from "./analyzer-types";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";

export const SQUAT_FEATURES: readonly FeatureSpec[] = [
  { id: "range", label: "Starting depth", unit: "normalized", weight: 0.35, tolerance: 0.08, direction: "lower", userVisible: true },
  { id: "tempo", label: "Rep tempo", unit: "seconds", weight: 0.2, tolerance: 0.25, direction: "higher", userVisible: true },
  { id: "torsoInclination", label: "Torso angle", unit: "normalized", weight: 0.2, tolerance: 0.08, direction: "higher", userVisible: true },
  { id: "symmetry", label: "Left/right balance", unit: "normalized", weight: 0.15, tolerance: 0.08, direction: "higher", userVisible: true },
  { id: "stability", label: "Stability", unit: "normalized", weight: 0.1, tolerance: 0.08, direction: "higher", userVisible: false },
];

export const squatAnalyzer: ExerciseAnalyzer = {
  exercise: "squat",
  featureSpecs: SQUAT_FEATURES,
  toFrameSample(frame: PoseFrame): FrameSample | null {
    if (frame.quality.status !== "good") return null;
    const map = landmarkMap(frame.landmarks);
    const leftHip = map.get("left_hip");
    const rightHip = map.get("right_hip");
    const leftKnee = map.get("left_knee");
    const rightKnee = map.get("right_knee");
    const leftAnkle = map.get("left_ankle");
    const rightAnkle = map.get("right_ankle");
    const leftShoulder = map.get("left_shoulder");
    const rightShoulder = map.get("right_shoulder");
    if (!leftHip || !rightHip || !leftKnee || !rightKnee || !leftAnkle || !rightAnkle || !leftShoulder || !rightShoulder) return null;

    const leftKneeAngle = angleDegrees(toPoint(leftHip), toPoint(leftKnee), toPoint(leftAnkle));
    const rightKneeAngle = angleDegrees(toPoint(rightHip), toPoint(rightKnee), toPoint(rightAnkle));
    const depth = normalizeAngleRange((leftKneeAngle + rightKneeAngle) / 2);
    const hipCenter = averagePoint([toPoint(leftHip), toPoint(rightHip)]);
    const shoulderCenter = averagePoint([toPoint(leftShoulder), toPoint(rightShoulder)]);
    const torsoScale = Math.max(distance(shoulderCenter, hipCenter), 0.01);
    const torsoInclination = clamp(angleFromVertical(shoulderCenter, hipCenter) / 60, 0, 1);
    const stability = clamp(Math.abs(hipCenter.x - 0.5) / torsoScale, 0, 1);
    return {
      timestampMs: frame.timestampMs,
      signal: depth,
      metrics: {
        range: depth,
        torsoInclination,
        symmetry: clamp(Math.abs(leftKneeAngle - rightKneeAngle) / 45, 0, 1),
        stability,
      },
      quality: frame.quality.status,
    };
  },
  summarizeFrames(frames) {
    return summarizeMetrics(frames, SQUAT_FEATURES);
  },
};
