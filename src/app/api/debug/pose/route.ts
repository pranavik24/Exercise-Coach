import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const MAX_PAYLOAD_BYTES = 16 * 1024;
const poseDebugSchema = z.object({
  exercise: z.enum(["squat", "lunge", "lateral-raise"]),
  timestampMs: z.number().finite(),
  sessionPhase: z.string(),
  segmenterPhaseBefore: z.string(),
  segmenterPhaseAfter: z.string().nullable(),
  validRepCountBefore: z.number().int().nonnegative(),
  poseQuality: z.enum(["good", "degraded", "unusable"]),
  qualityScore: z.number().finite(),
  missingLandmarks: z.array(z.string()),
  sampleAccepted: z.boolean(),
  leftKneeAngleDeg: z.number().finite().nullable(),
  rightKneeAngleDeg: z.number().finite().nullable(),
  averageKneeAngleDeg: z.number().finite().nullable(),
  normalizedDepth: z.number().finite().nullable(),
  visibility: z.record(z.string(), z.number().finite()),
  completedRepCandidate: z.boolean(),
  decision: z.string(),
});

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ success: false, error: "Pose debug mode is only available in development." }, { status: 404 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ success: false, error: "Pose debug payload is too large." }, { status: 413 });
  }

  try {
    const parsed = poseDebugSchema.parse(await request.json());
    if (parsed.poseQuality === "unusable") return NextResponse.json({ success: true, skipped: true });
    console.log(`[pose-debug] ${JSON.stringify(parsed)}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
    if (error instanceof z.ZodError) return NextResponse.json({ success: false, error: "Invalid pose debug payload." }, { status: 400 });
    console.error("Pose debug route failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ success: false, error: "Unable to record pose debug data." }, { status: 500 });
  }
}
