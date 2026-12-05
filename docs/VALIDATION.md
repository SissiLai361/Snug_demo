# Validation plan

No part of Snug has been clinically validated. This plan describes how each piece of the **current prototype** would be tested, in order, before any clinical use. Results are added to the tables below as they come in.

## 1. Facial measurement accuracy (bench study)

**Question:** how close are Snug Fit's camera measurements to a physical reference?

- **Participants:** adult volunteers, aiming for a range of face shapes, skin tones and ages (pilot n = 5–10, then n ≥ 30).
- **Reference:** digital caliper measurement by a trained person, twice per dimension (inter-rater check).
- **Index test:** Snug Fit scan, three repeats per person, phone at arm's length, typical indoor light.
- **Metrics:** mean absolute error (mm), Bland–Altman bias and limits of agreement, intraclass correlation for repeatability.
- **Target (proposed):** mean absolute error ≤ 2 mm for nose width and nose height; ≤ 4 mm for the longer dimensions.

| Dimension | n | Mean abs. error (mm) | Bias (mm) | Repeatability (ICC) |
|---|---|---|---|---|
| Nose width | – | – | – | – |
| Nose height | – | – | – | – |
| Bridge to below lower lip | – | – | – | – |
| Forehead to chin | – | – | – | – |

*Not yet measured.*

## 2. Mask sizing agreement

**Question:** does Snug Fit pick the same size as manufacturers' own sizing gauges?

- Compare Snug's size for each style with the size from the manufacturer's paper or digital gauge, for the same people.
- **Metrics:** exact agreement (%), Cohen's kappa; number of "off by two sizes" errors (should be zero).
- Calibrate the thresholds in [`maskFit.ts`](../packages/core/src/maskFit.ts) per manufacturer from this data.

## 3. Night Coach and risk score (pilot)

**Question:** does Snug improve 90-day adherence compared with usual care?

| Element | Plan |
|---|---|
| Site | A sleep clinic or equipment supplier (target: Johns Hopkins Sleep Medicine) |
| Participants | About 50 new CPAP users |
| Comparison | Snug (Fit + Night Coach + Care Console) vs usual care |
| Primary outcome | Share meeting Medicare's 90-day adherence criterion |
| Secondary outcomes | Mask refits, days from reported problem to fix, comfort scores, average nightly use |
| Risk score | Discrimination for 90-day dropout (AUC), calibration; refit the weights on pilot data |
| Oversight | IRB review; clinician confirms every equipment change |

## 4. Safety checks for the software

- The coach never suggests changing pressure or other therapy settings (enforced by design; covered by review of [`coach.ts`](../packages/core/src/coach.ts)).
- Every recommendation is labelled as a suggestion for the supplier or clinician to confirm.
- Automated tests run on every change to the repository (see the CI badge in the README).

Longer-term metrics for Snug Clip, Snug Custom and Snug Air are listed in [TECHNICAL_DESIGN.md](TECHNICAL_DESIGN.md#7-validation-metrics).
