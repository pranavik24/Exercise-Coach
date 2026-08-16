"use client";

import { useEffect, useRef, useState } from "react";
import type { ExerciseId } from "@/domain/exercises";
import { getExerciseDefinition } from "@/domain/exercises";
import type { LandmarkName, PoseFrame } from "@/domain/pose";
import { createMediaPipeEstimator } from "@/pose/mediapipe-estimator";
import type { PoseEstimator } from "@/pose/pose-estimator";

interface CameraViewProps {
  readonly exercise: ExerciseId;
  readonly onPoseFrame: (frame: PoseFrame) => void;
  readonly onReady: () => void;
  readonly onStatus: (message: string) => void;
}

const CONNECTIONS: readonly [LandmarkName, LandmarkName][] = [
  ["left_shoulder", "right_shoulder"], ["left_shoulder", "left_elbow"], ["left_elbow", "left_wrist"],
  ["right_shoulder", "right_elbow"], ["right_elbow", "right_wrist"], ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"], ["left_hip", "right_hip"], ["left_hip", "left_knee"],
  ["left_knee", "left_ankle"], ["right_hip", "right_knee"], ["right_knee", "right_ankle"],
];

export function CameraView({ exercise, onPoseFrame, onReady, onStatus }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const estimatorRef = useRef<PoseEstimator | null>(null);
  const frameRequestRef = useRef<number | null>(null);
  const lastInferenceRef = useRef(0);
  const lastGuidanceRef = useRef<string | null>(null);
  const [started, setStarted] = useState(false);
  const [trackingReady, setTrackingReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [framingMessage, setFramingMessage] = useState<string | null>(null);

  useEffect(() => () => {
    if (frameRequestRef.current !== null) cancelAnimationFrame(frameRequestRef.current);
    estimatorRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function loadTracking() {
    setLoading(true);
    setTrackingError(null);
    onStatus("Loading movement tracking…");
    try {
      estimatorRef.current = await createMediaPipeEstimator();
      setTrackingReady(true);
      onReady();
      onStatus("Camera ready. Keep your full movement in frame.");
      frameRequestRef.current = requestAnimationFrame(processFrame);
    } catch (error) {
      console.error("Movement tracking failed to load", error);
      const message = "Movement tracking could not load. Your camera is on, but scoring is paused. Check your connection and try again.";
      setTrackingError(message);
      onStatus(message);
    } finally {
      setLoading(false);
    }
  }

  async function startCamera() {
    if (started && !trackingReady) {
      await loadTracking();
      return;
    }
    setLoading(true);
    setCameraError(null);
    setTrackingError(null);
    onStatus("Requesting camera access…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is unavailable.");
      video.srcObject = stream;
      await video.play();
      setStarted(true);
      setLoading(false);
      await loadTracking();
    } catch (error) {
      const message = error instanceof DOMException && error.name === "NotAllowedError"
        ? "Camera access was denied. Allow camera access or use the visual demo mode."
        : error instanceof Error ? error.message : "The camera could not be started.";
      setCameraError(message);
      onStatus(message);
      setLoading(false);
    }
  }

  function processFrame(timestamp: number) {
    const video = videoRef.current;
    const estimator = estimatorRef.current;
    if (!video || !estimator || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      frameRequestRef.current = requestAnimationFrame(processFrame);
      return;
    }
    if (timestamp - lastInferenceRef.current >= 66) {
      lastInferenceRef.current = timestamp;
      try {
        const frame = estimator.estimate(video, timestamp, exercise);
        drawSkeleton(frame);
        onPoseFrame(frame);
        const guidance = getFramingGuidance(frame);
        if (guidance !== lastGuidanceRef.current) {
          lastGuidanceRef.current = guidance;
          setFramingMessage(guidance);
          onStatus(guidance ?? "Tracking is clear. Your full body is visible.");
        }
      } catch {
        onStatus("Tracking is temporarily unavailable. Pausing feedback until the camera is clear.");
      }
    }
    frameRequestRef.current = requestAnimationFrame(processFrame);
  }

  function getFramingGuidance(frame: PoseFrame): string | null {
    if (frame.quality.status === "good") return null;
    const missing = new Set(frame.quality.missingLandmarks);
    if (exercise === "lateral-raise") {
      const armMissing = ["left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist"].some((name) => missing.has(name as never));
      return armMissing ? "Move closer or angle the camera so both shoulders, elbows, and wrists are visible." : "Adjust your position until both arms are clearly visible.";
    }
    const lowerBodyMissing = ["left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"].some((name) => missing.has(name as never));
    const upperBodyMissing = ["left_shoulder", "right_shoulder", "left_hip", "right_hip"].some((name) => missing.has(name as never));
    if (lowerBodyMissing && upperBodyMissing) return "Move farther back and angle your camera so your entire body is visible.";
    if (lowerBodyMissing) return "Move farther back or tilt the camera down so your hips, knees, and ankles are visible.";
    if (upperBodyMissing) return "Angle the camera slightly or move it higher so your shoulders and hips are visible.";
    return "Adjust your position until your full movement is clearly visible.";
  }

  function drawSkeleton(frame: PoseFrame) {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, width, height);
    const points = new Map(frame.landmarks.map((landmark) => [landmark.name, { x: landmark.x * width, y: landmark.y * height, visibility: landmark.visibility }]));
    context.strokeStyle = frame.quality.status === "good" ? "#d8ff6e" : "#ffb86b";
    context.fillStyle = context.strokeStyle;
    context.lineWidth = Math.max(3, width / 300);
    for (const [from, to] of CONNECTIONS) {
      const fromPoint = points.get(from);
      const toPoint = points.get(to);
      if (!fromPoint || !toPoint || fromPoint.visibility < 0.45 || toPoint.visibility < 0.45) continue;
      context.beginPath();
      context.moveTo(fromPoint.x, fromPoint.y);
      context.lineTo(toPoint.x, toPoint.y);
      context.stroke();
    }
    for (const point of points.values()) {
      if (point.visibility < 0.45) continue;
      context.beginPath();
      context.arc(point.x, point.y, Math.max(4, width / 180), 0, Math.PI * 2);
      context.fill();
    }
  }

  const cameraHint = getExerciseDefinition(exercise).cameraHint;

  return (
    <div className="camera-shell" data-testid="camera-view">
      <div className={`camera-stage${started ? " camera-stage-live" : ""}`}>
        <video ref={videoRef} className="camera-video" muted playsInline aria-label="Live camera preview" aria-describedby="camera-caption" />
        <canvas ref={canvasRef} className="camera-overlay" aria-hidden="true" />
        {!started && (
          <div className="camera-placeholder">
            <p className="eyebrow">Camera stays on your device</p>
            <h2>See your movement, not a perfect body.</h2>
            <p>We use the camera to calculate landmarks locally. No video is recorded or uploaded.</p>
            <p className="camera-positioning"><strong>Set up first:</strong> {cameraHint} Leave a little space around your movement. If a joint disappears, move or angle the camera until the landmarks needed for this exercise are visible.</p>
            <button type="button" className="button button-primary" onClick={startCamera} disabled={loading}>
              {loading ? "Preparing camera…" : "Enable camera"}
            </button>
            {cameraError && <p className="error-text" role="alert">{cameraError}</p>}
          </div>
        )}
        {started && !trackingReady && !trackingError && <div className="camera-status-overlay" role="status">Loading movement tracking…</div>}
        {started && trackingError && <div className="camera-status-overlay camera-status-error" role="alert"><strong>Camera is on.</strong><span>{trackingError}</span><button type="button" className="button button-secondary" onClick={loadTracking} disabled={loading}>{loading ? "Retrying…" : "Retry tracking"}</button></div>}
        {started && trackingReady && framingMessage && <div className="camera-status-overlay camera-guidance-overlay" role="status"><strong>Framing check</strong><span>{framingMessage}</span></div>}
      </div>
      <p id="camera-caption" className="camera-caption" aria-live="polite">{cameraError ?? trackingError ?? (started ? trackingReady ? "Tracking preview" : "Camera is on" : "Camera preview will appear here")}</p>
    </div>
  );
}
