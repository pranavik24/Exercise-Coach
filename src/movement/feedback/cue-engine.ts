import type { BufferSnapshot, CueEvent } from "@/domain/session";

export interface CueEngineState {
  readonly lastIssuedAtMs: number | null;
  readonly lastFeatureIds: readonly string[];
  readonly lastUnitCount: number;
}

export interface CueDecision {
  readonly state: CueEngineState;
  readonly cue: CueEvent | null;
}

export const INITIAL_CUE_STATE: CueEngineState = {
  lastIssuedAtMs: null,
  lastFeatureIds: [],
  lastUnitCount: 0,
};

function cueMessage(snapshot: BufferSnapshot): Pick<CueEvent, "type" | "message" | "featureIds"> | null {
  if (snapshot.state === "correctable-drift" && snapshot.primarySignals[0]) {
    const signal = snapshot.primarySignals[0];
    return {
      type: "correction",
      featureIds: [signal.featureId],
      message: correctionMessage(signal.featureId),
    };
  }
  if (snapshot.state === "reconnect") {
    return {
      type: "reset",
      featureIds: snapshot.primarySignals.slice(0, 2).map((signal) => signal.featureId),
      message: "Your movement has changed across several reps. Take a short reset.",
    };
  }
  return null;
}

function correctionMessage(featureId: string): string {
  if (featureId === "range") return "Maintain your starting range.";
  if (featureId === "symmetry" || featureId === "sideDifference") return "Keep both sides more even.";
  if (featureId === "alignment" || featureId === "torsoInclination") return "Try to keep your torso aligned.";
  if (featureId === "tempo") return "Keep your starting tempo.";
  return "Return to the movement you started with.";
}

export function chooseCue(
  snapshot: BufferSnapshot,
  current: CueEngineState,
  timestampMs: number,
  cooldownMs = 8000,
  minimumUnitsBetween = 3,
): CueDecision {
  const message = cueMessage(snapshot);
  if (!message) return { state: { ...current, lastUnitCount: snapshot.validUnitCount }, cue: null };
  const inCooldown = current.lastIssuedAtMs !== null && timestampMs - current.lastIssuedAtMs < cooldownMs;
  const tooSoon = snapshot.validUnitCount - current.lastUnitCount < minimumUnitsBetween;
  const sameFeature = message.featureIds.some((featureId) => current.lastFeatureIds.includes(featureId));
  if (inCooldown || tooSoon || (sameFeature && snapshot.state === "correctable-drift")) {
    return { state: { ...current, lastUnitCount: snapshot.validUnitCount }, cue: null };
  }
  const cue: CueEvent = {
    id: `cue-${timestampMs}`,
    type: message.type,
    message: message.message,
    featureIds: message.featureIds,
    timestampMs,
  };
  return {
    state: { lastIssuedAtMs: timestampMs, lastFeatureIds: message.featureIds, lastUnitCount: snapshot.validUnitCount },
    cue,
  };
}
