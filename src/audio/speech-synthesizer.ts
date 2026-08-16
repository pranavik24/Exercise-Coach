import { repAnnouncement } from "./speech-text";

let speechQueue: readonly string[] = [];
let processingQueue = false;
let geminiSpeechUnavailable = false;

function fallbackSpeak(message: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  const voices = window.speechSynthesis.getVoices();
  utterance.voice = voices.find((voice) => /Samantha|Ava|Google US English|Microsoft.*Online/i.test(voice.name)) ?? null;
  utterance.rate = 0.92;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

async function playGeminiSpeech(message: string): Promise<boolean> {
  if (typeof window === "undefined" || geminiSpeechUnavailable) return false;
  try {
    const response = await fetch("/api/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message }),
    });
    if (!response.ok) {
      if (response.status === 404 || response.status === 503) geminiSpeechUnavailable = true;
      return false;
    }
    const url = URL.createObjectURL(await response.blob());
    try {
      const audio = new Audio(url);
      await new Promise<void>((resolve, reject) => {
        audio.addEventListener("ended", () => resolve(), { once: true });
        audio.addEventListener("error", () => reject(new Error("Audio playback failed")), { once: true });
        void audio.play().catch(reject);
      });
      return true;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return false;
  }
}

async function processSpeechQueue(): Promise<void> {
  if (processingQueue || speechQueue.length === 0) return;
  processingQueue = true;
  const [message] = speechQueue;
  speechQueue = speechQueue.slice(1);
  try {
    if (!(await playGeminiSpeech(message))) fallbackSpeak(message);
  } finally {
    processingQueue = false;
    void processSpeechQueue();
  }
}

function enqueueSpeech(message: string): void {
  if (typeof window === "undefined") return;
  speechQueue = [...speechQueue, message];
  void processSpeechQueue();
}

export function speakCue(message: string): void {
  enqueueSpeech(message);
}

export function speakRepCount(count: number): void {
  // Rep counts are part of the live movement loop. Keep them local so a
  // Gemini TTS round trip can never make the announcement arrive late.
  fallbackSpeak(repAnnouncement(count));
}
