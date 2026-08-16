import { NextResponse } from "next/server";
import type { CoachInput } from "@/domain/coaching";
import { fallbackCoach } from "@/coach/fallback-coach";
import { generateGeminiCoachReport } from "@/coach/gemini-coach-provider";
import { coachInputSchema } from "@/coach/coach-schema";
import { allowCoachRequest } from "@/coach/rate-limit";

export const runtime = "nodejs";
const MAX_PAYLOAD_BYTES = 64 * 1024;

function requestKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
}

export async function POST(request: Request) {
  if (!allowCoachRequest(requestKey(request))) {
    return NextResponse.json({ success: false, error: "Too many coaching requests. Please wait a moment." }, { status: 429 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ success: false, error: "Coaching summary is too large." }, { status: 413 });
  }

  try {
    const raw = await request.json() as unknown;
    const input = coachInputSchema.parse(raw) as CoachInput;
    const report = process.env.GEMINI_API_KEY
      ? await generateGeminiCoachReport(input).catch((error: unknown) => {
          console.error("Gemini coach request failed", error instanceof Error ? error.message : "unknown error");
          return fallbackCoach(input);
        })
      : fallbackCoach(input);
    return NextResponse.json({ success: true, data: report });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
    if (error && typeof error === "object" && "issues" in error) return NextResponse.json({ success: false, error: "Invalid coaching summary." }, { status: 400 });
    console.error("Coach route failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ success: false, error: "Unable to create a coaching report." }, { status: 500 });
  }
}
