import { describe, expect, it } from "vitest";
import type { CoachInput } from "@/domain/coaching";
import { fallbackCoach } from "@/coach/fallback-coach";
import { coachInputSchema } from "@/coach/coach-schema";

const input: CoachInput = {
  exercise: "squat",
  repCount: 12,
  baseline: { metrics: { range: 0.7, tempo: 1 }, score: 100 },
  endState: { metrics: { range: 0.55, tempo: 1.3 }, score: 68 },
  driftEvents: [{ featureId: "range", label: "Starting depth", firstObservedUnit: 9, severity: 0.6 }],
  cues: [{ type: "correction", message: "Maintain your starting range.", outcome: "unknown" }],
};

describe("Gemini coach boundary", () => {
  it("accepts verified metric summaries and rejects raw video fields", () => {
    expect(coachInputSchema.parse(input).exercise).toBe("squat");
    expect(() => coachInputSchema.parse({ ...input, video: "data:video" })).toThrow();
  });

  it("produces a grounded fallback report", () => {
    const report = fallbackCoach(input);
    expect(report.source).toBe("fallback");
    expect(report.primaryChange).toContain("rep 9");
    expect(report.primaryChange).not.toContain("injury");
  });

});
