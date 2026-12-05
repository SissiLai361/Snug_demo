import { describe, expect, it } from "vitest";
import {
  careAction,
  computeAdherence,
  computeRisk,
  measureFromLandmarks,
  recommendMask,
  requestFitCheck,
  saveFit,
  seedState,
  submitCheckIn,
  type Night,
} from "./index.js";

const run = (hours: number[]): Night[] => hours.map((h, i) => ({ night: i + 1, hours: h }));
const NOW = new Date("2026-12-05T12:00:00Z");

describe("Medicare adherence", () => {
  it("counts qualifying nights in the best 30-night window", () => {
    const a = computeAdherence(run([...Array(21).fill(5), ...Array(9).fill(2)]));
    expect(a.bestWindowCount).toBe(21);
    expect(a.met).toBe(true);
  });

  it("is not met at 20 of 30 but can still be met early on", () => {
    const a = computeAdherence(run([...Array(20).fill(5), ...Array(10).fill(1)]));
    expect(a.met).toBe(false);
    expect(a.canStillMeet).toBe(true);
    expect(a.nightsLeftInTrial).toBe(60);
  });

  it("knows when the target can no longer be reached", () => {
    const a = computeAdherence(run(Array(80).fill(1)));
    expect(a.canStillMeet).toBe(false);
  });

  it("treats exactly 4 hours as qualifying", () => {
    expect(computeAdherence(run(Array(21).fill(4))).met).toBe(true);
  });

  it("reports a downward trend", () => {
    const a = computeAdherence(run([6, 6, 6, 6, 3, 3, 3]));
    expect(a.trend).toBe(-3);
  });
});

describe("Mask matching", () => {
  const m = { noseWidthMm: 34, faceHeightMm: 115, source: "manual" as const };

  it("gives nasal pillows to claustrophobic patients", () => {
    const r = recommendMask(m, { sleepPosition: "back", concern: "claustrophobia", mouthBreather: false });
    expect(r.maskType).toBe("nasal_pillows");
    expect(r.size).toBe("M");
  });

  it("gives a full-face mask to mouth breathers, sized by face height", () => {
    const r = recommendMask(m, { sleepPosition: "back", concern: "dry_mouth", mouthBreather: true });
    expect(r.maskType).toBe("full_face");
    expect(r.size).toBe("M");
    expect(r.alternative).toBe("nasal");
  });

  it("adds a chin strap when claustrophobic and mouth breathing", () => {
    const r = recommendMask(m, { sleepPosition: "side", concern: "claustrophobia", mouthBreather: true });
    expect(r.chinStrap).toBe(true);
  });

  it("sizes by nose width", () => {
    const small = recommendMask({ ...m, noseWidthMm: 28 }, { sleepPosition: "stomach", concern: "none", mouthBreather: false });
    const large = recommendMask({ ...m, noseWidthMm: 40 }, { sleepPosition: "stomach", concern: "none", mouthBreather: false });
    expect(small.size).toBe("S");
    expect(large.size).toBe("L");
  });

  it("measures using the iris as a ruler", () => {
    const pts = Array.from({ length: 478 }, () => ({ x: 0, y: 0 }));
    // iris 0.0117 wide in normalized units on a 1000 px image = 11.7 px = 11.7 mm => 1 px per mm
    pts[469] = { x: 0.3, y: 0.4 };
    pts[471] = { x: 0.3117, y: 0.4 };
    pts[474] = { x: 0.6, y: 0.4 };
    pts[476] = { x: 0.6117, y: 0.4 };
    pts[129] = { x: 0.483, y: 0.55 };
    pts[358] = { x: 0.517, y: 0.55 };
    pts[168] = { x: 0.5, y: 0.42 };
    pts[152] = { x: 0.5, y: 0.535 };
    const r = measureFromLandmarks(pts, 1000, 1000)!;
    expect(r.noseWidthMm).toBeCloseTo(34, 0);
    expect(r.faceHeightMm).toBeCloseTo(115, 0);
  });
});

describe("Risk and the demo story", () => {
  it("Mike is not yet 'Follow up' before the demo, Ana is on track", () => {
    const s = seedState(NOW);
    expect(computeRisk(s.patients.mike, NOW).level).not.toBe("high");
    expect(computeRisk(s.patients.ana, NOW).level).toBe("low");
  });

  it("Mike jumps to 'Follow up' after a bad night and a leak check-in", () => {
    const s0 = seedState(NOW);
    const { state, reply } = submitCheckIn(s0, "mike", { hours: 2.6, symptoms: ["dry_mouth", "mask_leak"], comfort: 3 }, NOW);
    const risk = computeRisk(state.patients.mike, NOW);
    expect(risk.level).toBe("high");
    expect(risk.factors.length).toBeGreaterThan(2);
    expect(reply.suggestFitCheck).toBe(true);
    expect(state.activity[0].text).toContain("Mike");
  });

  it("a supplier fix brings the score down", () => {
    let s = seedState(NOW);
    s = submitCheckIn(s, "mike", { hours: 2.6, symptoms: ["dry_mouth", "mask_leak"], comfort: 3 }, NOW).state;
    s = requestFitCheck(s, "mike", "Dry mouth and leaks", NOW);
    const before = computeRisk(s.patients.mike, NOW).score;
    s = careAction(s, "mike", "chin_strap", NOW);
    const after = computeRisk(s.patients.mike, NOW);
    expect(after.score).toBeLessThan(before);
    expect(s.patients.mike.fitCheckRequest).toBeNull();
  });

  it("Sarah's weight change is flagged", () => {
    const r = computeRisk(seedState(NOW).patients.sarah, NOW);
    expect(r.factors.some((f) => f.reason.includes("Weight changed"))).toBe(true);
  });

  it("saving a fit records the recommendation", () => {
    const { state, fit } = saveFit(
      seedState(NOW),
      "mike",
      { noseWidthMm: 35, faceHeightMm: 118, source: "camera" },
      { sleepPosition: "side", concern: "mask_leak", mouthBreather: false },
      NOW,
    );
    expect(fit.maskType).toBe("nasal_pillows");
    expect(state.patients.mike.fit?.size).toBe("M");
  });

  it("does not mutate the previous state", () => {
    const s0 = seedState(NOW);
    submitCheckIn(s0, "mike", { hours: 5, symptoms: [], comfort: 8 }, NOW);
    expect(s0.patients.mike.nights).toHaveLength(8);
  });
});
