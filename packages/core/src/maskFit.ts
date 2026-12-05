import type {
  FitMeasurements,
  FitPreferences,
  FitRating,
  FitRecommendation,
  MaskSize,
  MaskType,
  StyleOption,
} from "./types.js";

/**
 * Demo mask-matching rules. Each of the four CPAP mask styles seals on a
 * different part of the face, so each is judged on different needs and sized
 * from a different measurement. Thresholds and weights are illustrative, NOT a
 * validated fitting tool: a supplier or clinician confirms every recommendation,
 * and real sizes vary by manufacturer.
 */
export const MASK_LABEL: Record<MaskType, string> = {
  nasal_pillows: "Nasal pillows",
  nasal: "Nasal mask",
  oronasal: "Oronasal (full-face) mask",
  total_face: "Total-face mask",
};

export const MASK_SHORT: Record<MaskType, string> = {
  nasal_pillows: "Nasal pillows",
  nasal: "Nasal",
  oronasal: "Oronasal / full face",
  total_face: "Total face",
};

export const MASK_DESCRIPTION: Record<MaskType, string> = {
  nasal_pillows: "Soft tips that sit at the nostrils. Least contact with the face.",
  nasal: "Cushion over the nose. Seals on the nose bridge and upper lip.",
  oronasal: "Covers nose and mouth. Seals from the nose bridge to below the lower lip.",
  total_face: "Covers eyes, nose and mouth. Seals around the edge of the face, nothing on the nose bridge.",
};

export const MASK_TYPES: MaskType[] = ["nasal_pillows", "nasal", "oronasal", "total_face"];

/** Average adult horizontal visible iris diameter, used as the camera's ruler. */
export const IRIS_DIAMETER_MM = 11.7;

/** [upper limit of S, upper limit of M] in mm, for the measurement each style uses. */
const SIZE_RULES: Record<MaskType, { key: keyof Omit<FitMeasurements, "source">; label: string; s: number; m: number }> = {
  nasal_pillows: { key: "noseWidthMm", label: "nose width", s: 31, m: 37 },
  nasal: { key: "noseHeightMm", label: "nose height (bridge to base)", s: 46, m: 54 },
  oronasal: { key: "bridgeToLipMm", label: "nose bridge to below the lower lip", s: 80, m: 92 },
  total_face: { key: "faceHeightMm", label: "face height (forehead to chin)", s: 175, m: 195 },
};

export function sizeFor(maskType: MaskType, m: FitMeasurements): MaskSize {
  const r = SIZE_RULES[maskType];
  const v = m[r.key];
  return v < r.s ? "S" : v <= r.m ? "M" : "L";
}

const rate = (score: number, best: number): FitRating =>
  score === best ? "Best match" : score >= best - 2 ? "Good option" : score >= 0 ? "Possible" : "Less suited";

/** Scores one style for this person. Higher is better. Returns the score and plain-language notes. */
function scoreStyle(t: MaskType, p: FitPreferences): { score: number; notes: string[] } {
  let score = 0;
  const notes: string[] = [];
  const say = (pts: number, note: string) => {
    score += pts;
    notes.push(note);
  };
  const mouth = p.mouthBreather || p.concern === "dry_mouth";

  // Sleep position: bigger masks shift and leak when pressed into a pillow.
  if (p.sleepPosition === "side") {
    if (t === "nasal_pillows" || t === "nasal") say(2, "Low profile, so it stays sealed when you turn on your side.");
    if (t === "total_face") say(-1, "Large frame can be pushed by the pillow when you lie on your side.");
  } else if (p.sleepPosition === "stomach") {
    if (t === "nasal_pillows") say(3, "Smallest mask, the easiest to sleep on your stomach with.");
    if (t === "nasal") say(1, "Fairly compact for stomach sleeping.");
    if (t === "oronasal") say(-1, "Bulky when your face is in the pillow.");
    if (t === "total_face") say(-2, "Hard to sleep face-down in.");
  } else {
    if (t === "oronasal") say(1, "Back sleeping keeps a larger mask stable.");
  }

  // Mouth breathing: only masks that cover the mouth stop air escaping through it.
  if (mouth) {
    if (t === "oronasal") say(3, "Covers your mouth, so air can't escape through it.");
    if (t === "total_face") say(2, "Covers your mouth as well as your nose.");
    if (t === "nasal" || t === "nasal_pillows") say(-1, "Air can escape through your mouth; usually needs a chin strap.");
  }

  // The main complaint.
  switch (p.concern) {
    case "mask_leak":
      if (t === "nasal_pillows" || t === "nasal") say(1, "A smaller seal has less edge to leak from.");
      if (t === "oronasal") say(-1, "Its long seal around nose and mouth leaks more often.");
      break;
    case "facial_pressure":
      if (t === "nasal_pillows") say(2, "Nothing presses on the nose bridge.");
      if (t === "total_face") say(2, "Seals around the edge of the face, not on the nose bridge.");
      if (t === "nasal" || t === "oronasal") say(-1, "Rests on the nose bridge, where pressure marks start.");
      break;
    case "claustrophobia":
      if (t === "nasal_pillows") say(3, "Touches the least of your face; the most open feeling.");
      if (t === "nasal") say(1, "Leaves your mouth and eyes free.");
      if (t === "oronasal") say(-2, "Covers nose and mouth, which can feel closed in.");
      if (t === "total_face") say(-3, "Covers most of the face; the most closed-in feeling.");
      break;
    case "dry_mouth":
    case "none":
      break;
  }
  return { score, notes };
}

export function recommendMask(m: FitMeasurements, p: FitPreferences): FitRecommendation {
  const scored = MASK_TYPES.map((t, i) => ({ t, i, ...scoreStyle(t, p) }));
  const best = Math.max(...scored.map((s) => s.score));
  // Sort by score; ties go to the smaller, less invasive style.
  scored.sort((a, b) => b.score - a.score || a.i - b.i);

  const options: StyleOption[] = scored.map((s) => {
    const r = SIZE_RULES[s.t];
    return {
      maskType: s.t,
      size: sizeFor(s.t, m),
      score: s.score,
      rating: rate(s.score, best),
      sizedBy: `${r.label}: about ${Math.round(m[r.key])} mm`,
      notes: s.notes,
    };
  });

  const top = options[0];
  const mouth = p.mouthBreather || p.concern === "dry_mouth";
  const chinStrap = mouth && (top.maskType === "nasal" || top.maskType === "nasal_pillows");
  const reasons = [...top.notes];
  if (chinStrap) reasons.push("Add a soft chin strap to keep your mouth closed.");
  reasons.push(`Size ${top.size} from your ${top.sizedBy}.`);

  return {
    maskType: top.maskType,
    size: top.size,
    chinStrap,
    alternative: options[1]?.rating === "Best match" || options[1]?.rating === "Good option" ? options[1].maskType : null,
    reasons,
    options,
  };
}

/** Euclidean distance between two 2-D points. */
export function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** MediaPipe Face Landmarker indices (478 points including the irises). */
export const LANDMARK = {
  noseAlaLeft: 129,
  noseAlaRight: 358,
  nasion: 168,
  subnasale: 2,
  lowerLip: 17,
  chin: 152,
  foreheadTop: 10,
  leftIrisEdges: [469, 471] as const,
  rightIrisEdges: [474, 476] as const,
};

/** Roughly how far below the lower-lip landmark an oronasal cushion seals. */
const BELOW_LIP_MM = 8;

/** Turns face-landmark positions into millimetres, using the iris as a ruler. */
export function measureFromLandmarks(
  points: { x: number; y: number }[],
  imageWidth: number,
  imageHeight: number,
): FitMeasurements | null {
  if (points.length < 478) return null;
  const px = (i: number) => ({ x: points[i].x * imageWidth, y: points[i].y * imageHeight });
  const irisL = dist(px(LANDMARK.leftIrisEdges[0]), px(LANDMARK.leftIrisEdges[1]));
  const irisR = dist(px(LANDMARK.rightIrisEdges[0]), px(LANDMARK.rightIrisEdges[1]));
  const irisPx = (irisL + irisR) / 2;
  if (irisPx < 4) return null;
  const mm = (a: number, b: number) => Math.round(dist(px(a), px(b)) * (IRIS_DIAMETER_MM / irisPx) * 10) / 10;
  return {
    noseWidthMm: mm(LANDMARK.noseAlaLeft, LANDMARK.noseAlaRight),
    noseHeightMm: mm(LANDMARK.nasion, LANDMARK.subnasale),
    bridgeToLipMm: Math.round((mm(LANDMARK.nasion, LANDMARK.lowerLip) + BELOW_LIP_MM) * 10) / 10,
    faceHeightMm: mm(LANDMARK.foreheadTop, LANDMARK.chin),
    source: "camera",
  };
}
