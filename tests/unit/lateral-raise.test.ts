import { describe, expect, it } from "vitest";
import type { PoseFrame } from "@/domain/pose";
import { lateralRaiseAnalyzer } from "@/movement/analyzers/lateral-raise-analyzer";

function lateralRaiseFrame(timestampMs: number, elevation: number): PoseFrame {
  const shoulderY = 0.35;
  const elbowY = shoulderY + (1 - elevation) * 0.25;
  return {
    timestampMs,
    exercise: "lateral-raise",
    landmarks: [
      { name: "left_shoulder", x: 0.4, y: shoulderY, z: 0, visibility: 0.95 },
      { name: "right_shoulder", x: 0.6, y: shoulderY, z: 0, visibility: 0.95 },
      { name: "left_elbow", x: 0.4 - elevation * 0.2, y: elbowY, z: 0, visibility: 0.95 },
      { name: "right_elbow", x: 0.6 + elevation * 0.2, y: elbowY, z: 0, visibility: 0.95 },
      { name: "left_wrist", x: 0.38 - elevation * 0.2, y: elbowY, z: 0, visibility: 0.95 },
      { name: "right_wrist", x: 0.62 + elevation * 0.2, y: elbowY, z: 0, visibility: 0.95 },
    ],
    quality: { status: "good", score: 0.95, missingLandmarks: [], reasons: [] },
  };
}

describe("lateral raise analyzer", () => {
  it("maps arms down to zero and arms at shoulder height to full range", () => {
    const down = lateralRaiseAnalyzer.toFrameSample(lateralRaiseFrame(0, 0));
    const raised = lateralRaiseAnalyzer.toFrameSample(lateralRaiseFrame(100, 1));

    expect(down?.signal).toBeCloseTo(0);
    expect(raised?.signal).toBeCloseTo(1);
    expect(raised?.metrics.range).toBeCloseTo(1);
  });
});
