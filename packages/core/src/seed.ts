import type { Night, Patient, SnugState } from "./types.js";

/** Fictional demo patients, based on the team's patient cases. */
const nights = (hours: number[], firstNight = 1): Night[] =>
  hours.map((h, i) => ({ night: firstNight + i, hours: h }));

const daysAgo = (d: number, base: Date) => new Date(base.getTime() - d * 86_400_000).toISOString();

export function seedState(now: Date = new Date()): SnugState {
  const mike: Patient = {
    id: "mike",
    name: "Mike",
    age: 53,
    phase: "start",
    plan: "Start",
    currentNight: 9,
    sleepPosition: "side",
    currentMask: "nasal",
    nights: nights([5.2, 5.0, 4.7, 4.6, 3.8, 4.4, 4.2, 4.0]),
    checkins: [{ night: 5, at: daysAgo(4, now), symptoms: ["dry_mouth"], comfort: 6 }],
    fit: null,
    actions: [],
    fitCheckRequest: null,
    note: "Newly diagnosed, severe OSA. Side sleeper. Prefers non-surgical treatment.",
  };

  const sarah: Patient = {
    id: "sarah",
    name: "Sarah",
    age: 47,
    phase: "optimize",
    plan: "Optimize",
    currentNight: 731,
    sleepPosition: "back",
    currentMask: "full_face",
    weightChangePct: -15,
    nights: nights([6.8, 6.5, 6.9, 6.4, 6.1, 6.6, 6.2, 5.8, 5.4, 5.6, 5.0, 4.8, 4.9, 4.4], 717),
    checkins: [
      { night: 726, at: daysAgo(5, now), symptoms: ["mask_leak"], comfort: 6 },
      { night: 729, at: daysAgo(2, now), symptoms: ["mask_leak", "facial_pressure"], comfort: 5 },
    ],
    fit: null,
    actions: [],
    fitCheckRequest: null,
    note: "Two years on APAP. Lost 15% of body weight on clinician-supervised GLP-1 treatment.",
  };

  const ana: Patient = {
    id: "ana",
    name: "Ana",
    age: 61,
    phase: "start",
    plan: "Start",
    currentNight: 41,
    sleepPosition: "back",
    currentMask: "nasal_pillows",
    nights: nights(Array.from({ length: 40 }, (_, i) => [6.4, 6.9, 7.1, 5.8, 6.6][i % 5])),
    checkins: [{ night: 38, at: daysAgo(3, now), symptoms: ["none"], comfort: 9 }],
    fit: null,
    actions: [],
    fitCheckRequest: null,
    note: "Met the 90-day target early. Routine follow-up only.",
  };

  const luis: Patient = {
    id: "luis",
    name: "Luis",
    age: 44,
    phase: "start",
    plan: "Start",
    currentNight: 64,
    sleepPosition: "stomach",
    currentMask: "nasal",
    nights: nights(
      Array.from({ length: 63 }, (_, i) => [4.6, 3.1, 4.9, 2.8, 4.2, 5.0, 3.4][i % 7]),
    ),
    checkins: [{ night: 60, at: daysAgo(4, now), symptoms: ["claustrophobia"], comfort: 5 }],
    fit: null,
    actions: [],
    fitCheckRequest: null,
    note: "Irregular use on work nights. Stomach sleeper.",
  };

  return {
    version: 1,
    patients: { mike, sarah, ana, luis },
    activity: [],
  };
}
