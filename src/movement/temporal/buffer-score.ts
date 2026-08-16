import type { FeatureSpec } from "@/domain/metrics";
import type { BaselineProfile, BufferSnapshot, BufferState, MovementUnit } from "@/domain/session";
import type { SignalDrift } from "@/domain/metrics";
import { clamp, mean } from "@/movement/metric-utils";

const WINDOW_SIZE = 5;
const SUSTAINED_UNITS = 3;

function directionalDrift(delta: number, direction: FeatureSpec["direction"]): boolean {
  if (direction === "higher") return delta > 0;
  if (direction === "lower") return delta < 0;
  return Math.abs(delta) > 0;
}

function scoreForSignal(
  values: readonly number[],
  baseline: number,
  tolerance: number,
  direction: FeatureSpec["direction"],
): { magnitude: number; persistence: number; delta: number; sustained: boolean } {
  const normalized = values.map((value) => Math.abs(value - baseline) / Math.max(tolerance, 0.0001));
  const latest = values.at(-1) ?? baseline;
  const latestDelta = latest - baseline;
  const latestDirection = directionalDrift(latestDelta, direction);
  let trailing = 0;
  for (let index = normalized.length - 1; index >= 0; index -= 1) {
    const value = values[index];
    const delta = value - baseline;
    if (normalized[index] >= 1 && directionalDrift(delta, direction) && (direction === "absolute" || Math.sign(delta) === Math.sign(latestDelta))) trailing += 1;
    else break;
  }
  return {
    magnitude: clamp(mean(normalized), 0, 4),
    persistence: normalized.length === 0 ? 0 : trailing / normalized.length,
    delta: latestDelta,
    sustained: latestDirection && trailing >= SUSTAINED_UNITS,
  };
}

export interface BufferEvaluationOptions {
  readonly previousState?: BufferState;
  readonly trackingPaused?: boolean;
}

export function evaluateBuffer(
  units: readonly MovementUnit[],
  baseline: BaselineProfile,
  specs: readonly FeatureSpec[],
  options: BufferEvaluationOptions = {},
): BufferSnapshot {
  if (options.trackingPaused) {
    return { state: "tracking-paused", score: null, primarySignals: [], validUnitCount: units.length };
  }

  const validUnits = units.filter((unit) => unit.quality === "valid").slice(-WINDOW_SIZE);
  if (validUnits.length === 0) {
    return { state: "working", score: null, primarySignals: [], validUnitCount: 0 };
  }

  const signals: SignalDrift[] = specs.map((spec) => {
    const stats = baseline.featureStats[spec.id];
    const values = validUnits.map((unit) => unit.metrics[spec.id]).filter((value): value is number => typeof value === "number");
    if (!stats || values.length === 0) {
      return { featureId: spec.id, label: spec.label, delta: 0, magnitude: 0, persistence: 0, severity: 0, sustained: false };
    }
    const result = scoreForSignal(values, stats.median, stats.tolerance, spec.direction);
    const severity = clamp((Math.max(0, result.magnitude - 0.75) / 2) * 0.7 + result.persistence * 0.3, 0, 1);
    return { featureId: spec.id, label: spec.label, delta: result.delta, magnitude: result.magnitude, persistence: result.persistence, severity, sustained: result.sustained };
  }).sort((a, b) => b.severity - a.severity);

  const totalWeight = specs.reduce((sum, spec) => sum + spec.weight, 0);
  const weightedDrift = specs.reduce((sum, spec) => sum + (signals.find((signal) => signal.featureId === spec.id)?.severity ?? 0) * spec.weight, 0) / Math.max(totalWeight, 0.0001);
  const score = Math.round(100 * (1 - weightedDrift));
  const activeSignals = signals.filter((signal) => signal.severity > 0);
  const sustained = signals.filter((signal) => signal.sustained);
  let state: BufferState;
  if (activeSignals.length === 0 && score >= 85) state = "fully-loaded";
  else if (activeSignals.length === 1 && score >= 65) state = "correctable-drift";
  else if (score < 45 || (options.previousState === "buffering" && score < 55)) state = "reconnect";
  else if (sustained.length >= 2 || score < 65) state = "buffering";
  else state = "working";

  return {
    state,
    score: clamp(score, 0, 100),
    primarySignals: signals.filter((signal) => signal.severity > 0).slice(0, 3),
    validUnitCount: validUnits.length,
  };
}
