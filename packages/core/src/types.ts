export type Symptom =
  | "dry_mouth"
  | "mask_leak"
  | "facial_pressure"
  | "claustrophobia"
  | "none";

export type SleepPosition = "side" | "back" | "stomach";
export type MaskType = "nasal_pillows" | "nasal" | "full_face";
export type MaskSize = "S" | "M" | "L";
export type Phase = "start" | "optimize";
/** Snug patient packages, as proposed on the Snug website. */
export type SnugPlan = "Discover" | "Start" | "Optimize" | "360";

/** One night of therapy. `night` is the therapy night number (1 = first night). */
export interface Night {
  night: number;
  hours: number;
}

export interface CheckIn {
  night: number;
  at: string;
  symptoms: Symptom[];
  /** 0 (awful) – 10 (great) */
  comfort: number;
}

export interface FitMeasurements {
  noseWidthMm: number;
  faceHeightMm: number;
  /** "camera" when measured by Snug Fit, "manual" when typed in. */
  source: "camera" | "manual";
}

export interface FitPreferences {
  sleepPosition: SleepPosition;
  concern: Symptom;
  /** True if the patient often wakes with an open mouth. */
  mouthBreather: boolean;
}

export interface FitRecommendation {
  maskType: MaskType;
  size: MaskSize;
  chinStrap: boolean;
  alternative: MaskType | null;
  reasons: string[];
}

export interface FitResult extends FitRecommendation {
  measurements: FitMeasurements;
  preferences: FitPreferences;
  at: string;
}

export type CareActionType =
  | "refit"
  | "chin_strap"
  | "humidifier_tips"
  | "call"
  | "reviewed";

export interface CareAction {
  id: string;
  type: CareActionType;
  label: string;
  at: string;
}

export interface FitCheckRequest {
  at: string;
  reason: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  phase: Phase;
  plan: SnugPlan;
  /** Therapy night the patient is on now (the next night to be recorded). */
  currentNight: number;
  sleepPosition: SleepPosition;
  currentMask: MaskType;
  /** For phase "optimize": recent weight change in percent (negative = loss). */
  weightChangePct?: number;
  nights: Night[];
  checkins: CheckIn[];
  fit: FitResult | null;
  actions: CareAction[];
  fitCheckRequest: FitCheckRequest | null;
  note: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  patientId: string;
  text: string;
}

export interface SnugState {
  version: number;
  patients: Record<string, Patient>;
  activity: ActivityEvent[];
}
