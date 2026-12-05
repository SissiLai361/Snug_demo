<p align="center">
  <img src="docs/snug-logo.png" width="180" alt="Snug logo" />
</p>

<h1 align="center">Snug</h1>

<p align="center">
  <b>Sleep apnea treatment you don't feel.</b><br/>
  Personalized respiratory therapy through multimodal sensing and intelligent mechanical design.<br/>
  <i>Johns Hopkins University · WiCS Hackathon 2026</i>
</p>

<p align="center">
  <a href="https://github.com/SissiLai361/Snug_demo/actions/workflows/ci.yml"><img src="https://github.com/SissiLai361/Snug_demo/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <img src="https://img.shields.io/badge/status-hackathon%20prototype-f58f7c" alt="Status: hackathon prototype" />
  <img src="https://img.shields.io/badge/TypeScript-5-1f2a4d" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-1f2a4d" alt="Node.js 20 or newer" />
  <img src="https://img.shields.io/badge/not%20a%20medical%20device-research%20use%20only-lightgrey" alt="Not a medical device" />
</p>

<p align="center">
  <b><a href="https://snug-demo.netlify.app/">▶️ Try the live demo</a></b> · <b><a href="docs/pitch/Snug_Pitch_Deck_v4.pptx">📊 Pitch deck (PPTX)</a></b> · <b><a href="docs/TECHNICAL_DESIGN.md">Technical design</a></b> · <b><a href="#7-quick-start">Run the demo</a></b>
</p>

Snug helps people stay on CPAP through their first 90 nights and beyond. It fits the mask right on night one, hears how each night actually felt, and turns every comfort problem into a fix coordinated with the patient's equipment supplier, for any CPAP brand. Long term, Snug combines a custom mask interface, mask-mounted sensing and adaptive algorithms into one respiratory therapy ecosystem.

![Snug live demo: patient app and Care Console side by side](docs/screenshots/demo-side-by-side.png)

## Contents

1. [The problem](#1-the-problem)
2. [Technical thesis](#2-technical-thesis)
3. [What is built and what is proposed](#3-what-is-built-and-what-is-proposed)
4. [System architecture](#4-system-architecture)
5. [Methods](#5-methods)
6. [Validation](#6-validation)
7. [Quick start](#7-quick-start)
8. [Demo walkthrough](#8-demo-walkthrough)
9. [Repository structure](#9-repository-structure)
10. [Business model](#10-business-model)
11. [Intended use, safety and privacy](#11-intended-use-safety-and-privacy)
12. [Roadmap](#12-roadmap)
13. [Team](#13-team)
14. [References](#14-references)
15. [Citation](#15-citation)

---

## 1. The problem

- Obstructive sleep apnea affects an estimated **80 million Americans**, and most are undiagnosed.
- CPAP works, but many patients stop. In a French national study of **480,000** new users, **23%** stopped within a year. In a US telemonitoring study of **789,260** patients, about **1 in 4** missed Medicare's adherence criterion.
- The main reason is the **mask**: leaks and dry mouth top the list of complaints, and the leaks patients feel often don't match what the machine records.
- When a patient quits early, the **equipment supplier** loses too: Medicare coverage depends on use of 4+ hours on 21 of 30 nights within the first 90.

Today's tools are tied to one machine brand and see only machine data. Nobody hears the patient early enough to fix the fit.

## 2. Technical thesis

| Pillar | Goal | Status |
|---|---|---|
| **Mechanical personalization** | A patient-specific interface that minimizes leakage, facial pressure and interference with sleep position | Face measurement and four-style mask matching built; custom cushion proposed |
| **Multimodal sensing** | Combine PAP machine data, a mask-mounted sensor (Snug Clip) and compatible wearables | Patient-reported comfort built; sensors proposed |
| **Adaptive intelligence** | Tell breathing problems apart from mask problems and personalize support within validated safety limits | Rule-based coach and risk score built; sensor fusion and adaptive control proposed |

Auto-adjusting pressure, humidification and leak compensation already exist in commercial machines. **Snug's differentiation is how the interface, the sensing and the algorithms work together**, starting with what the machine cannot measure: how the night felt to the patient. Full engineering plan: **[docs/TECHNICAL_DESIGN.md](docs/TECHNICAL_DESIGN.md)**.

### 2.1 Research foundation

Snug's mask personalization builds on published work in computational mask design:

- **Custom cushions reduce leaks and pressure hotspots.** Lu et al. (2024) designed a personalized cushion on a standard full-face frame from 3D face scans and optimized it with finite-element simulation. It produced less leakage and more even contact pressure than a commercial full-face mask (BMC F2). The key idea: fit the cushion to the face **in its compressed state** during therapy, not its resting shape.

<p align="center">
  <img src="docs/figures/lu2024-custom-vs-bmc.png" alt="Face scans with a custom-fit cushion and its contact-pressure map, compared with the commercial BMC F2 mask and its pressure map" width="860">
  <br><sub>Custom-fit cushion (b–d) vs. the commercial BMC F2 mask (e–f) on three faces. Pressure maps: red = high contact pressure, blue = low.<br>Figure reproduced from <a href="https://sutd-cgl.github.io/supp/Publication/papers/2024-SMI-MaskDesign.pdf">Lu, Wang, Song, Wong, Mok &amp; Liu, <i>Computational design of custom-fit PAP masks</i>, Computers &amp; Graphics 122 (2024) 103998</a>, for non-commercial academic reference.</sub>
</p>

- **Faces move at night.** In the same study, a cushion optimized across three facial expressions kept pressure more even across all of them than one optimized for a single expression.

<p align="center">
  <img src="docs/figures/lu2024-multi-expression.png" alt="Pressure maps for three facial expressions: cushion optimized for all three expressions, cushion optimized for one expression, and the BMC mask" width="620">
  <br><sub>Same face, three expressions: a cushion optimized for all three expressions keeps pressure lowest and most even.<br>Figure 9 reproduced from <a href="https://sutd-cgl.github.io/supp/Publication/papers/2024-SMI-MaskDesign.pdf">Lu, Wang, Song, Wong, Mok &amp; Liu, <i>Computational design of custom-fit PAP masks</i>, Computers &amp; Graphics 122 (2024) 103998</a>, for non-commercial academic reference.</sub>
</p>

- **Straps matter too.** Martelly et al. (2025) showed with finite-element analysis that an X-strap layout spreads stress on the face more evenly than the original strap.

**What Snug adds:** reaching this from a phone. Today, Snug Fit takes four iris-scaled measurements to choose the mask style and size. Next, it will scan several expressions, build a 3D face mesh and simulate cushion compression to choose the fit with the lowest, most even pressure. That is the foundation for Snug Custom. Details and the full comparison: [Prior work](docs/TECHNICAL_DESIGN.md#prior-work-we-build-on) · [References](#14-references).

### 2.2 Snug Clip: how the sensor works (proposed hardware)

> **Status: design only. No Clip hardware has been built.** Part numbers are examples of the component class; all power and data numbers are engineering estimates to be measured on a prototype.

Snug Clip is a small sensor that clips onto the **outside of the mask frame**. It sits outside the airflow path and never covers the exhaust vents, so it cannot affect therapy. Its job is to answer one question the PAP machine cannot: *when the machine sees a leak, was it the mask moving?*

```mermaid
flowchart LR
    subgraph CLIP["Snug Clip (on mask frame)"]
        IMU["6-axis IMU<br/>accel + gyro<br/>e.g. BMI270"] --> MCU
        RH["Temp + humidity<br/>e.g. SHT40"] --> MCU
        FSR["Optional force sensor<br/>(cushion contact)"] -.-> MCU
        MCU["BLE microcontroller<br/>e.g. nRF52 series<br/>on-device features"] --> FLASH["Flash<br/>~30 KB / night"]
        BAT["Coin cell or<br/>small Li-Po"] --> MCU
    end
    MCU -- "BLE sync<br/>in the morning" --> PHONE["Snug app"]
    PAP["PAP machine data<br/>leak · usage · AHI"] --> PHONE
    PHONE --> FUSE["Fusion: was the leak<br/>caused by mask movement?"]
    FUSE --> COACH["Night Coach +<br/>Care Console"]
```

**Signal pipeline on the chip.** Raw sensor data stays on the Clip. It saves only a small summary for each 30-second window.

| Stage | Method | Output |
|---|---|---|
| Sampling | IMU at 25 Hz in low-power mode; temp/humidity once every 30 s | Raw samples (never stored) |
| Gravity / motion split | Low-pass filter the accelerometer to get gravity $\mathbf{g}$ (mask orientation); high-pass to get motion $\mathbf{a}_{\text{dyn}} = \mathbf{a} - \mathbf{g}$ | Orientation + motion |
| Mask shift | Tilt change from the start of the night: $\Delta\theta = \arccos\!\left(\hat{\mathbf{g}}_t \cdot \hat{\mathbf{g}}_0\right)$ | Degrees the mask has rotated on the face |
| Movement events | Activity $= \mathrm{RMS}\lVert\mathbf{a}_{\text{dyn}}\rVert$ per window; an event is a jump above the patient's own baseline (wake-on-motion interrupt keeps the chip asleep otherwise) | Event count + timestamps |
| Sleep position | Gravity direction → back / left / right / stomach | Position per window |
| Microclimate | Humidity and temperature trend near the mask | Dryness indicator (hypothesis to test) |
| Storage | ~32 bytes per 30-s window → **≈ 30 KB per 8-hour night** (raw 6-axis data would be ≈ 8.6 MB) | Compact night log |

**Fusion with the PAP machine.** Movement alone does not prove a leak. In the app, each leak episode reported by the machine is matched in time with Clip events:

$$
P(\text{mask-caused leak}) \;\uparrow\; \text{when}\;\; \text{leak}_t > \text{threshold} \;\wedge\; \big(\text{movement event within } \pm 60\,\text{s} \;\vee\; \Delta\theta > \theta_{\max}\big)
$$

If leaks line up with movement or a side-sleeping position, the problem is the **interface**, so Snug suggests a refit, a different mask style or a strap change. If leaks happen while the mask is still, the problem is more likely the mouth opening or pressure, so Snug suggests a chin strap or a supplier review. This rule-based first version can later be replaced by the learned classifier in [docs/TECHNICAL_DESIGN.md §4](docs/TECHNICAL_DESIGN.md#4-algorithm-design).

**Power budget (estimate).** The IMU uses tens of µA in low-power mode, and the chip sleeps between windows. Bluetooth runs only during the morning sync.

$$
\text{battery life} \approx \frac{C_{\text{battery}}}{I_{\text{night}}\, t_{\text{night}} + I_{\text{day}}\, t_{\text{day}}}
= \frac{220\ \text{mAh (CR2032)}}{100\,\mu\text{A}\times 8\,\text{h} + 5\,\mu\text{A}\times 16\,\text{h}} \approx 250\ \text{nights}
$$

The 100 µA night average is an assumption that leaves headroom. The target is **more than 3 months per battery**, matching a typical cushion replacement cycle.

**Design constraints.** Under 10 g so it doesn't pull the mask. No contact with skin or airflow. Mounts on the four mask styles through style-specific adapters. Wipe-clean housing. Therapy must keep working normally if the Clip is missing, flat or disconnected.

**Circuit and board (concept).** The whole circuit runs directly from one coin cell with no voltage regulator: the BLE chip and both sensors work from 1.7–3.6 V. The two sensors share one I²C bus, and the motion sensor wakes the chip with an interrupt only when the mask moves.

<p align="center">
  <img src="docs/figures/clip-schematic.svg" alt="Snug Clip reference schematic: CR2032 coin cell with reverse-polarity MOSFET feeding VDD; nRF52832 BLE SoC with 32 MHz and 32.768 kHz crystals, chip antenna with pi matching, status LED and SWD test pads; BMI270 IMU and SHT40 temperature/humidity sensor on a shared I2C bus with 4.7 kOhm pull-ups; IMU interrupt to the MCU" width="900">
  <br><sub>Reference schematic, concept rev 0. Not a fabricated or tested circuit; part numbers are examples of the component class.</sub>
</p>

<p align="center">
  <img src="docs/figures/clip-pcb.svg" alt="Snug Clip PCB layout concept: 26 x 22 mm board with MCU, crystals, IMU, SHT40 at a slotted edge, chip antenna with keep-out on top; CR2032 holder on the bottom; side view of the housing, PCB, battery and mask adapter stack" width="900">
  <br><sub>PCB placement study, approximately to scale (26 × 22 mm). Not a routed board. Key layout choices: antenna on the board edge with no copper under it, humidity sensor on a slotted edge so the chip's heat doesn't skew readings, and the motion sensor rigidly mounted near the clip pivot.</sub>
</p>

## 3. What is built and what is proposed

| Product | What it does | Status |
|---|---|---|
| **Snug Fit** | Phone face scan (478 landmarks, iris-scaled) → four facial measurements → scores and sizes all four mask styles: nasal pillows, nasal, oronasal (full face), total face | ✅ Working prototype |
| **Snug Night Coach** | 10-second morning check-in → one clear next step, a fit-check request, progress toward Medicare's 90-day criterion | ✅ Working prototype |
| **Snug Care Console** | Supplier workspace: patients ranked by a transparent dropout-risk score, one-click fixes, live updates | ✅ Working prototype |
| Snug Custom | Patient-specific silicone cushion on a reusable frame (scan → geometry → parametric CAD → simulation → manufacture), building on published custom-fit PAP mask research | 📐 Proposed |
| Snug Clip | External mask accessory: IMU, temperature, humidity, BLE | 📐 Proposed |
| Snug Adapt | Multimodal fusion to separate mask problems from respiratory events; personalized support | 📐 Proposed |
| Snug Air | Future PAP machine with a fast embedded control loop and independent safety controls | 📐 Proposed |

Also in this repository: the team's **product website** ([`/site/index.html`](apps/web/public/site/index.html): packages, portfolio, insurance estimator) and the illustrated **technical design** ([`/site/technical-design.html`](apps/web/public/site/technical-design.html)). Their interactive tools are simulations.

## 4. System architecture

### 4.1 Prototype (built)

```mermaid
flowchart LR
    subgraph Phone["Patient phone (browser)"]
        CAM[Front camera] --> FL["MediaPipe Face Landmarker<br/>478 landmarks, on device"]
        FL --> FIT["Snug Fit<br/>iris-scaled measurements<br/>four-style scoring + sizing"]
        CHK["Night Coach<br/>morning check-in"] --> COACH["Coach rules<br/>one next step"]
    end
    subgraph Core["@snug/core (shared TypeScript)"]
        RULES["maskFit · coach · risk · adherence<br/>pure state functions"]
    end
    subgraph Server["Node.js server"]
        API["Express REST API<br/>input validation"] --> STATE[(In-memory demo state)]
        STATE --> WS["WebSocket broadcast<br/>state + risk scores"]
    end
    subgraph Supplier["Supplier laptop"]
        CONSOLE["Care Console<br/>risk-ranked queue, actions"]
    end
    FIT -- measurements only --> API
    COACH -- check-in --> API
    WS --> CONSOLE
    CONSOLE -- action --> API
    RULES -. used by .- FIT
    RULES -. used by .- API
```

No camera image leaves the phone: only the four measurements are sent. Without a server, the browser runs the same core functions locally ("demo mode").

### 4.2 Proposed system

```mermaid
flowchart TB
    AIR["Snug Air<br/>pressure · airflow · leak"] --> FUSION
    CLIP["Snug Clip<br/>mask motion · humidity"] --> FUSION
    WEAR["Optional wearable<br/>SpO₂ · heart rate · movement"] --> FUSION
    FUSION["Fusion engine<br/>sync · signal quality · fusion"] --> ADAPT["Snug Adapt + Comfort Graph<br/>patient-state estimation"]
    ADAPT --> CARE["Patient and care team"]
    ADAPT --> CTRL["Future PAP controller<br/>independent safety controls"]
```

Two feedback loops: a **fast** embedded loop that keeps prescribed pressure safe without cloud or AI, and a **slow** personalization loop that learns from longitudinal feedback. The prototype's check-in → coach → supplier fix → outcome cycle is a first, rule-based version of the slow loop. Details in [TECHNICAL_DESIGN.md](docs/TECHNICAL_DESIGN.md#5-closed-loop-control).

## 5. Methods

Summary below; formulas, landmark indices and every rule table are in **[docs/METHODS.md](docs/METHODS.md)**.

**Iris-scaled facial measurement.** The visible iris is about 11.7 mm across in adults, so it serves as an on-face ruler:

$$
d_{\text{mm}}(a,b) = \frac{11.7}{\bar{w}_{\text{iris}}}\,\lVert p_a - p_b \rVert
$$

where $\bar{w}_{\text{iris}}$ is the mean pixel width of both irises. Each measurement is the median over 30 frames.

| Mask style | Seals on | Sized from |
|---|---|---|
| Nasal pillows | Nostrils | Nose width |
| Nasal | Nose bridge and upper lip | Nasion to subnasale |
| Oronasal (full face) | Nose bridge to below the lower lip | Nasion to below the lower lip |
| Total face | Edge of the face | Forehead to chin |

**Mask-style scoring:** each style earns points for sleep position, mouth breathing and the main concern (for example, claustrophobia favours nasal pillows; mouth breathing favours oronasal). **Night Coach:** deterministic rules, one next step per check-in, never changes therapy settings. **Risk score:** additive points with a readable reason for each (low or falling use, symptoms, comfort, time left in the 90-day window, weight change, open requests, recent fixes). **Adherence:** 4+ hours on ≥ 21 of any 30 consecutive nights within the first 90.

All thresholds and weights are demo values chosen for explainability, not clinically fitted parameters.

## 6. Validation

Nothing is clinically validated yet. **[docs/VALIDATION.md](docs/VALIDATION.md)** sets out the plan:

| Stage | Question | Metrics |
|---|---|---|
| Bench | How accurate are camera measurements vs a caliper? | Mean absolute error, Bland–Altman, ICC |
| Sizing | Does Snug choose the same size as manufacturer gauges? | % agreement, Cohen's kappa |
| Pilot (n ≈ 50) | Does Snug improve 90-day adherence vs usual care? | Medicare adherence rate, refits, time to fix, risk-score AUC |
| Software | Does it stay within its safety boundaries? | Automated tests on every change (CI) |

## 7. Quick start

**No install needed:** open **[snug-demo.netlify.app](https://snug-demo.netlify.app/)**. Choose *Live demo* to see the patient app and Care Console side by side. The hosted version runs in demo mode, so data stays in your browser; open it on HTTPS (as linked) so the phone camera works for the face scan. To run it yourself with live phone-to-laptop sync:

**Requirements:** [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/SissiLai361/Snug_demo.git
cd Snug_demo
npm install
npm run dev
```

Keep that terminal open. While it is running, open these in your browser (they point to your own computer, so they will not open from GitHub):

| Page | Local address |
|---|---|
| Start page | http://localhost:5173 |
| **Side-by-side demo** | http://localhost:5173/demo |
| Patient app | http://localhost:5173/patient |
| Care Console | http://localhost:5173/care |
| Product website | http://localhost:5173/site/index.html |
| Technical design | http://localhost:5173/site/technical-design.html |

Other commands:

```bash
npm test        # unit and API tests (core logic + server)
npm run build   # production build
npm start       # serves everything on http://localhost:8787
```

The face scan uses your webcam (browsers allow it on `localhost`). Phones allow the camera only on HTTPS sites, so deploy first to use a phone.

### Deploy

| Option | Best for | How |
|---|---|---|
| **Netlify** (static) | A link anyone can open | Import this repo; [`netlify.toml`](netlify.toml) sets everything. Runs in demo mode (data stays in each browser). |
| **Render** (with server) | Presenting with a real phone and a laptop | New → Blueprint → this repo; [`render.yaml`](render.yaml) sets everything. Live sync between devices. |

## 8. Demo walkthrough

1. Open `/demo` (or `/care` on a laptop and `/patient` on a phone) and click **Reset demo**.
2. **Fit:** start the face scan, choose *Side* and *Mask leaked*, then **Compare mask styles** → *Nasal pillows, size M*, with all four styles rated and explained.
3. **Night Coach:** hours **2.6**, tap **Dry mouth** and **Mask leaked**, comfort **3**, then **Get my insight** → "Air is escaping through your mouth…" → **Request a fit check**.
4. **Care Console:** Mike moves to **Follow up** with each reason and its points. Click **Ship chin strap** and his score drops.

Demo patients are fictional: **Mike**, 53, newly diagnosed (Snug Start); **Sarah**, 47, two years on therapy after losing 15% of her weight (Snug Optimize); plus Ana and Luis.

| Patient app | Care Console |
|---|---|
| ![Patient app screens](docs/screenshots/patient-app.png) | ![Care Console](docs/screenshots/care-console.png) |

## 9. Repository structure

```
Snug_demo/
├── packages/core/          Shared TypeScript logic (used by server and browser)
│   └── src/
│       ├── maskFit.ts      Iris-scaled measurement, four-style scoring and sizing
│       ├── coach.ts        Night Coach rules
│       ├── risk.ts         Transparent dropout-risk score
│       ├── adherence.ts    Medicare 21-of-30 window
│       ├── store.ts        Pure state updates (check-in, fit, actions)
│       ├── seed.ts         Fictional demo patients
│       └── core.test.ts    Unit tests
├── server/                 Express REST API + WebSocket live sync (+ API tests)
├── apps/web/               React + Vite web app
│   ├── src/patient/        Snug Fit (face scanner), Night Coach, Progress
│   ├── src/care/           Care Console
│   └── public/site/        Product website and technical design (static HTML)
├── docs/                   METHODS, TECHNICAL_DESIGN, VALIDATION, figures, screenshots, pitch deck
├── .github/workflows/      Continuous integration (tests + build)
├── netlify.toml            Static deploy
└── render.yaml             Server deploy
```

## 10. Business model

Proposed launch pricing from the product website; all figures need validation.

| Package | For | Proposed price |
|---|---|---|
| Snug Discover | People worried about their sleep | Free entry |
| **Snug Start** | Newly diagnosed, first 90 nights | $19/month launch rate + $699 PAP machine (one-time) |
| Snug Optimize | Existing CPAP users | $24/month launch rate |
| Snug 360 | Comprehensive ongoing support | $39/month launch rate |
| Snug Family | Household add-on | +$8/month |

The **Care Console** is licensed to equipment suppliers, whose revenue depends on patients meeting the 90-day criterion. Planned hardware: Snug Clip ($149), Snug Custom (from $199).

## 11. Intended use, safety and privacy

**Intended use (prototype):** a hackathon demonstration of patient comfort support and supplier follow-up for adults using CPAP. **It is not a medical device**, is not intended to diagnose, treat or prevent any disease, and must not be used for clinical decisions.

- **No therapy control:** Snug never changes pressure or other therapy settings. Recommendations are suggestions for a supplier or clinician to confirm.
- **On-device face processing:** camera frames are processed in the browser and discarded; only four numeric measurements are sent.
- **No real health data:** fictional patients only; state lives in memory (server) or `localStorage` (demo mode) and resets. No accounts or authentication.
- **A production version would need:** HIPAA-compliant hosting, authentication and consent, encryption in transit and at rest, audit logs, and a regulatory assessment of each feature's intended use (for example, Snug Clip and any adaptive control would likely require FDA review).

## 12. Roadmap

1. **Now:** Snug Fit, Night Coach and Care Console prototype (this repository).
2. **Next 3 months:** bench study of measurement accuracy; interviews with equipment suppliers and CPAP users; recruit a clinical advisor and a pilot site.
3. **By month 12:** 50-patient pilot vs usual care; first paid supplier trial; Snug Clip prototype.
4. **Next for Snug Fit:** scan several facial expressions (neutral, mouth open, relaxed jaw), build a 3D face mesh, and simulate cushion compression to pick the style and size with the lowest, most even contact pressure ([prior work](docs/TECHNICAL_DESIGN.md#prior-work-we-build-on)).
5. **Later:** Snug Custom cushions, multimodal fusion research, regulatory pathway for sensor features, Snug Air.

## 13. Team

| | Role | Background |
|---|---|---|
| **Yijun (Sissi) Lai** | Product & engineering | JHU Electrical & Computer Engineering; millitary grade oxygen concentrator senior design project coop with NATO |
| **Katherine Dong** | Clinical pilot & business | JHU Public Health & Economics; regulatory affairs, medtech marketing, clinical study start-up |

## 14. References

**Evidence**
- Pépin J-L et al. CPAP therapy termination rates by OSA phenotype: a French nationwide database analysis. *Journal of Clinical Medicine*, 2021.
- Variability in CPAP adherence by age and sex among 789,260 US patients (telemonitoring data). [PMC7803941](https://pmc.ncbi.nlm.nih.gov/articles/PMC7803941/)
- Mask side-effects in long-term CPAP patients impact adherence and sleepiness: the InterfaceVent real-life study. *Respiratory Research*, 2021. [PubMed 33451313](https://pubmed.ncbi.nlm.nih.gov/33451313/)
- CMS Local Coverage Determination L33718: Positive airway pressure devices for obstructive sleep apnea.

**Custom mask design**
- Lu Y, Wang Y, Song P, Wong HS, Mok Y, Liu L. Computational design of custom-fit PAP masks. *Computers & Graphics* 122 (2024) 103998. [Paper](https://sutd-cgl.github.io/supp/Publication/papers/2024-SMI-MaskDesign.pdf) · [Code](https://github.com/zLyrikz/MaskDesign)
- Martelly E, Rana S, Shimada K. Method for evaluating the fit of custom-fit CPAP masks using finite element analysis. *Computer Methods in Biomechanics and Biomedical Engineering* 28(11) (2025) 1800–1817.
- Customized facial CPAP masks. [arXiv:1609.07049](https://arxiv.org/abs/1609.07049) (2016).

**Tools and research resources**
- Google MediaPipe Face Landmarker: [developers.google.com/mediapipe](https://developers.google.com/mediapipe/solutions/vision/face_landmarker)
- [RingTool](https://github.com/thuhci/RingTool) and the [HealthRing dataset](https://zenodo.org/records/18426864): wearable signal processing reference
- [PhysioNet CPAP Pressure and Flow Dataset](https://physionet.org/content/cpap-data-canterbury/1.0.1/) · [Comprehensive Polysomnography Dataset](https://physionet.org/content/cps-dataset-sleep/1.0.0/) · [National Sleep Research Resource](https://sleepdata.org/datasets)

## 15. Citation

If you refer to this project, please cite it as below (also available via GitHub's "Cite this repository", from [`CITATION.cff`](CITATION.cff)):

```bibtex
@software{snug2026,
  title  = {Snug: Personalized CPAP Comfort and Adherence Support},
  author = {Lai, Yijun and Dong, Katherine},
  year   = {2026},
  note   = {Johns Hopkins University, WiCS Hackathon 2026},
  url    = {https://github.com/SissiLai361/Snug_demo}
}
```

Contributions and feedback: see [CONTRIBUTING.md](CONTRIBUTING.md).
