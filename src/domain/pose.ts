import type { ExerciseId } from "./exercises";

export type LandmarkName =
  | "nose"
  | "left_shoulder"
  | "right_shoulder"
  | "left_elbow"
  | "right_elbow"
  | "left_wrist"
  | "right_wrist"
  | "left_hip"
  | "right_hip"
  | "left_knee"
  | "right_knee"
  | "left_ankle"
  | "right_ankle"
  | "left_heel"
  | "right_heel"
  | "left_foot_index"
  | "right_foot_index";

export interface PoseLandmark {
  readonly name: LandmarkName;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly visibility: number;
}

export type PoseQualityStatus = "good" | "degraded" | "unusable";

export interface PoseQuality {
  readonly status: PoseQualityStatus;
  readonly score: number;
  readonly missingLandmarks: readonly LandmarkName[];
  readonly reasons: readonly string[];
}

export interface PoseFrame {
  readonly timestampMs: number;
  readonly exercise: ExerciseId;
  readonly landmarks: readonly PoseLandmark[];
  readonly quality: PoseQuality;
}

export const REQUIRED_LANDMARKS: Record<ExerciseId, readonly LandmarkName[]> = {
  squat: [
    "left_shoulder",
    "right_shoulder",
    "left_hip",
    "right_hip",
    "left_knee",
    "right_knee",
    "left_ankle",
    "right_ankle",
  ],
  lunge: [
    "left_shoulder",
    "right_shoulder",
    "left_hip",
    "right_hip",
    "left_knee",
    "right_knee",
    "left_ankle",
    "right_ankle",
  ],
  "lateral-raise": [
    "left_shoulder",
    "right_shoulder",
    "left_elbow",
    "right_elbow",
    "left_wrist",
    "right_wrist",
  ],
};

export function landmarkMap(landmarks: readonly PoseLandmark[]): ReadonlyMap<LandmarkName, PoseLandmark> {
  return new Map(landmarks.map((landmark) => [landmark.name, landmark]));
}
