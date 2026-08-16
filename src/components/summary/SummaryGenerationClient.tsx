"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fallbackCoach } from "@/coach/fallback-coach";
import type { CoachReport } from "@/domain/coaching";
import { EXERCISES, getExerciseDefinition } from "@/domain/exercises";
import { PENDING_SUMMARY_STORAGE_KEY, type PendingSummary } from "@/domain/summary";
import { ReportView } from "@/components/report/ReportView";

type SummaryViewState = "loading" | "ready" | "missing";

function readPendingSummary(): PendingSummary | null {
  const raw = window.sessionStorage.getItem(PENDING_SUMMARY_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingSummary>;
    const validExercise = typeof parsed.exercise === "string" && EXERCISES.some((exercise) => exercise.id === parsed.exercise);
    if (!validExercise || !parsed.input || !Array.isArray(parsed.units) || !Array.isArray(parsed.timeline) || !Array.isArray(parsed.cues)) return null;
    return parsed as PendingSummary;
  } catch {
    return null;
  }
}

export function SummaryGenerationClient() {
  const router = useRouter();
  const startedRef = useRef(false);
  const [pending, setPending] = useState<PendingSummary | null>(null);
  const [report, setReport] = useState<CoachReport | null>(null);
  const [viewState, setViewState] = useState<SummaryViewState>("loading");

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const nextPending = readPendingSummary();
    if (!nextPending) {
      setViewState("missing");
      return;
    }
    const summary = nextPending;
    setPending(summary);

    async function generateSummary() {
      try {
        const response = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(summary.input),
        });
        const payload = await response.json() as { success?: boolean; data?: CoachReport };
        setReport(payload.success && payload.data ? payload.data : fallbackCoach(summary.input));
      } catch {
        setReport(fallbackCoach(summary.input));
      } finally {
        window.sessionStorage.removeItem(PENDING_SUMMARY_STORAGE_KEY);
        setViewState("ready");
      }
    }

    void generateSummary();
  }, []);

  if (viewState === "missing") {
    return (
      <main id="main-content" className="app-shell exercise-shell summary-missing-shell">
        <header className="topbar"><Link className="brand" href="/">Re<span>Form</span></Link></header>
        <section className="summary-missing" aria-labelledby="summary-missing-title">
          <p className="summary-loading-kicker">Summary unavailable</p>
          <h1 id="summary-missing-title">Return to your movement space.</h1>
          <p>There is no completed set waiting to summarize.</p>
          <Link className="button button-primary" href="/">Choose an exercise <ArrowLeft size={17} strokeWidth={1.5} aria-hidden="true" /></Link>
        </section>
      </main>
    );
  }

  if (viewState === "ready" && pending && report) {
    return (
      <main id="main-content" className="app-shell exercise-shell">
        <ReportView exercise={getExerciseDefinition(pending.exercise)} units={pending.units} incompleteRepCount={pending.incompleteRepCount} timeline={pending.timeline} cues={pending.cues} report={report} loading={false} onRestart={() => router.push(`/session?exercise=${pending.exercise}`)} />
      </main>
    );
  }

  return (
    <main id="main-content" className="app-shell exercise-shell summary-loading-shell">
      <header className="topbar"><Link className="brand" href="/">Re<span>Form</span></Link><div className="topbar-actions"><span className="privacy-chip">Local summary, no recording</span><Link className="icon-link" href="/" aria-label="Back to exercise selection"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" /></Link></div></header>
      <section className="summary-loading" aria-labelledby="summary-loading-title">
        <div className="summary-loading-visual" aria-hidden="true"><span className="summary-loading-ring" /><span className="summary-loading-ring summary-loading-ring-inner" /><span className="summary-loading-core" /></div>
        <p className="summary-loading-kicker">Set complete</p>
        <h1 id="summary-loading-title">Your reflection is taking shape.</h1>
        <p className="summary-loading-description">We are turning the verified movement signals from this set into one useful next focus.</p>
      </section>
      <div className="summary-loading-footer" role="status" aria-live="polite">
        <p>Generating your post-workout summary.</p>
        <p>Checking your movement against your fresh baseline.</p>
        <p>Usually takes a few seconds.</p>
      </div>
    </main>
  );
}
