import type { CoachReport } from "@/domain/coaching";
import type { BufferSnapshot, CueEvent, MovementUnit } from "@/domain/session";
import type { ExerciseDefinition } from "@/domain/exercises";
import { speakCue } from "@/audio/speech-synthesizer";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ScoreLineGraph } from "./ScoreLineGraph";

interface ReportViewProps {
  readonly exercise: ExerciseDefinition;
  readonly units: readonly MovementUnit[];
  readonly incompleteRepCount: number;
  readonly timeline: readonly BufferSnapshot[];
  readonly cues: readonly CueEvent[];
  readonly report: CoachReport | null;
  readonly loading: boolean;
  readonly onRestart: () => void;
}

export function ReportView({ exercise, units, incompleteRepCount, timeline, cues, report, loading, onRestart }: ReportViewProps) {
  const lowestScore = timeline.reduce<number | null>((lowest, snapshot) => snapshot.score === null ? lowest : lowest === null ? snapshot.score : Math.min(lowest, snapshot.score), null);
  return (
    <section className="report-view" aria-labelledby="report-title">
      <header className="topbar report-topbar"><Link className="brand" href="/">Re<span>Form</span></Link><div className="topbar-actions"><span className="privacy-chip">Personal movement summary</span><Link className="icon-link" href="/" aria-label="Back to exercise selection"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" /></Link></div></header>
      <div className="report-hero">
        <div>
          <p className="report-kicker">Set complete / {exercise.name}</p>
          <h1 id="report-title">Set reflection</h1>
          <p className="lede">See how this set changed from your fresh baseline.</p>
        </div>
        <div className="report-score" role="group" aria-label={lowestScore === null ? "No score available" : `Lowest Buffer Score ${lowestScore}`}>
          <span className="report-score-label">Lowest Buffer Score</span>
          <strong>{lowestScore ?? "Not available"}</strong>
          <span className="report-score-note">Compared with your fresh start</span>
        </div>
      </div>

      <div className="report-grid">
        <article className="report-card report-chart-card">
          <div className="card-heading"><div><h2>Buffer Score</h2><p className="card-subtitle">Change across this set</p></div><span className="report-count">{units.length} valid {units.length === 1 ? "rep" : "reps"}</span></div>
          <ScoreLineGraph timeline={timeline} />
          <div className="legend" role="group" aria-label="Buffer states"><span><i className="legend-dot loaded" aria-hidden="true" />Fully Loaded</span><span><i className="legend-dot working" aria-hidden="true" />Working</span><span><i className="legend-dot drift" aria-hidden="true" />Drift</span></div>
        </article>

        <article className="report-card coach-card">
          <p className="report-card-label">{report?.source === "gemini" ? "Gemini coach" : "Set notes"}</p>
          {loading && <div className="loading-block" role="status" aria-live="polite"><span className="loading-kicker">Preparing your reflection</span><span className="loading-skeleton" aria-hidden="true"><i /><i /><i /></span><p>Turning verified movement data into a short reflection.</p></div>}
          {!loading && report && <>
            <h2>{report.headline}</h2>
            <p className="coach-highlight">{report.whatWentWell}</p>
            <div className="coach-section"><span className="section-label">Primary change</span><p>{report.primaryChange}</p></div>
            {report.secondaryChange && <div className="coach-section"><span className="section-label">Also noticed</span><p>{report.secondaryChange}</p></div>}
            <div className="next-focus"><span className="section-label">Next-set focus</span><p>{report.nextSetFocus}</p></div>
            <button type="button" className="text-button" onClick={() => speakCue(report.shortAudioSummary)}><span>Hear the summary</span><span className="text-button-icon" aria-hidden="true">→</span></button>
            {report.source === "fallback" && <p className="muted small">Gemini is unavailable, so this reflection uses the verified movement summary.</p>}
          </>}
        </article>
      </div>

      <div className="report-footer">
        <p><strong>{cues.length}</strong> live {cues.length === 1 ? "cue" : "cues"} delivered. {incompleteRepCount > 0 && `${incompleteRepCount} partial ${incompleteRepCount === 1 ? "rep" : "reps"} not counted. `}Your report is based on movement metrics, not video.</p>
        <button type="button" className="button button-primary" onClick={onRestart}>Start another set</button>
      </div>
    </section>
  );
}
