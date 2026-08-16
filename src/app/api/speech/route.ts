import { NextResponse } from "next/server";
import { z } from "zod";
import { generateGeminiSpeech } from "@/audio/gemini-tts-provider";
import { allowSpeechRequest } from "@/audio/speech-rate-limit";

export const runtime = "nodejs";

const MAX_PAYLOAD_BYTES = 8 * 1024;
const speechSchema = z.object({ text: z.string().trim().min(1).max(180) }).strict();

function requestKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
}

export async function POST(request: Request) {
  if (!allowSpeechRequest(requestKey(request))) {
    return NextResponse.json({ success: false, error: "Too many speech requests. Please wait a moment." }, { status: 429 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ success: false, error: "Speech text is too large." }, { status: 413 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ success: false, error: "Gemini speech is not configured." }, { status: 503 });
  }

  try {
    const { text } = speechSchema.parse(await request.json());
    const wav = await generateGeminiSpeech(text);
    return new NextResponse(wav as BodyInit, {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
    if (error instanceof z.ZodError) return NextResponse.json({ success: false, error: "Invalid speech text." }, { status: 400 });
    console.error("Speech route failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ success: false, error: "Unable to generate speech." }, { status: 502 });
  }
}
