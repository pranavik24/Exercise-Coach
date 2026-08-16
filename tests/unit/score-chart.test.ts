import { describe, expect, it } from "vitest";
import type { BufferSnapshot } from "@/domain/session";
import { buildScoreGraphPoints, SCORE_GRAPH_HEIGHT, SCORE_GRAPH_WIDTH } from "@/components/report/ScoreLineGraph";

function snapshot(validUnitCount: number, score: number): BufferSnapshot {
  return {
    state: "fully-loaded",
    score,
    primarySignals: [],
    validUnitCount,
  };
}

describe("score line graph", () => {
  it("maps each rep to an evenly spaced point without changing the timeline", () => {
    const timeline = [snapshot(1, 100), snapshot(2, 84), snapshot(3, 62)];

    const points = buildScoreGraphPoints(timeline);

    expect(points).toHaveLength(3);
    expect(points.map((point) => point.rep)).toEqual([1, 2, 3]);
    expect(points.map((point) => point.score)).toEqual([100, 84, 62]);
    expect(points[0]?.x).toBe(0);
    expect(points[1]?.x).toBe(SCORE_GRAPH_WIDTH / 2);
    expect(points[2]?.x).toBe(SCORE_GRAPH_WIDTH);
    expect(points[0]?.y).toBe(0);
    expect(points[2]?.y).toBeCloseTo(SCORE_GRAPH_HEIGHT * 0.38);
    expect(timeline[1]?.score).toBe(84);
  });
});
