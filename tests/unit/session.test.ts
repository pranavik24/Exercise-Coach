import { describe, expect, it } from "vitest";
import type { PoseFrame } from "@/domain/pose";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";
import { createInitialSession, sessionReducer } from "@/session/session-reducer";

function squatFrame(timestampMs: number, quality: "good" | "unusable"): PoseFrame {
  const names = ["left_shoulder", "right_shoulder", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"] as const;
  return {
    timestampMs,
    exercise: "squat",
    landmarks: names.map((name, index) => ({ name, x: 0.35 + (index % 2) * 0.3, y: 0.2 + index * 0.08, z: 0, visibility: quality === "good" ? 0.95 : 0 })),
    quality: { status: quality, score: quality === "good" ? 0.95 : 0, missingLandmarks: quality === "good" ? [] : names, reasons: quality === "good" ? [] : ["Landmarks are not visible."] },
  };
}

function squatDepthFrame(timestampMs: number, depth: number): PoseFrame {
  const angle = (180 - depth * 90) * Math.PI / 180;
  const leftKnee = { x: 0.4, y: 0.55 };
  const rightKnee = { x: 0.6, y: 0.55 };
  const landmarks = [
    { name: "left_shoulder", x: 0.4, y: 0.2, z: 0, visibility: 0.95 },
    { name: "right_shoulder", x: 0.6, y: 0.2, z: 0, visibility: 0.95 },
    { name: "left_hip", x: 0.4, y: 0.35, z: 0, visibility: 0.95 },
    { name: "right_hip", x: 0.6, y: 0.35, z: 0, visibility: 0.95 },
    { name: "left_knee", ...leftKnee, z: 0, visibility: 0.95 },
    { name: "right_knee", ...rightKnee, z: 0, visibility: 0.95 },
    { name: "left_ankle", x: leftKnee.x + 0.2 * Math.sin(angle), y: leftKnee.y - 0.2 * Math.cos(angle), z: 0, visibility: 0.95 },
    { name: "right_ankle", x: rightKnee.x - 0.2 * Math.sin(angle), y: rightKnee.y - 0.2 * Math.cos(angle), z: 0, visibility: 0.95 },
  ] as PoseFrame["landmarks"];
  return {
    timestampMs,
    exercise: "squat",
    landmarks,
    quality: { status: "good", score: 0.95, missingLandmarks: [], reasons: [] },
  };
}

describe("session orchestration", () => {
  it("resumes working state as soon as a clear full-body frame returns", () => {
    let state = createInitialSession("squat");
    state = sessionReducer(state, { type: "camera-ready" });
    state = sessionReducer(state, { type: "begin-calibration" });
    state = sessionReducer(state, { type: "pose-frame", frame: squatFrame(0, "unusable") });
    expect(state.snapshot.state).toBe("tracking-paused");
    state = sessionReducer(state, { type: "pose-frame", frame: squatFrame(100, "good") });
    expect(state.snapshot.state).toBe("working");
    expect(state.cameraReady).toBe(true);
  });

  it("resets a partial squat cycle when tracking quality drops", () => {
    let state = createInitialSession("squat");
    state = sessionReducer(state, { type: "camera-ready" });
    state = sessionReducer(state, { type: "begin-calibration" });
    const partialFrame: FrameSample = { timestampMs: 200, signal: 0.6, metrics: { range: 0.6 }, quality: "good" };
    state = { ...state, segmenter: { phase: "ascending", frames: [partialFrame] } };

    state = sessionReducer(state, { type: "pose-frame", frame: squatFrame(300, "unusable") });

    expect(state.segmenter.phase).toBe("idle");
    expect(state.segmenter.frames).toEqual([]);
  });

  it("notes a partial squat without adding it to the valid rep count", () => {
    let state = createInitialSession("squat");
    state = sessionReducer(state, { type: "camera-ready" });
    state = sessionReducer(state, { type: "begin-calibration" });

    const fullRepDepths = [0.02, 0.55, 0.8, 1, 0.8, 0.55, 0.49];
    for (let rep = 0; rep < 3; rep += 1) {
      for (const [index, depth] of fullRepDepths.entries()) {
        state = sessionReducer(state, { type: "pose-frame", frame: squatDepthFrame(rep * 1000 + index * 100, depth) });
      }
    }
    expect(state.phase).toBe("ready");
    expect(state.calibrationUnits).toHaveLength(3);
    expect(state.units).toHaveLength(0);

    state = sessionReducer(state, { type: "begin-set" });
    for (const [index, depth] of [0.02, 0.55, 0.8, 0.7, 0.55, 0.49].entries()) {
      state = sessionReducer(state, { type: "pose-frame", frame: squatDepthFrame(4000 + index * 100, depth) });
    }

    expect(state.units).toHaveLength(0);
    expect(state.incompleteRepCount).toBe(1);
    expect(state.cues.at(-1)?.message).toContain("full squat depth");
  });

  it("starts the set rep count and buffer window after calibration", () => {
    let state = createInitialSession("squat");
    state = sessionReducer(state, { type: "camera-ready" });
    state = sessionReducer(state, { type: "begin-calibration" });

    const fullRepDepths = [0.02, 0.55, 0.8, 1, 0.8, 0.55, 0.49];
    for (let rep = 0; rep < 3; rep += 1) {
      for (const [index, depth] of fullRepDepths.entries()) {
        state = sessionReducer(state, { type: "pose-frame", frame: squatDepthFrame(rep * 1000 + index * 100, depth) });
      }
    }

    state = sessionReducer(state, { type: "begin-set" });
    expect(state.units).toHaveLength(0);
    expect(state.snapshot.validUnitCount).toBe(0);

    for (const [index, depth] of fullRepDepths.entries()) {
      state = sessionReducer(state, { type: "pose-frame", frame: squatDepthFrame(4000 + index * 100, depth) });
    }

    expect(state.units).toHaveLength(1);
    expect(state.snapshot.validUnitCount).toBe(1);
    expect(state.timeline).toHaveLength(1);
  });

  it("ends an active set immediately", () => {
    let state = createInitialSession("squat");
    state = sessionReducer(state, { type: "camera-ready" });
    state = sessionReducer(state, { type: "begin-calibration" });

    const fullRepDepths = [0.02, 0.55, 0.8, 1, 0.8, 0.55, 0.49];
    for (let rep = 0; rep < 3; rep += 1) {
      for (const [index, depth] of fullRepDepths.entries()) {
        state = sessionReducer(state, { type: "pose-frame", frame: squatDepthFrame(rep * 1000 + index * 100, depth) });
      }
    }

    state = sessionReducer(state, { type: "begin-set" });
    state = sessionReducer(state, { type: "end-set" });
    expect(state.phase).toBe("complete");
    expect(state.calibrationUnits).toHaveLength(3);
    expect(state.units).toHaveLength(0);
  });
});
