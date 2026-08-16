export type ExerciseId = "squat" | "lunge" | "lateral-raise";

export interface ExerciseDefinition {
  readonly id: ExerciseId;
  readonly name: string;
  readonly description: string;
  readonly cameraHint: string;
  readonly isStretch: boolean;
}

export const EXERCISES: readonly ExerciseDefinition[] = [
  {
    id: "squat",
    name: "Squat",
    description: "Notice changes in depth, tempo, and torso control.",
    cameraHint: "Use a slight three-quarter or side view so your hip, knee, and ankle alignment is easy to read; keep both legs visible.",
    isStretch: false,
  },
  {
    id: "lunge",
    name: "Lunge",
    description: "Compare depth, balance, and left/right consistency.",
    cameraHint: "Use a front or slight three-quarter view with both legs visible.",
    isStretch: false,
  },
  {
    id: "lateral-raise",
    name: "Lateral Arm Raise",
    description: "Compare shoulder height, tempo, and left/right symmetry.",
    cameraHint: "Face the camera with your shoulders, elbows, and wrists visible; raise both arms to shoulder height.",
    isStretch: false,
  },
];

export function getExerciseDefinition(exercise: ExerciseId): ExerciseDefinition {
  const definition = EXERCISES.find((item) => item.id === exercise);
  if (!definition) {
    throw new Error(`Unsupported exercise: ${exercise}`);
  }
  return definition;
}
