"use client";

import { useState } from "react";
import type { BufferSnapshot } from "@/domain/session";

export const SCORE_GRAPH_WIDTH = 560;
export const SCORE_GRAPH_HEIGHT = 180;
const SCORE_GRAPH_TOP = 18;
const SCORE_GRAPH_BOTTOM = SCORE_GRAPH_TOP + SCORE_GRAPH_HEIGHT;
const VIEWBOX_HEIGHT = SCORE_GRAPH_BOTTOM + 28;

export interface ScoreGraphPoint {
  readonly rep: number;
  readonly score: number | null;
  readonly state: BufferSnapshot["state"];
  readonly x: number;
  readonly y: number;
}

export function buildScoreGraphPoints(timeline: readonly BufferSnapshot[]): readonly ScoreGraphPoint[] {
  const lastIndex = Math.max(timeline.length - 1, 1);
  return timeline.map((snapshot, index) => {
    const score = snapshot.score === null ? null : Math.min(100, Math.max(0, snapshot.score));
    return {
      rep: snapshot.validUnitCount,
      score,
      state: snapshot.state,
      x: (index / lastIndex) * SCORE_GRAPH_WIDTH,
      y: score === null ? SCORE_GRAPH_HEIGHT : ((100 - score) / 100) * SCORE_GRAPH_HEIGHT,
    };
  });
}

function pointColor(state: BufferSnapshot["state"]): string {
  if (state === "correctable-drift" || state === "buffering") return "var(--amber)";
  if (state === "reconnect") return "var(--coral)";
  return "var(--teal)";
}

interface ScoreLineGraphProps {
  readonly timeline: readonly BufferSnapshot[];
}

export function ScoreLineGraph({ timeline }: ScoreLineGraphProps) {
  const [activePoint, setActivePoint] = useState<number | null>(null);
  const points = buildScoreGraphPoints(timeline);
  const plottedPoints = points.map((point) => `${point.x},${SCORE_GRAPH_TOP + point.y}`).join(" ");
  const selectedPoint = activePoint === null ? null : points[activePoint] ?? null;

  if (points.length === 0) {
    return <div className="score-chart score-chart-empty"><p className="muted">Complete a few valid reps to see the timeline.</p></div>;
  }

  return (
    <div className="score-chart score-line-graph" role="group" aria-label="Buffer Score line graph across the set">
      <div className="score-graph-canvas">
        <svg viewBox={`0 0 ${SCORE_GRAPH_WIDTH} ${VIEWBOX_HEIGHT}`} role="group" aria-label="Buffer Score changes across the set">
          <g className="score-graph-grid" aria-hidden="true">
            {[100, 75, 50, 25, 0].map((score) => {
              const y = SCORE_GRAPH_TOP + ((100 - score) / 100) * SCORE_GRAPH_HEIGHT;
              return <line key={score} x1="0" x2={SCORE_GRAPH_WIDTH} y1={y} y2={y} />;
            })}
          </g>
          <polyline className="score-graph-line" points={plottedPoints} aria-hidden="true" />
          <g className="score-graph-points">
            {points.map((point, index) => {
              const scoreLabel = point.score === null ? "not available" : `${point.score}`;
              return (
                <circle
                  className={`score-graph-point score-graph-point-${point.state}`}
                  cx={point.x}
                  cy={SCORE_GRAPH_TOP + point.y}
                  data-testid="score-point"
                  fill={pointColor(point.state)}
                  key={`${point.rep}-${index}`}
                  r={activePoint === index ? 7 : 5}
                  tabIndex={0}
                  role="img"
                  aria-label={`Rep ${point.rep}: Buffer Score ${scoreLabel}`}
                  onBlur={() => setActivePoint(null)}
                  onFocus={() => setActivePoint(index)}
                  onMouseEnter={() => setActivePoint(index)}
                  onMouseLeave={() => setActivePoint(null)}
                />
              );
            })}
          </g>
          <g className="score-graph-y-labels" aria-hidden="true">
            {[100, 50, 0].map((score) => {
              const y = SCORE_GRAPH_TOP + ((100 - score) / 100) * SCORE_GRAPH_HEIGHT + 4;
              return <text key={score} x="0" y={y}>{score}</text>;
            })}
          </g>
        </svg>
        {selectedPoint && (
          <div
            className="score-graph-tooltip"
            style={{ left: `${(selectedPoint.x / SCORE_GRAPH_WIDTH) * 100}%`, top: `${((SCORE_GRAPH_TOP + selectedPoint.y) / VIEWBOX_HEIGHT) * 100}%` }}
            role="status"
          >
            <strong>Rep {selectedPoint.rep}</strong>
            <span>{selectedPoint.score === null ? "Score not available" : `Buffer Score ${selectedPoint.score}`}</span>
          </div>
        )}
      </div>
      <div className="score-graph-x-labels" aria-hidden="true">
        <span>Start</span>
        <span>Rep {points.at(-1)?.rep}</span>
      </div>
      <p className="score-graph-hint">Hover or focus a point to inspect that rep.</p>
    </div>
  );
}
