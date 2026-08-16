import type { FeatureSpec } from "@/domain/metrics";
import { landmarkMap, type PoseFrame } from "@/domain/pose";
import { angleDegrees, angleFromVertical, averagePoint, clamp, distance, toPoint } from "@/movement/metric-utils";
import { summarizeMetrics, normalizeAngleRange } from "./common";
import type { ExerciseAnalyzer } from "./analyzer-types";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";

export const LUNGE_FEATURES: readonly FeatureSpec[] = [
  { id: "range", label: "Starting depth", unit: "normalized", weight: 0.35, tolerance: 0.08, direction: "lower", userVisible: true },
  { id: "tempo", label: "Rep tempo", unit: "seconds", weight: 0.2, tolerance: 0.25, direction: "higher", userVisible: true },
  { id: "sideDifference", label: "Side difference", unit: "normalized", weight: 0.2, tolerance: 0.08, direction: "higher", userVisible: true },
  { id: "torsoInclination", label: "Torso angle", unit: "normalized", weight: 0.15, tolerance: 0.08, direction: "higher", userVisible: true },
  { id: "stability", label: "Stability", unit: "normalized", weight: 0.1, tolerance: 0.08, direction: "higher", userVisible: false },
];

export const lungeAnalyzer: ExerciseAnalyzer = {
  exercise: "lunge",
  featureSpecs: LUNGE_FEATURES,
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

    const leftDepth = normalizeAngleRange(angleDegrees(toPoint(leftHip), toPoint(leftKnee), toPoint(leftAnkle)));
    const rightDepth = normalizeAngleRange(angleDegrees(toPoint(rightHip), toPoint(rightKnee), toPoint(rightAnkle)));
    const hipCenter = averagePoint([toPoint(leftHip), toPoint(rightHip)]);
    const shoulderCenter = averagePoint([toPoint(leftShoulder), toPoint(rightShoulder)]);
    const torsoScale = Math.max(distance(shoulderCenter, hipCenter), 0.01);
    return {
      timestampMs: frame.timestampMs,
      signal: Math.max(leftDepth, rightDepth),
      metrics: {
        range: Math.max(leftDepth, rightDepth),
        sideDifference: clamp(Math.abs(leftDepth - rightDepth), 0, 1),
        torsoInclination: clamp(angleFromVertical(shoulderCenter, hipCenter) / 60, 0, 1),
        stability: clamp(Math.abs(hipCenter.x - 0.5) / torsoScale, 0, 1),
      },
      quality: frame.quality.status,
    };
  },
  summarizeFrames(frames) {
    return summarizeMetrics(frames, LUNGE_FEATURES);
  },
};
