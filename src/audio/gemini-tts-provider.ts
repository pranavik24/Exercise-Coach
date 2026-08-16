import { GoogleGenAI } from "@google/genai";
import { pcmToWav } from "./pcm-wav";

const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const DEFAULT_TTS_VOICE = "Kore";

export function createTtsPrompt(text: string): string {
  return `Say in a warm, natural, concise coaching voice: ${text}`;
}

export async function generateGeminiSpeech(text: string): Promise<Uint8Array> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL,
    contents: [{ parts: [{ text: createTtsPrompt(text) }] }],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: process.env.GEMINI_TTS_VOICE || DEFAULT_TTS_VOICE },
        },
      },
    },
  });
  const data = response.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData?.data;
  if (!data) throw new Error("Gemini TTS returned no audio");
  return pcmToWav(Uint8Array.from(Buffer.from(data, "base64")));
}
