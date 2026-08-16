import { describe, expect, it } from "vitest";
import type { FeatureSpec } from "@/domain/metrics";
import type { MovementUnit } from "@/domain/session";
import { assessPoseQuality } from "@/pose/pose-quality";
import { buildBaseline } from "@/movement/baseline/baseline";
import { chooseCue, INITIAL_CUE_STATE } from "@/movement/feedback/cue-engine";
import { evaluateBuffer } from "@/movement/temporal/buffer-score";
import { INITIAL_SEGMENTER_STATE, stepRepSegmenter, type FrameSample } from "@/movement/segmentation/rep-segmenter";

const specs: readonly FeatureSpec[] = [
  { id: "range", label: "Starting range", unit: "normalized", weight: 0.6, tolerance: 0.08, direction: "lower", userVisible: true },
  { id: "tempo", label: "Rep tempo", unit: "seconds", weight: 0.2, tolerance: 0.25, direction: "higher", userVisible: true },
  { id: "symmetry", label: "Balance", unit: "normalized", weight: 0.2, tolerance: 0.08, direction: "higher", userVisible: true },
];

function unit(index: number, metrics: Record<string, number>): MovementUnit {
  return {
    id: `unit-${index}`,
    exercise: "squat",
    startedAtMs: index * 1000,
    endedAtMs: index * 1000 + 700,
    frameCount: 10,
    metrics,
    quality: "valid",
  };
}

describe("baseline-relative movement analysis", () => {
  it("builds robust baseline statistics from valid units", () => {
    const baseline = buildBaseline("squat", [
      unit(0, { range: 0.7, tempo: 1, symmetry: 0.1 }),
      unit(1, { range: 0.72, tempo: 1.1, symmetry: 0.1 }),
      unit(2, { range: 0.68, tempo: 0.9, symmetry: 0.12 }),
    ], specs);

    expect(baseline?.sampleCount).toBe(3);
    expect(baseline?.featureStats.range.median).toBeCloseTo(0.7);
    expect(baseline?.featureStats.range.tolerance).toBeGreaterThanOrEqual(0.08);
  });

  it("waits for sustained single-signal drift before issuing corrective state", () => {
    const baseline = buildBaseline("squat", [
      unit(0, { range: 0.7, tempo: 1, symmetry: 0.1 }),
      unit(1, { range: 0.7, tempo: 1, symmetry: 0.1 }),
      unit(2, { range: 0.7, tempo: 1, symmetry: 0.1 }),
    ], specs)!;
    const result = evaluateBuffer([
      unit(3, { range: 0.6, tempo: 1, symmetry: 0.1 }),
      unit(4, { range: 0.6, tempo: 1, symmetry: 0.1 }),
      unit(5, { range: 0.6, tempo: 1, symmetry: 0.1 }),
    ], baseline, specs);

    expect(result.state).toBe("correctable-drift");
    expect(result.primarySignals[0]?.featureId).toBe("range");
    expect(result.score).toBeLessThan(100);
  });

  it("flags the first verified post-calibration bad rep for an immediate cue", () => {
    const baselineUnits = [
      unit(0, { range: 0.7, tempo: 1, symmetry: 0.1 }),
      unit(1, { range: 0.7, tempo: 1, symmetry: 0.1 }),
      unit(2, { range: 0.7, tempo: 1, symmetry: 0.1 }),
    ];
    const baseline = buildBaseline("squat", baselineUnits, specs)!;
    const result = evaluateBuffer([...baselineUnits, unit(3, { range: 0.35, tempo: 1, symmetry: 0.1 })], baseline, specs);

    expect(result.state).toBe("correctable-drift");
    expect(result.primarySignals[0]?.featureId).toBe("range");
  });

  it("escalates when several signals drift together", () => {
    const baseline = buildBaseline("squat", [unit(0, { range: 0.7, tempo: 1, symmetry: 0.1 })], specs)!;
    const result = evaluateBuffer([
      unit(1, { range: 0.35, tempo: 1.5, symmetry: 0.4 }),
      unit(2, { range: 0.35, tempo: 1.5, symmetry: 0.4 }),
      unit(3, { range: 0.35, tempo: 1.5, symmetry: 0.4 }),
    ], baseline, specs);

    expect(["buffering", "reconnect"]).toContain(result.state);
    expect(result.primarySignals.length).toBeGreaterThanOrEqual(2);
  });

  it("pauses scoring when tracking is unusable", () => {
    const baseline = buildBaseline("squat", [unit(0, { range: 0.7, tempo: 1, symmetry: 0.1 })], specs)!;
    const result = evaluateBuffer([unit(1, { range: 0.2, tempo: 2, symmetry: 0.8 })], baseline, specs, { trackingPaused: true });
    expect(result.state).toBe("tracking-paused");
    expect(result.score).toBeNull();
  });

});

describe("repetition segmentation", () => {
  it("emits a completed unit only after a full movement cycle", () => {
    const samples: FrameSample[] = [
      { timestampMs: 0, signal: 0.02, metrics: { range: 0.02 }, quality: "good" },
      { timestampMs: 100, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 200, signal: 0.92, metrics: { range: 0.92 }, quality: "good" },
      { timestampMs: 300, signal: 1, metrics: { range: 1 }, quality: "good" },
      { timestampMs: 400, signal: 0.75, metrics: { range: 0.75 }, quality: "good" },
      { timestampMs: 450, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 500, signal: 0.48, metrics: { range: 0.48 }, quality: "good" },
    ];
    let state = INITIAL_SEGMENTER_STATE;
    let completed = null;
    for (const sample of samples) {
      const step = stepRepSegmenter("squat", state, sample);
      state = step.state;
      completed = step.completedUnit ?? completed;
    }

    expect(completed?.quality).toBe("valid");
    expect(completed?.metrics.range).toBeCloseTo(1);
    expect(state.phase).toBe("idle");
  });

  it("accepts a slightly bent standing return when the squat cycle is otherwise complete", () => {
    const samples: FrameSample[] = [
      { timestampMs: 0, signal: 0.02, metrics: { range: 0.02 }, quality: "good" },
      { timestampMs: 100, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 200, signal: 1, metrics: { range: 1 }, quality: "good" },
      { timestampMs: 300, signal: 0.8, metrics: { range: 0.8 }, quality: "good" },
      { timestampMs: 400, signal: 0.65, metrics: { range: 0.65 }, quality: "good" },
      { timestampMs: 500, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 600, signal: 0.49, metrics: { range: 0.49 }, quality: "good" },
    ];
    let state = INITIAL_SEGMENTER_STATE;
    let completed = null;
    for (const sample of samples) {
      const step = stepRepSegmenter("squat", state, sample);
      state = step.state;
      completed = step.completedUnit ?? completed;
    }

    expect(completed?.quality).toBe("valid");
  });

  it("does not count a cycle that reaches 0.99 but does not reach the depth requirement", () => {
    const samples: FrameSample[] = [
      { timestampMs: 0, signal: 0.02, metrics: { range: 0.02 }, quality: "good" },
      { timestampMs: 100, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 200, signal: 0.99, metrics: { range: 0.99 }, quality: "good" },
      { timestampMs: 300, signal: 0.7, metrics: { range: 0.7 }, quality: "good" },
      { timestampMs: 400, signal: 0.5, metrics: { range: 0.5 }, quality: "good" },
      { timestampMs: 500, signal: 0.4, metrics: { range: 0.4 }, quality: "good" },
      { timestampMs: 600, signal: 0.4, metrics: { range: 0.4 }, quality: "good" },
    ];
    let state = INITIAL_SEGMENTER_STATE;
    let completed = null;
    for (const sample of samples) {
      const step = stepRepSegmenter("squat", state, sample);
      state = step.state;
      completed = step.completedUnit ?? completed;
    }

    expect(completed).toBeNull();
  });

  it("returns a discarded unit when a candidate returns before reaching full depth", () => {
    const samples: FrameSample[] = [
      { timestampMs: 0, signal: 0.02, metrics: { range: 0.02 }, quality: "good" },
      { timestampMs: 100, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 200, signal: 0.8, metrics: { range: 0.8 }, quality: "good" },
      { timestampMs: 300, signal: 0.7, metrics: { range: 0.7 }, quality: "good" },
      { timestampMs: 400, signal: 0.55, metrics: { range: 0.55 }, quality: "good" },
      { timestampMs: 500, signal: 0.49, metrics: { range: 0.49 }, quality: "good" },
    ];
    let state = INITIAL_SEGMENTER_STATE;
    let rejected = null;
    for (const sample of samples) {
      const step = stepRepSegmenter("squat", state, sample);
      state = step.state;
      rejected = step.rejectedUnit ?? rejected;
    }

    expect(rejected?.quality).toBe("discarded");
    expect(rejected?.metrics.range).toBeCloseTo(0.8);
    expect(state.phase).toBe("idle");
  });
});

describe("feedback", () => {
  it("rate-limits and deduplicates corrective cues", () => {
    const snapshot = {
      state: "correctable-drift" as const,
      score: 70,
      validUnitCount: 3,
      primarySignals: [{ featureId: "range", label: "Starting range", delta: -0.2, magnitude: 2, persistence: 1, severity: 0.7, sustained: true }],
    };
    const first = chooseCue(snapshot, INITIAL_CUE_STATE, 10000);
    const second = chooseCue(snapshot, first.state, 20000);
    expect(first.cue?.message).toContain("starting range");
    expect(second.cue).toBeNull();
  });
});

describe("pose quality", () => {
  it("reports missing required landmarks instead of pretending the pose is valid", () => {
    const quality = assessPoseQuality("squat", [
      { name: "left_hip", x: 0.4, y: 0.5, z: 0, visibility: 0.9 },
      { name: "right_hip", x: 0.6, y: 0.5, z: 0, visibility: 0.9 },
    ]);
    expect(quality.status).toBe("unusable");
    expect(quality.missingLandmarks.length).toBeGreaterThan(0);
  });

  it("keeps squat tracking usable when ankle confidence is lower than core-joint confidence", () => {
    const names = ["left_shoulder", "right_shoulder", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"] as const;
    const quality = assessPoseQuality("squat", names.map((name) => ({
      name,
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: name.includes("ankle") ? 0.35 : 0.95,
    })));

    expect(quality.status).toBe("good");
    expect(quality.missingLandmarks).toEqual([]);
  });

  it("does not reject a squat standing frame when ankles lower the overall average", () => {
    const names = ["left_shoulder", "right_shoulder", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"] as const;
    const quality = assessPoseQuality("squat", names.map((name) => ({
      name,
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: name.includes("ankle") ? 0.27 : name.includes("knee") ? 0.56 : name.includes("hip") ? 0.74 : 0.99,
    })));

    expect(quality.status).toBe("good");
    expect(quality.missingLandmarks).toEqual([]);
  });
});
