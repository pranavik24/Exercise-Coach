import type { ExerciseId } from "@/domain/exercises";
import type { PoseFrame } from "@/domain/pose";
import { landmarkMap } from "@/domain/pose";
import type { SessionState } from "@/session/session-reducer";
import { getAnalyzer } from "@/movement/analyzers";
import { angleDegrees, toPoint } from "@/movement/metric-utils";
import { DEFAULT_REP_SEGMENTER, stepRepSegmenter } from "@/movement/segmentation/rep-segmenter";

export interface PoseDebugPayload {
  readonly exercise: ExerciseId;
  readonly timestampMs: number;
  readonly sessionPhase: SessionState["phase"];
  readonly segmenterPhaseBefore: SessionState["segmenter"]["phase"];
  readonly segmenterPhaseAfter: SessionState["segmenter"]["phase"] | null;
  readonly validRepCountBefore: number;
  readonly poseQuality: PoseFrame["quality"]["status"];
  readonly qualityScore: number;
  readonly missingLandmarks: readonly string[];
  readonly sampleAccepted: boolean;
  readonly leftKneeAngleDeg: number | null;
  readonly rightKneeAngleDeg: number | null;
  readonly averageKneeAngleDeg: number | null;
  readonly normalizedDepth: number | null;
  readonly visibility: Readonly<Record<string, number>>;
  readonly completedRepCandidate: boolean;
  readonly decision: string;
}

export function shouldEmitPoseDebug(payload: PoseDebugPayload): boolean {
  return payload.poseQuality !== "unusable";
}

function rounded(value: number): number {
  return Number(value.toFixed(2));
}

function kneeAngles(frame: PoseFrame): Readonly<{ left: number | null; right: number | null; average: number | null }> {
  const map = landmarkMap(frame.landmarks);
  const leftHip = map.get("left_hip");
  const leftKnee = map.get("left_knee");
  const leftAnkle = map.get("left_ankle");
  const rightHip = map.get("right_hip");
  const rightKnee = map.get("right_knee");
  const rightAnkle = map.get("right_ankle");
  const left = leftHip && leftKnee && leftAnkle ? angleDegrees(toPoint(leftHip), toPoint(leftKnee), toPoint(leftAnkle)) : null;
  const right = rightHip && rightKnee && rightAnkle ? angleDegrees(toPoint(rightHip), toPoint(rightKnee), toPoint(rightAnkle)) : null;
  const available = [left, right].filter((value): value is number => value !== null);
  return { left, right, average: available.length > 0 ? available.reduce((sum, value) => sum + value, 0) / available.length : null };
}

function visibilityByLandmark(frame: PoseFrame): Readonly<Record<string, number>> {
  return Object.fromEntries(frame.landmarks.map((landmark) => [landmark.name, rounded(landmark.visibility)]));
}

function decisionFor(
  frame: PoseFrame,
  state: SessionState,
  signal: number | null,
  completedRepCandidate: boolean,
): string {
  if (state.phase === "setup") return "ignored: session is still in setup";
  if (frame.quality.status !== "good") {
    const missing = frame.quality.missingLandmarks.length > 0 ? ` missing=${frame.quality.missingLandmarks.join(",")}` : "";
    return `rejected: pose quality is ${frame.quality.status}.${missing}`;
  }
  if (signal === null) return "rejected: analyzer could not create a movement sample";
  if (completedRepCandidate) return "rep complete candidate";

  const phase = state.segmenter.phase;
  if (phase === "idle") return signal > DEFAULT_REP_SEGMENTER.startThreshold ? "descent started" : `waiting for descent; depth ${signal.toFixed(2)} <= ${DEFAULT_REP_SEGMENTER.startThreshold}`;
  if (phase === "descending") return signal >= DEFAULT_REP_SEGMENTER.bottomThreshold ? "bottom reached" : `descending; depth ${signal.toFixed(2)} < ${DEFAULT_REP_SEGMENTER.bottomThreshold}`;
  if (phase === "bottom") return signal < DEFAULT_REP_SEGMENTER.bottomThreshold ? "ascending started" : "holding bottom";
  return signal <= DEFAULT_REP_SEGMENTER.completionThreshold
    ? `standing return reached; checking ${DEFAULT_REP_SEGMENTER.minFrameCount} frames/${DEFAULT_REP_SEGMENTER.minDurationMs}ms minimum`
    : `ascending; depth ${signal.toFixed(2)} > completion ${DEFAULT_REP_SEGMENTER.completionThreshold}`;
}

export function createPoseDebugPayload(frame: PoseFrame, state: SessionState): PoseDebugPayload {
  const analyzer = getAnalyzer(frame.exercise);
  const sample = analyzer.toFrameSample(frame);
  const angles = kneeAngles(frame);
  const step = sample ? stepRepSegmenter(frame.exercise, state.segmenter, sample) : null;
  const signal = sample?.signal ?? null;
  const completedRepCandidate = step?.completedUnit != null;
  return {
    exercise: frame.exercise,
    timestampMs: frame.timestampMs,
    sessionPhase: state.phase,
    segmenterPhaseBefore: state.segmenter.phase,
    segmenterPhaseAfter: step?.state.phase ?? null,
    validRepCountBefore: state.phase === "calibrating" ? state.calibrationUnits.length : state.units.length,
    poseQuality: frame.quality.status,
    qualityScore: rounded(frame.quality.score),
    missingLandmarks: frame.quality.missingLandmarks,
    sampleAccepted: sample !== null,
    leftKneeAngleDeg: angles.left === null ? null : rounded(angles.left),
    rightKneeAngleDeg: angles.right === null ? null : rounded(angles.right),
    averageKneeAngleDeg: angles.average === null ? null : rounded(angles.average),
    normalizedDepth: signal === null ? null : rounded(signal),
    visibility: visibilityByLandmark(frame),
    completedRepCandidate,
    decision: decisionFor(frame, state, signal, completedRepCandidate),
  };
}
