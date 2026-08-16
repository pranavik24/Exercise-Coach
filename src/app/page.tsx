import Image from "next/image";
import Link from "next/link";
import { EXERCISES } from "@/domain/exercises";

export default function HomePage() {
  return (
    <main id="main-content" className="distill-landing">
      <header className="distill-nav-wrap">
        <nav className="distill-nav" aria-label="Primary navigation">
          <Link className="distill-brand" href="/" aria-label="ReForm home">
            <span>Re<span>Form</span></span>
            <small>movement awareness</small>
          </Link>
          <Link className="distill-nav-cta" href="#choose-exercise">
            Start a set
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </header>

      <section className="distill-hero" aria-labelledby="hero-title">
        <div className="distill-hero-copy">
          <p className="distill-kicker">Personal movement awareness</p>
          <h1 id="hero-title">Notice the moment your movement changes.</h1>
          <p className="distill-hero-lede">ReForm compares your set with your own fresh baseline, then gives you one clear focus for the next set.</p>
          <Link className="distill-primary-cta" href="#choose-exercise">
            Choose an exercise
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="distill-hero-visual" aria-label="Examples of the ReForm live session and set readout">
          <figure className="distill-camera-frame">
            <Image
              src="/assets/camera-screen.png"
              alt="Live ReForm session showing a squat and a movement change notice"
              width={2354}
              height={1120}
              priority
              sizes="(max-width: 760px) 100vw, 62vw"
            />
            <figcaption>Live session</figcaption>
          </figure>
          <figure className="distill-score-frame">
            <Image
              src="/assets/form-score.png"
              alt="Form score chart showing movement change across six reps"
              width={1452}
              height={774}
              sizes="(max-width: 760px) 72vw, 28vw"
            />
          </figure>
        </div>
      </section>

      <section className="distill-approach" aria-labelledby="approach-title">
        <div className="distill-approach-intro">
          <h2 id="approach-title">A set, made easier to read.</h2>
          <p>No perfect form. No leaderboard. Just a clearer read on what changed and what to try next.</p>
        </div>
        <ol className="distill-steps">
          <li><span>01</span><div><strong>Calibrate</strong><p>Your first comfortable reps become your baseline.</p></div></li>
          <li><span>02</span><div><strong>Notice</strong><p>ReForm waits for a meaningful pattern in the set.</p></div></li>
          <li><span>03</span><div><strong>Adjust</strong><p>Take one useful cue into your next set.</p></div></li>
        </ol>
      </section>

      <section id="choose-exercise" className="distill-movements" aria-labelledby="movement-title">
        <div className="distill-section-heading">
          <h2 id="movement-title">Choose a movement.</h2>
          <p>Set up your camera with your full body in view. ReForm will learn your starting range as you move.</p>
        </div>
        <ul className="distill-movement-list">
          {EXERCISES.map((exercise) => (
            <li key={exercise.id}>
              <Link className="distill-movement-row" href={`/session?exercise=${exercise.id}`}>
                <strong>{exercise.name}</strong>
                <span>{exercise.description}</span>
                <b aria-hidden="true">↗</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="distill-footer">
        <span>Re<span>Form</span></span>
        <p>Private by default · wellness awareness, not medical advice.</p>
      </footer>
    </main>
  );
}
