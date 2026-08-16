"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SessionClient } from "@/components/live-session/SessionClient";
import type { ExerciseId } from "@/domain/exercises";

const validExercises = new Set<ExerciseId>(["squat", "lunge", "lateral-raise"]);

function SessionRoute() {
  const params = useSearchParams();
  const requested = params.get("exercise") as ExerciseId | null;
  const exercise = requested && validExercises.has(requested) ? requested : "squat";
  return <SessionClient exercise={exercise} debug={params.get("debug") === "1"} />;
}

export default function SessionPage() {
  return <Suspense fallback={<main id="main-content" className="app-shell loading-page"><p role="status">Preparing your movement space…</p></main>}><SessionRoute /></Suspense>;
}
