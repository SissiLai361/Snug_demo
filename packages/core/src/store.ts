import { coachReply, SYMPTOM_LABEL, type CoachReply } from "./coach.js";
import { MASK_LABEL, recommendMask } from "./maskFit.js";
import type {
  CareActionType,
  FitMeasurements,
  FitPreferences,
  FitResult,
  Patient,
  SnugState,
  Symptom,
} from "./types.js";

/**
 * Pure state updates shared by the server and the browser-only fallback.
 * Each returns a new state; nothing is mutated in place.
 */
export const ACTION_LABEL: Record<CareActionType, string> = {
  refit: "Mask refit scheduled",
  chin_strap: "Chin strap shipped",
  humidifier_tips: "Humidifier tips sent",
  call: "Support call booked",
  reviewed: "Marked reviewed",
};

let counter = 0;
const id = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function withPatient(
  state: SnugState,
  patientId: string,
  update: (p: Patient) => Patient,
  activity: string,
  now: Date,
): SnugState {
  const p = state.patients[patientId];
  if (!p) throw new Error(`Unknown patient: ${patientId}`);
  return {
    version: state.version + 1,
    patients: { ...state.patients, [patientId]: update(p) },
    activity: [
      { id: id(), at: now.toISOString(), patientId, text: `${p.name}: ${activity}` },
      ...state.activity,
    ].slice(0, 30),
  };
}

export interface CheckInInput {
  hours: number;
  symptoms: Symptom[];
  comfort: number;
}

/** Records last night's use and the morning check-in, and returns the coach's reply. */
export function submitCheckIn(
  state: SnugState,
  patientId: string,
  input: CheckInInput,
  now: Date = new Date(),
): { state: SnugState; reply: CoachReply } {
  const hours = Math.max(0, Math.min(12, Math.round(input.hours * 10) / 10));
  const comfort = Math.max(0, Math.min(10, Math.round(input.comfort)));
  const symptoms: Symptom[] = input.symptoms.length ? input.symptoms : ["none"];
  const p0 = state.patients[patientId];
  if (!p0) throw new Error(`Unknown patient: ${patientId}`);
  const checkin = { night: p0.currentNight, at: now.toISOString(), symptoms, comfort };
  const updated: Patient = {
    ...p0,
    currentNight: p0.currentNight + 1,
    nights: [...p0.nights, { night: p0.currentNight, hours }],
    checkins: [...p0.checkins, checkin],
  };
  const reply = coachReply(updated, checkin, hours);
  const text = `checked in after night ${p0.currentNight}: ${hours} h, ${symptoms
    .map((s) => SYMPTOM_LABEL[s].toLowerCase())
    .join(", ")}, comfort ${comfort}/10`;
  const next = withPatient(state, patientId, () => updated, text, now);
  return { state: next, reply };
}

export function requestFitCheck(
  state: SnugState,
  patientId: string,
  reason: string,
  now: Date = new Date(),
): SnugState {
  return withPatient(
    state,
    patientId,
    (p) => ({ ...p, fitCheckRequest: { at: now.toISOString(), reason } }),
    `asked for a fit check (${reason})`,
    now,
  );
}

export function saveFit(
  state: SnugState,
  patientId: string,
  measurements: FitMeasurements,
  preferences: FitPreferences,
  now: Date = new Date(),
): { state: SnugState; fit: FitResult } {
  const rec = recommendMask(measurements, preferences);
  const fit: FitResult = { ...rec, measurements, preferences, at: now.toISOString() };
  const next = withPatient(
    state,
    patientId,
    (p) => ({ ...p, fit, sleepPosition: preferences.sleepPosition }),
    `completed Snug Fit: ${MASK_LABEL[rec.maskType].toLowerCase()}, size ${rec.size}${
      rec.chinStrap ? " + chin strap" : ""
    }`,
    now,
  );
  return { state: next, fit };
}

export function careAction(
  state: SnugState,
  patientId: string,
  type: CareActionType,
  now: Date = new Date(),
): SnugState {
  const label = ACTION_LABEL[type];
  return withPatient(
    state,
    patientId,
    (p) => ({
      ...p,
      actions: [...p.actions, { id: id(), type, label, at: now.toISOString() }],
      fitCheckRequest: type === "reviewed" ? p.fitCheckRequest : null,
    }),
    `supplier: ${label.toLowerCase()}`,
    now,
  );
}
