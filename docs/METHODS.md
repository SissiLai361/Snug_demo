# Methods: how the prototype works

This document describes exactly what the **working prototype** in this repository computes. Every rule lives in [`packages/core/src`](../packages/core/src) and is covered by unit tests. All thresholds and weights are **illustrative demo values**, not clinically validated parameters.

For the longer-term engineering plan (custom cushions, the Snug Clip sensor, sensor fusion and adaptive control), see [TECHNICAL_DESIGN.md](TECHNICAL_DESIGN.md).

## Contents

1. [Facial measurement (Snug Fit)](#1-facial-measurement-snug-fit)
2. [Mask-style scoring and sizing](#2-mask-style-scoring-and-sizing)
3. [Night Coach rules](#3-night-coach-rules)
4. [Medicare adherence window](#4-medicare-adherence-window)
5. [Dropout-risk score (Care Console)](#5-dropout-risk-score-care-console)
6. [Data model and sync](#6-data-model-and-sync)

---

## 1. Facial measurement (Snug Fit)

**Code:** [`maskFit.ts`](../packages/core/src/maskFit.ts) · [`FaceScanner.tsx`](../apps/web/src/patient/FaceScanner.tsx)

1. The browser opens the front camera and runs Google's **MediaPipe Face Landmarker** (`@mediapipe/tasks-vision` 1.3.0, float16 model) in video mode. It returns 478 normalised 3-D landmarks per frame, including 10 iris points. All processing happens on the device; no image is uploaded or stored.
2. **Scale from the iris.** The horizontal visible iris diameter is close to constant across adults (about 11.7 mm), so it serves as a built-in ruler. With $p_i$ the pixel position of landmark $i$:

$$
s = \frac{11.7\ \text{mm}}{\tfrac{1}{2}\left(\lVert p_{469}-p_{471}\rVert + \lVert p_{474}-p_{476}\rVert\right)}
\qquad
d_{\text{mm}}(a,b) = s \cdot \lVert p_a - p_b \rVert
$$

3. **Four measurements**, one per mask style:

| Measurement | Landmarks | Used to size |
|---|---|---|
| Nose width | 129 ↔ 358 (nasal alae) | Nasal pillows |
| Nose height | 168 (nasion) ↔ 2 (subnasale) | Nasal mask |
| Bridge to below lower lip | 168 ↔ 17 (lower lip), **+ 8 mm** to reach below the lip | Oronasal (full-face) mask |
| Face height | 10 (upper forehead) ↔ 152 (chin) | Total-face mask |

4. **Robustness.** Each measurement is taken on 30 consecutive valid frames and the **median** is reported, which suppresses blinks, small head turns and single-frame landmark errors.

**Known limitations:** 2-D projection (head rotation shortens distances), iris-size variation between people (about ±0.5 mm), lighting and camera quality. These are the subject of the [validation plan](VALIDATION.md).

## 2. Mask-style scoring and sizing

**Code:** [`maskFit.ts`](../packages/core/src/maskFit.ts)

Each of the four styles seals on a different part of the face, so each is scored for the person and sized from its own measurement.

### 2.1 Scoring

The score for style $t$ is the sum of the rule points that apply. Inputs: sleep position, main concern, and whether the person breathes through the mouth (self-reported, or "dry mouth" as main concern).

| Rule | Nasal pillows | Nasal | Oronasal | Total face |
|---|:-:|:-:|:-:|:-:|
| Side sleeper | +2 | +2 | 0 | −1 |
| Stomach sleeper | +3 | +1 | −1 | −2 |
| Back sleeper | 0 | 0 | +1 | 0 |
| Mouth breathing | −1 | −1 | +3 | +2 |
| Concern: mask leak | +1 | +1 | −1 | 0 |
| Concern: facial pressure | +2 | −1 | −1 | +2 |
| Concern: claustrophobia | +3 | +1 | −2 | −3 |

Styles are ranked by score; ties go to the smaller, less invasive style (pillows → nasal → oronasal → total face). Ratings: **Best match** (top score), **Good option** (within 2 points), **Possible** (≥ 0), **Less suited** (< 0). A **chin strap** is added when the person breathes through the mouth and a nasal-only style wins.

### 2.2 Sizing

| Style | Measurement | S | M | L |
|---|---|---|---|---|
| Nasal pillows | Nose width | < 31 mm | 31–37 mm | > 37 mm |
| Nasal | Nose height | < 46 mm | 46–54 mm | > 54 mm |
| Oronasal | Bridge to below lower lip | < 80 mm | 80–92 mm | > 92 mm |
| Total face | Forehead to chin | < 175 mm | 175–195 mm | > 195 mm |

Real sizing gauges differ by manufacturer; a supplier or clinician confirms every recommendation.

## 3. Night Coach rules

**Code:** [`coach.ts`](../packages/core/src/coach.ts)

The morning check-in records hours of use (typed in for the demo; read from the machine in a real product), symptoms and a 0–10 comfort score. The coach is **deterministic**: the same input always gives the same reply, so every message can be reviewed. No generative AI is used.

| Check-in | Reply focus | Suggests a fit check |
|---|---|---|
| Leak **and** dry mouth | Air escaping through the mouth; try a chin strap | Yes |
| Leak | Re-seat in sleep position; don't overtighten | Yes |
| Dry mouth | Chin strap or more humidity | If reported in 2 of the last 3 check-ins |
| Facial pressure | Loosen straps by one notch | If comfort ≤ 4 |
| Felt closed in | Practise wearing the mask while awake | If reported in 2 of the last 3 check-ins |
| Any, with comfort ≤ 3 | | Yes |
| Use < 4 h | Adds "aim for 4 or more" | |

Every reply ends with a safety line: Snug never changes machine settings, and urgent symptoms go to a doctor.

## 4. Medicare adherence window

**Code:** [`adherence.ts`](../packages/core/src/adherence.ts)

Medicare's PAP coverage rule (simplified; real coverage also needs a clinical re-evaluation and other conditions): use of at least 4 hours on at least 70% of nights in any 30 consecutive nights within the first 90. With $h_n$ the hours on night $n$:

$$
\text{met} \iff \exists\, w \in \{1,\dots,61\}:\ \sum_{n=w}^{w+29} \mathbf{1}[h_n \ge 4] \ \ge\ 21
$$

The app also reports whether 21 is still reachable before night 90, the 7-night average, and the trend (mean of the last 3 nights minus mean of the 4 before).

## 5. Dropout-risk score (Care Console)

**Code:** [`risk.ts`](../packages/core/src/risk.ts)

A transparent points system. Each factor carries a reason the supplier can read; the score is the sum, clamped to 0–100.

| Factor | Points |
|---|---:|
| 7-night average < 4 h | +25 |
| 7-night average 4–5 h | +8 |
| Use fell ≥ 1 h a night (last 3 vs previous 4) | +15 |
| Leak or dry mouth in the last 3 check-ins (per report, max 2 each) | +12 |
| Other symptoms in the last 3 check-ins (per report, max 2 each) | +8 |
| All symptom points combined | capped at +30 |
| Comfort ≤ 4 at the last check-in | +10 |
| First 90 nights: 21-of-30 no longer reachable | +30 |
| First 90 nights: ≤ 30 nights left and target not met | +15 |
| Long-term patients: weight changed ≥ 10% | +20 |
| Open fit-check request | +15 |
| Supplier fix sent in the last 72 hours | −20 |

**Levels:** ≥ 45 **Follow up**, 20–44 **Watch**, < 20 **On track**.

This is a rules engine chosen for explainability during the hackathon. A real model would be fitted and validated on adherence data (see [VALIDATION.md](VALIDATION.md)).

## 6. Data model and sync

**Code:** [`types.ts`](../packages/core/src/types.ts) · [`store.ts`](../packages/core/src/store.ts) · [`server/src/app.ts`](../server/src/app.ts) · [`data.ts`](../apps/web/src/data.ts)

- State changes are **pure functions** (`submitCheckIn`, `saveFit`, `requestFitCheck`, `careAction`) shared by the server and the browser, so both always compute the same result.
- **Live mode:** the Express server holds state in memory, validates every request, and broadcasts a full snapshot (state + risk scores) over a WebSocket after each change.
- **Demo mode:** with no server, the browser applies the same functions locally, stores state in `localStorage`, and syncs open tabs with `BroadcastChannel`.
- Demo patients are fictional and reset on restart. No accounts, no real health data.
