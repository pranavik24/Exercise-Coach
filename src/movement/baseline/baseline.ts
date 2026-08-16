import type { ExerciseId } from "@/domain/exercises";
import type { FeatureSpec, FeatureVector } from "@/domain/metrics";
import type { BaselineProfile, MovementUnit } from "@/domain/session";
import { median, medianAbsoluteDeviation } from "@/movement/metric-utils";

export function buildBaseline(
  exercise: ExerciseId,
  units: readonly MovementUnit[],
  specs: readonly FeatureSpec[],
): BaselineProfile | null {
  const validUnits = units.filter((unit) => unit.quality === "valid" && unit.exercise === exercise);
  if (validUnits.length === 0) return null;

  const featureStats = Object.fromEntries(
    specs.map((spec) => {
      const values = validUnits
        .map((unit) => unit.metrics[spec.id])
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const center = median(values);
      const mad = medianAbsoluteDeviation(values, center);
      return [spec.id, { median: center, mad, tolerance: Math.max(spec.tolerance, mad * 3) }];
    }),
  );

  return { exercise, sampleCount: validUnits.length, featureStats };
}

export function baselineDistance(
  baseline: BaselineProfile,
  metrics: FeatureVector,
  specs: readonly FeatureSpec[],
): number {
  const weighted = specs.reduce((total, spec) => {
    const current = metrics[spec.id];
    const stats = baseline.featureStats[spec.id];
    if (typeof current !== "number" || !stats) return total;
    return total + Math.min(4, Math.abs(current - stats.median) / Math.max(stats.tolerance, 0.0001)) * spec.weight;
  }, 0);
  const totalWeight = specs.reduce((sum, spec) => sum + spec.weight, 0);
  return totalWeight === 0 ? 0 : weighted / totalWeight;
}
