import type { FeatureSpec, FeatureVector } from "@/domain/metrics";
import type { FrameSample } from "@/movement/segmentation/rep-segmenter";
import { clamp, mean, median } from "@/movement/metric-utils";

export function summarizeMetrics(
  frames: readonly FrameSample[],
  specs: readonly FeatureSpec[],
): FeatureVector {
  const values = Object.fromEntries(
    specs.map((spec) => {
      const series = frames.map((frame) => frame.metrics[spec.id]).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const value = spec.id === "range" ? Math.max(...series, 0) : median(series);
      return [spec.id, Number(value.toFixed(4))];
    }),
  );
  const stabilitySeries = frames.map((frame) => frame.metrics.stability).filter((value): value is number => typeof value === "number");
  if (stabilitySeries.length > 0) values.stability = Number(mean(stabilitySeries).toFixed(4));
  return values;
}

export function normalizeAngleRange(angle: number, fullRange = 90): number {
  return clamp((180 - angle) / fullRange, 0, 1);
}

export function percentDelta(a: number, b: number, scale = 1): number {
  return clamp(Math.abs(a - b) / scale, 0, 1);
}
