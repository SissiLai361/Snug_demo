import type { Night } from "./types.js";

/**
 * Medicare's PAP adherence rule (simplified for the demo):
 * use of 4+ hours on at least 70% of nights (21 of 30) in any 30 consecutive
 * nights within the first 90 nights. Coverage also has other conditions.
 */
export const QUALIFYING_HOURS = 4;
export const WINDOW_NIGHTS = 30;
export const NIGHTS_NEEDED = 21;
export const TRIAL_NIGHTS = 90;

export interface Adherence {
  nightsSoFar: number;
  /** Most qualifying nights found in any 30-night window so far. */
  bestWindowCount: number;
  met: boolean;
  /** Whether 21 of 30 is still reachable before night 90. */
  canStillMeet: boolean;
  nightsLeftInTrial: number;
  last7Avg: number;
  /** Average of the last 3 nights minus the average of the 4 before. */
  trend: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function computeAdherence(nights: Night[]): Adherence {
  const byNight = new Map(nights.map((n) => [n.night, n.hours]));
  const nightsSoFar = nights.reduce((m, n) => Math.max(m, n.night), 0);
  const qualifies = (k: number) => (byNight.get(k) ?? 0) >= QUALIFYING_HOURS;

  let best = 0;
  let canStillMeet = false;
  const lastStart = TRIAL_NIGHTS - WINDOW_NIGHTS + 1; // window must end by night 90
  for (let start = 1; start <= lastStart; start++) {
    const end = start + WINDOW_NIGHTS - 1;
    let count = 0;
    let future = 0;
    for (let k = start; k <= end; k++) {
      if (k <= nightsSoFar) count += qualifies(k) ? 1 : 0;
      else future += 1;
    }
    best = Math.max(best, count);
    if (count + future >= NIGHTS_NEEDED) canStillMeet = true;
  }

  const recent = [...nights].sort((a, b) => a.night - b.night).map((n) => n.hours);
  const last7 = recent.slice(-7);
  const last3 = recent.slice(-3);
  const prior4 = recent.slice(-7, -3);

  return {
    nightsSoFar,
    bestWindowCount: best,
    met: best >= NIGHTS_NEEDED,
    canStillMeet: best >= NIGHTS_NEEDED || canStillMeet,
    nightsLeftInTrial: Math.max(0, TRIAL_NIGHTS - nightsSoFar),
    last7Avg: round1(avg(last7)),
    trend: prior4.length ? round1(avg(last3) - avg(prior4)) : 0,
  };
}

export const round1 = (x: number) => Math.round(x * 10) / 10;
