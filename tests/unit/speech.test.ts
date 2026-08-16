import { describe, expect, it, vi } from "vitest";
import { pcmToWav } from "@/audio/pcm-wav";
import { repAnnouncement } from "@/audio/speech-text";
import { createTtsPrompt } from "@/audio/gemini-tts-provider";
import { speakRepCount } from "@/audio/speech-synthesizer";

describe("speech output", () => {
  it("formats singular and plural rep announcements", () => {
    expect(repAnnouncement(1)).toBe("Rep 1");
    expect(repAnnouncement(4)).toBe("Rep 4");
  });

  it("wraps Gemini PCM audio in a browser-playable WAV container", () => {
    const wav = pcmToWav(new Uint8Array([0, 1, 2, 3]));
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);

    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe("RIFF");
    expect(new TextDecoder().decode(wav.slice(8, 12))).toBe("WAVE");
    expect(view.getUint32(40, true)).toBe(4);
    expect(view.getUint32(24, true)).toBe(24000);
  });

  it("gives Gemini an explicit speech transcript instruction", () => {
    expect(createTtsPrompt("Rep 4")).toBe("Say in a warm, natural, concise coaching voice: Rep 4");
  });

  it("speaks rep counts locally without waiting for a network TTS request", () => {
    const speak = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response());
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      readonly text: string;
      constructor(text: string) {
        this.text = text;
      }
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel: vi.fn(), getVoices: vi.fn(() => []), speak },
    });

    speakRepCount(4);

    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0]?.[0].text).toBe("Rep 4");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
