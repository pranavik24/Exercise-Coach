import type { LandmarkName, PoseLandmark } from "@/domain/pose";

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export function toPoint(landmark: PoseLandmark): Point {
  return { x: landmark.x, y: landmark.y, z: landmark.z };
}

export function averagePoint(points: readonly Point[]): Point {
  if (points.length === 0) return { x: 0, y: 0, z: 0 };
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    z: points.reduce((sum, point) => sum + point.z, 0) / points.length,
  };
}

export function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

export function angleDegrees(a: Point, vertex: Point, c: Point): number {
  const ab = { x: a.x - vertex.x, y: a.y - vertex.y, z: a.z - vertex.z };
  const cb = { x: c.x - vertex.x, y: c.y - vertex.y, z: c.z - vertex.z };
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z;
  const magnitude = Math.sqrt(ab.x ** 2 + ab.y ** 2 + ab.z ** 2) * Math.sqrt(cb.x ** 2 + cb.y ** 2 + cb.z ** 2);
  if (magnitude === 0) return 180;
  return Math.acos(Math.max(-1, Math.min(1, dot / magnitude))) * (180 / Math.PI);
}

export function angleFromVertical(top: Point, bottom: Point): number {
  const dx = top.x - bottom.x;
  const dy = top.y - bottom.y;
  return Math.abs(Math.atan2(dx, -dy) * (180 / Math.PI));
}

export function normalize(value: number, scale: number): number {
  return scale > 0 ? value / scale : 0;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

export function medianAbsoluteDeviation(values: readonly number[], center = median(values)): number {
  return median(values.map((value) => Math.abs(value - center)));
}

export function getRequiredLandmarks(
  map: ReadonlyMap<LandmarkName, PoseLandmark>,
  names: readonly LandmarkName[],
): PoseLandmark[] | null {
  const landmarks = names.map((name) => map.get(name));
  return landmarks.every(Boolean) ? landmarks as PoseLandmark[] : null;
}
