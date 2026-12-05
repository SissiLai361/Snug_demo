export type Symptom =
  | "dry_mouth"
  | "mask_leak"
  | "facial_pressure"
  | "claustrophobia"
  | "none";

export type SleepPosition = "side" | "back" | "stomach";
/** The four main CPAP mask styles. Each seals on a different part of the face. */
export type MaskType = "nasal_pillows" | "nasal" | "oronasal" | "total_face";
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
  /** Across the nostrils (alae): sizes nasal pillows. */
  noseWidthMm: number;
  /** Nose bridge (nasion) to the base of the nose (subnasale): sizes nasal masks. */
  noseHeightMm: number;
  /** Nose bridge to just below the lower lip: sizes oronasal (full-face) masks. */
  bridgeToLipMm: number;
  /** Top of forehead to chin: sizes total-face masks. */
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

export type FitRating = "Best match" | "Good option" | "Possible" | "Less suited";

/** How one mask style scores for this person, and its size. */
export interface StyleOption {
  maskType: MaskType;
  size: MaskSize;
  score: number;
  rating: FitRating;
  /** The measurement this style is sized from, in words. */
  sizedBy: string;
  notes: string[];
}

export interface FitRecommendation {
  maskType: MaskType;
  size: MaskSize;
  chinStrap: boolean;
  alternative: MaskType | null;
  reasons: string[];
  /** All four styles, best first. */
  options: StyleOption[];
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
