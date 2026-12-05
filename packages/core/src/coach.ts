import { computeAdherence, NIGHTS_NEEDED, QUALIFYING_HOURS } from "./adherence.js";
import type { CheckIn, Patient, Symptom } from "./types.js";

export interface CoachReply {
  headline: string;
  message: string;
  tips: string[];
  /** Suggest the patient asks the supplier for a fit check. */
  suggestFitCheck: boolean;
  progress: string;
  safety: string;
}

export const SYMPTOM_LABEL: Record<Symptom, string> = {
  dry_mouth: "Dry mouth",
  mask_leak: "Mask leaked",
  facial_pressure: "Facial pressure",
  claustrophobia: "Felt closed in",
  none: "No discomfort",
};

const SAFETY =
  "Snug never changes your machine settings. If you have chest pain, trouble breathing or feel unwell, contact your doctor.";

function recentCount(checkins: CheckIn[], s: Symptom, last = 3): number {
  return checkins.slice(-last).filter((c) => c.symptoms.includes(s)).length;
}

/**
 * Rule-based Night Coach. Given today's check-in (already appended to the
 * patient) it returns one clear next step. Deterministic on purpose.
 */
export function coachReply(patient: Patient, checkin: CheckIn, lastHours: number): CoachReply {
  const a = computeAdherence(patient.nights);
  const s = new Set(checkin.symptoms);
  const tips: string[] = [];
  let headline = "Nice work last night.";
  let message = "No problems reported. Keep the same routine tonight.";
  let suggestFitCheck = false;

  if (s.has("mask_leak") && s.has("dry_mouth")) {
    headline = "Air is escaping, likely through your mouth.";
    message =
      "A leak plus a dry mouth usually means your mouth opens during sleep, especially on your side. That's a fit problem, not your fault.";
    tips.push("Try a soft chin strap tonight.", "Ask your supplier to check the mask type and size.");
    suggestFitCheck = true;
  } else if (s.has("mask_leak")) {
    headline = "Your mask leaked.";
    message = "Leaks usually mean the size or style is off, often when you turn onto your side.";
    tips.push("Re-seat the mask while lying in your sleep position.", "Don't overtighten: a good seal comes from fit, not pressure.");
    suggestFitCheck = true;
  } else if (s.has("dry_mouth")) {
    headline = "Dry mouth again?";
    message = "Dry mouth often means air escapes through your mouth. A chin strap or more humidity usually helps.";
    tips.push("Try a soft chin strap tonight.", "Ask your supplier how to use your humidifier.");
    suggestFitCheck = recentCount(patient.checkins, "dry_mouth") >= 2;
  } else if (s.has("facial_pressure")) {
    headline = "Pressure marks on your face.";
    message = "Loosen the straps a little. If marks stay, a different cushion size can help.";
    tips.push("Loosen each strap by one notch.");
    suggestFitCheck = checkin.comfort <= 4;
  } else if (s.has("claustrophobia")) {
    headline = "Feeling closed in is common at the start.";
    message = "Practise wearing the mask for 10 minutes while awake, reading or watching TV.";
    tips.push("Wear it awake for 10 minutes today.", "Nasal pillows cover much less of your face.");
    suggestFitCheck = recentCount(patient.checkins, "claustrophobia") >= 2;
  }

  if (lastHours < QUALIFYING_HOURS) {
    tips.push(`You used it ${lastHours} h last night. Aim for 4 or more.`);
  }
  if (checkin.comfort <= 3) suggestFitCheck = true;

  const progress = a.met
    ? "You've met the 90-day usage target. Keep going!"
    : `${a.bestWindowCount} of ${NIGHTS_NEEDED} good nights in your best 30-night stretch · ${a.nightsLeftInTrial} nights left in your first 90.`;

  return { headline, message, tips, suggestFitCheck, progress, safety: SAFETY };
}
