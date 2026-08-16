import type { ExerciseId } from "@/domain/exercises";
import type { ExerciseAnalyzer } from "./analyzer-types";
import { lungeAnalyzer } from "./lunge-analyzer";
import { lateralRaiseAnalyzer } from "./lateral-raise-analyzer";
import { squatAnalyzer } from "./squat-analyzer";

const ANALYZERS: Readonly<Record<ExerciseId, ExerciseAnalyzer>> = {
  squat: squatAnalyzer,
  lunge: lungeAnalyzer,
  "lateral-raise": lateralRaiseAnalyzer,
};

export function getAnalyzer(exercise: ExerciseId): ExerciseAnalyzer {
  return ANALYZERS[exercise];
}

export { lateralRaiseAnalyzer, lungeAnalyzer, squatAnalyzer };
export type { ExerciseAnalyzer } from "./analyzer-types";
