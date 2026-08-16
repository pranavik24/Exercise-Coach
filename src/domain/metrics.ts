export type FeatureDirection = "higher" | "lower" | "absolute";

export interface FeatureSpec {
  readonly id: string;
  readonly label: string;
  readonly unit: string;
  readonly weight: number;
  readonly tolerance: number;
  readonly direction: FeatureDirection;
  readonly userVisible: boolean;
}

export type FeatureVector = Readonly<Record<string, number>>;

export interface FeatureStats {
  readonly median: number;
  readonly mad: number;
  readonly tolerance: number;
}

export interface SignalDrift {
  readonly featureId: string;
  readonly label: string;
  readonly delta: number;
  readonly magnitude: number;
  readonly persistence: number;
  readonly severity: number;
  readonly sustained: boolean;
}
