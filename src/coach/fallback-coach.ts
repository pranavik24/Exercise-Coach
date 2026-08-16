import type { CoachInput, CoachReport } from "@/domain/coaching";

export function fallbackCoach(input: CoachInput): CoachReport {
  const primary = input.driftEvents[0];
  const secondary = input.driftEvents[1];
  const reps = input.repCount === 1 ? "1 valid rep" : `${input.repCount} valid reps`;
  return {
    source: "fallback",
    headline: primary ? `${primary.label} is the clearest change.` : "Your starting movement stayed clear.",
    whatWentWell: `You gave ReForm ${reps} to compare against your fresh baseline.`,
    primaryChange: primary
      ? `${primary.label} began changing around rep ${primary.firstObservedUnit}. The signal was measured relative to your own baseline.`
      : "No sustained movement signal crossed the feedback threshold in this set.",
    secondaryChange: secondary ? `${secondary.label} also changed later in the set.` : null,
    nextSetFocus: primary ? `Notice your ${primary.label.toLowerCase().replace(/^starting\s+/i, "")} and try to return to it.` : "Keep the same comfortable movement that you established at the start.",
    shortAudioSummary: primary ? `${primary.label} was the clearest change. Focus on returning to your starting movement next set.` : "Your movement stayed close to your fresh baseline. Keep that starting movement next set.",
  };
}
