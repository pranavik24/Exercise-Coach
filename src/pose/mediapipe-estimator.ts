import { assessPoseQuality } from "@/pose/pose-quality";
import type { LandmarkName, PoseFrame } from "@/domain/pose";
import type { PoseEstimator } from "./pose-estimator";

const MEDIAPIPE_VERSION = "0.10.35";
const MODEL_ASSET_PATH = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";
const WASM_PATH = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;

const LANDMARK_NAMES: readonly (LandmarkName | null)[] = [
  "nose", null, null, null, null, null, null, null, null, null, null,
  "left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist",
  null, null, null, null, null, null,
  "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle",
  "left_heel", "right_heel", "left_foot_index", "right_foot_index",
];

export async function createMediaPipeEstimator(): Promise<PoseEstimator> {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
  const options = {
    baseOptions: { modelAssetPath: MODEL_ASSET_PATH, delegate: "GPU" },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.55,
    minPosePresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
  } as const;
  let landmarker;
  try {
    landmarker = await PoseLandmarker.createFromOptions(vision, options);
  } catch {
    landmarker = await PoseLandmarker.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: MODEL_ASSET_PATH, delegate: "CPU" } });
  }

  return {
    estimate(video, timestampMs, exercise): PoseFrame {
      const result = landmarker.detectForVideo(video, timestampMs);
      const rawLandmarks = result.landmarks[0] ?? [];
      const landmarks = rawLandmarks.flatMap((landmark, index) => {
        const name = LANDMARK_NAMES[index];
        return name ? [{ name, x: landmark.x, y: landmark.y, z: landmark.z, visibility: landmark.visibility ?? 0 }] : [];
      });
      return {
        timestampMs,
        exercise,
        landmarks,
        quality: assessPoseQuality(exercise, landmarks),
      };
    },
    close() {
      landmarker.close();
    },
  };
}
