import { describe, expect, it } from "vitest";
import type { PoseFrame } from "@/domain/pose";
import { createPoseDebugPayload, shouldEmitPoseDebug } from "@/debug/pose-debug";
import { createInitialSession, sessionReducer } from "@/session/session-reducer";

function squatFrame(timestampMs: number, completeBody = true): PoseFrame {
  const landmarks = completeBody
    ? [
        ["left_shoulder", 0, -1], ["right_shoulder", 2, -1], ["left_hip", 0, 0], ["right_hip", 2, 0],
        ["left_knee", 0, 1], ["right_knee", 2, 1], ["left_ankle", 1, 1], ["right_ankle", 3, 1],
      ] as const
    : [["left_shoulder", 0, -1], ["right_shoulder", 2, -1], ["left_hip", 0, 0], ["right_hip", 2, 0]] as const;
  return {
    timestampMs,
    exercise: "squat",
    landmarks: landmarks.map(([name, x, y]) => ({ name, x, y, z: 0, visibility: 0.95 })),
    quality: completeBody
      ? { status: "good", score: 0.95, missingLandmarks: [], reasons: [] }
      : { status: "unusable", score: 0.4, missingLandmarks: ["left_knee", "right_knee", "left_ankle", "right_ankle"], reasons: ["Lower body is not visible."] },
  };
}

function calibratingSquatState() {
  let state = createInitialSession("squat");
  state = sessionReducer(state, { type: "camera-ready" });
  return sessionReducer(state, { type: "begin-calibration" });
}

describe("pose debug diagnostics", () => {
  it("reports knee angles and normalized depth for a visible squat frame", () => {
    const payload = createPoseDebugPayload(squatFrame(1000), calibratingSquatState());

    expect(payload.sampleAccepted).toBe(true);
    expect(payload.averageKneeAngleDeg).toBeCloseTo(90);
    expect(payload.normalizedDepth).toBe(1);
    expect(payload.decision).toBe("descent started");
  });

  it("explains when missing lower-body landmarks prevent calculation", () => {
    const payload = createPoseDebugPayload(squatFrame(1000, false), calibratingSquatState());

    expect(payload.sampleAccepted).toBe(false);
    expect(shouldEmitPoseDebug(payload)).toBe(false);
    expect(payload.completedRepCandidate).toBe(false);
    expect(payload.averageKneeAngleDeg).toBeNull();
    expect(payload.decision).toContain("rejected");
    expect(payload.missingLandmarks).toContain("left_knee");
  });
});
