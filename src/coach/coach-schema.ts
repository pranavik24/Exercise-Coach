import { z } from "zod";

const metricMap = z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,48}$/), z.number().finite().min(-1000).max(1000));

export const coachInputSchema = z.object({
  exercise: z.enum(["squat", "lunge", "lateral-raise"]),
  repCount: z.number().int().min(0).max(200),
  holdDurationMs: z.number().int().min(0).max(3600000).optional(),
  baseline: z.object({ metrics: metricMap, score: z.number().finite().min(0).max(100).nullable() }).strict(),
  endState: z.object({ metrics: metricMap, score: z.number().finite().min(0).max(100).nullable() }).strict(),
  driftEvents: z.array(z.object({ featureId: z.string().min(1).max(64), label: z.string().min(1).max(100), firstObservedUnit: z.number().int().min(1).max(200), severity: z.number().finite().min(0).max(1) }).strict()).max(10),
  cues: z.array(z.object({ type: z.string().min(1).max(40), message: z.string().min(1).max(180), outcome: z.enum(["unknown", "improved", "unchanged", "worsened"]) }).strict()).max(20),
}).strict();

export const coachTextSchema = z.object({
  headline: z.string().min(1).max(120),
  whatWentWell: z.string().min(1).max(320),
  primaryChange: z.string().min(1).max(320),
  secondaryChange: z.string().max(320).nullable(),
  nextSetFocus: z.string().min(1).max(240),
  shortAudioSummary: z.string().min(1).max(240),
}).strict();

export type CoachInputPayload = z.infer<typeof coachInputSchema>;
