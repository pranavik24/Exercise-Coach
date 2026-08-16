import type { ExerciseId } from "@/domain/exercises";
import { REQUIRED_LANDMARKS, landmarkMap, type LandmarkName, type PoseLandmark, type PoseQuality } from "@/domain/pose";

const GOOD_VISIBILITY = 0.65;
const DEGRADED_VISIBILITY = 0.45;
const SQUAT_ANKLE_GOOD_VISIBILITY = 0.35;
const SQUAT_ANKLE_DEGRADED_VISIBILITY = 0.2;

interface LandmarkVisibilityThresholds {
  readonly good: number;
  readonly degraded: number;
}

function visibilityThresholds(exercise: ExerciseId, landmark: LandmarkName): LandmarkVisibilityThresholds {
  if (exercise === "squat" && (landmark === "left_ankle" || landmark === "right_ankle")) {
    return { good: SQUAT_ANKLE_GOOD_VISIBILITY, degraded: SQUAT_ANKLE_DEGRADED_VISIBILITY };
  }
  return { good: GOOD_VISIBILITY, degraded: DEGRADED_VISIBILITY };
}

export function assessPoseQuality(
  exercise: ExerciseId,
  landmarks: readonly PoseLandmark[],
): PoseQuality {
  const map = landmarkMap(landmarks);
  const required = REQUIRED_LANDMARKS[exercise];
  const missingLandmarks = required.filter((name) => {
    const landmark = map.get(name);
    return !landmark || landmark.visibility < visibilityThresholds(exercise, name).degraded;
  });
  // Ankle confidence is commonly lower in a squat because feet sit near the
  // edge of the camera frame. Decide whether the frame is usable from the
  // core joints that drive squat depth, while still checking ankle presence.
  const visibilityValues = required.map((name) => map.get(name)?.visibility ?? 0);
  const decisionValues = exercise === "squat"
    ? required.filter((name) => name !== "left_ankle" && name !== "right_ankle").map((name) => map.get(name)?.visibility ?? 0)
    : visibilityValues;
  const score = decisionValues.length === 0
    ? 0
    : decisionValues.reduce((sum, value) => sum + value, 0) / decisionValues.length;

  const lowConfidence = required.filter((name) => {
    const landmark = map.get(name);
    return landmark && landmark.visibility < visibilityThresholds(exercise, name).good;
  });
  const reasons: string[] = [];
  if (missingLandmarks.length > 0) reasons.push("Some required landmarks are not clearly visible.");
  if (lowConfidence.length > 0) reasons.push("Tracking confidence is low for part of the movement.");

  const status = missingLandmarks.length === 0 && score >= GOOD_VISIBILITY
    ? "good"
    : missingLandmarks.length <= 2 && score >= DEGRADED_VISIBILITY
      ? "degraded"
      : "unusable";

  return {
    status,
    score: Number(score.toFixed(3)),
    missingLandmarks: missingLandmarks as LandmarkName[],
    reasons,
  };
}
