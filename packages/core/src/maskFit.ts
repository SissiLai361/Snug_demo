import type {
  FitMeasurements,
  FitPreferences,
  FitRecommendation,
  MaskSize,
  MaskType,
} from "./types.js";

/**
 * Demo mask-matching rules. These are illustrative thresholds, NOT a validated
 * fitting tool: a supplier or clinician confirms every recommendation.
 */
export const MASK_LABEL: Record<MaskType, string> = {
  nasal_pillows: "Nasal pillows",
  nasal: "Nasal mask",
  full_face: "Full-face mask",
};

/** Average adult horizontal visible iris diameter, used as the camera's ruler. */
export const IRIS_DIAMETER_MM = 11.7;

export function sizeFor(maskType: MaskType, m: FitMeasurements): MaskSize {
  if (maskType === "full_face") {
    // nasion-to-chin height
    return m.faceHeightMm < 108 ? "S" : m.faceHeightMm <= 122 ? "M" : "L";
  }
  if (maskType === "nasal_pillows") {
    return m.noseWidthMm < 31 ? "S" : m.noseWidthMm <= 37 ? "M" : "L";
  }
  return m.noseWidthMm < 33 ? "S" : m.noseWidthMm <= 39 ? "M" : "L";
}

export function recommendMask(
  m: FitMeasurements,
  p: FitPreferences,
): FitRecommendation {
  const reasons: string[] = [];
  let maskType: MaskType = "nasal";
  let alternative: MaskType | null = null;
  let chinStrap = false;

  const mouthIssue = p.mouthBreather || p.concern === "dry_mouth";

  if (p.concern === "claustrophobia") {
    maskType = "nasal_pillows";
    reasons.push("Nasal pillows touch the least of your face, which helps with a closed-in feeling.");
    if (mouthIssue) {
      chinStrap = true;
      reasons.push("A soft chin strap keeps your mouth closed without covering it.");
    }
  } else if (mouthIssue) {
    maskType = "full_face";
    alternative = "nasal";
    reasons.push("Your mouth tends to open at night, so a full-face mask stops air escaping through it.");
    reasons.push("If a full-face mask feels too big, try a nasal mask with a chin strap instead.");
  } else if (p.sleepPosition === "stomach") {
    maskType = "nasal_pillows";
    reasons.push("Stomach sleepers need the lowest-profile mask: nasal pillows.");
  } else if (p.sleepPosition === "side") {
    maskType = p.concern === "mask_leak" ? "nasal_pillows" : "nasal";
    alternative = maskType === "nasal" ? "nasal_pillows" : "nasal";
    reasons.push("Side sleepers press the mask into the pillow, so a small nasal interface leaks less when you turn.");
  } else {
    maskType = "nasal";
    alternative = "nasal_pillows";
    reasons.push("Back sleepers usually do well with a standard nasal mask.");
  }

  if (p.concern === "facial_pressure" && maskType === "full_face") {
    reasons.push("For pressure marks, look for a cushion that sits under the nose rather than on the bridge.");
  } else if (p.concern === "facial_pressure") {
    reasons.push("A smaller interface spreads less pressure across your nose bridge.");
  }

  const size = sizeFor(maskType, m);
  reasons.push(
    maskType === "full_face"
      ? `Size ${size} from your face height of about ${Math.round(m.faceHeightMm)} mm.`
      : `Size ${size} from your nose width of about ${Math.round(m.noseWidthMm)} mm.`,
  );

  return { maskType, size, chinStrap, alternative, reasons };
}

/** Euclidean distance between two 2-D points. */
export function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Turns face-landmark pixel positions into millimetres, using the iris as a ruler.
 * Landmark indices follow the MediaPipe Face Landmarker (478 points with irises).
 */
export const LANDMARK = {
  noseAlaLeft: 129,
  noseAlaRight: 358,
  nasion: 168,
  chin: 152,
  leftIrisEdges: [469, 471] as const,
  rightIrisEdges: [474, 476] as const,
};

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
  const mmPerPx = IRIS_DIAMETER_MM / irisPx;
  const noseWidthMm = dist(px(LANDMARK.noseAlaLeft), px(LANDMARK.noseAlaRight)) * mmPerPx;
  const faceHeightMm = dist(px(LANDMARK.nasion), px(LANDMARK.chin)) * mmPerPx;
  return {
    noseWidthMm: Math.round(noseWidthMm * 10) / 10,
    faceHeightMm: Math.round(faceHeightMm * 10) / 10,
    source: "camera",
  };
}
