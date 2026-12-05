import { computeAdherence, QUALIFYING_HOURS } from "./adherence.js";
import { SYMPTOM_LABEL } from "./coach.js";
import type { Patient, Symptom } from "./types.js";

export type RiskLevel = "high" | "medium" | "low";

export interface RiskFactor {
  points: number;
  reason: string;
}

export interface Risk {
  score: number;
  level: RiskLevel;
  label: string;
  factors: RiskFactor[];
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  high: "Follow up",
  medium: "Watch",
  low: "On track",
};

const HOUR_MS = 3600_000;

/**
 * Transparent, rule-based dropout risk. Every point comes with a reason a
 * supplier can read. Illustrative weights, not a validated clinical model.
 */
export function computeRisk(p: Patient, now: Date = new Date()): Risk {
  const a = computeAdherence(p.nights);
  const factors: RiskFactor[] = [];
  const add = (points: number, reason: string) => factors.push({ points, reason });

  if (a.last7Avg < QUALIFYING_HOURS) add(25, `Averaging ${a.last7Avg} h a night this week (target 4+).`);
  else if (a.last7Avg < 5) add(8, `Use is close to the line: ${a.last7Avg} h a night this week.`);

  if (a.trend <= -1) add(15, `Use dropped ${Math.abs(a.trend)} h a night over the last 3 nights.`);

  const recent = p.checkins.slice(-3);
  const symptomCounts = new Map<Symptom, number>();
  for (const c of recent) for (const s of c.symptoms) if (s !== "none") symptomCounts.set(s, (symptomCounts.get(s) ?? 0) + 1);
  let symptomBudget = 30; // symptoms add at most 30 points in total
  for (const [s, n] of symptomCounts) {
    const per = s === "mask_leak" || s === "dry_mouth" ? 12 : 8;
    const pts = Math.min(symptomBudget, per * Math.min(n, 2));
    if (pts <= 0) break;
    symptomBudget -= pts;
    add(pts, `${SYMPTOM_LABEL[s]} reported ${n === 1 ? "once" : `${n} times`} in recent check-ins.`);
  }

  const last = p.checkins[p.checkins.length - 1];
  if (last && last.comfort <= 4) add(10, `Comfort score ${last.comfort}/10 at the last check-in.`);

  if (p.phase === "start" && !a.met) {
    if (!a.canStillMeet) add(30, "Can no longer reach 21 good nights in 30 before night 90.");
    else if (a.nightsLeftInTrial <= 30) add(15, `Only ${a.nightsLeftInTrial} nights left to meet the 90-day target.`);
  }

  if (p.phase === "optimize" && p.weightChangePct !== undefined && Math.abs(p.weightChangePct) >= 10) {
    add(20, `Weight changed ${Math.abs(p.weightChangePct)}%: the mask may no longer fit; clinician review may be due.`);
  }

  if (p.fitCheckRequest) add(15, "Patient asked for a fit check.");

  const lastAction = p.actions[p.actions.length - 1];
  if (lastAction && lastAction.type !== "reviewed" && now.getTime() - Date.parse(lastAction.at) < 72 * HOUR_MS) {
    add(-20, `Fix in progress: ${lastAction.label.toLowerCase()}.`);
  }

  const score = Math.max(0, Math.min(100, factors.reduce((s, f) => s + f.points, 0)));
  const level: RiskLevel = score >= 45 ? "high" : score >= 20 ? "medium" : "low";
  return { score, level, label: RISK_LABEL[level], factors };
}
