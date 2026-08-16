import { GoogleGenAI, Type } from "@google/genai";
import type { CoachInput, CoachReport } from "@/domain/coaching";
import { coachTextSchema } from "./coach-schema";

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING, description: "A concise, supportive headline about the set." },
    whatWentWell: { type: Type.STRING, description: "One grounded observation about what stayed consistent or what the user completed." },
    primaryChange: { type: Type.STRING, description: "The most important verified movement change, or that no sustained change was detected." },
    secondaryChange: { type: Type.STRING, nullable: true, description: "One additional verified movement change, or null." },
    nextSetFocus: { type: Type.STRING, description: "One actionable but non-medical focus for the next set." },
    shortAudioSummary: { type: Type.STRING, description: "A short spoken summary, no more than two sentences." },
  },
  required: ["headline", "whatWentWell", "primaryChange", "secondaryChange", "nextSetFocus", "shortAudioSummary"],
} as const;

function promptFor(input: CoachInput): string {
  return [
    "You are the post-set coach for ReForm, a wellness movement-awareness tool.",
    "Use only the verified structured measurements below. Do not invent values or observations.",
    "Compare the user only with their own fresh baseline.",
    "Do not diagnose injury or fatigue, predict injury, prescribe rehabilitation, or claim an exercise is medically safe or unsafe.",
    "Be concise, supportive, and specific. If a value is missing, treat it as unknown.",
    "Return only JSON matching the requested schema.",
    `Verified set data:\n${JSON.stringify(input)}`,
  ].join("\n\n");
}

export async function generateGeminiCoachReport(input: CoachInput): Promise<CoachReport> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: promptFor(input),
    config: { responseMimeType: "application/json", responseSchema, temperature: 0.2, maxOutputTokens: 450 },
  });
  const parsed = coachTextSchema.parse(JSON.parse(response.text ?? "{}"));
  return { ...parsed, source: "gemini" };
}
