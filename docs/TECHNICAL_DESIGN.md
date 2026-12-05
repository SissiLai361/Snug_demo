# Technical design and engineering strategy

> **Status: proposed research and development plan.** Nothing in this document is built yet except where marked. The working prototype in this repository covers Snug Fit, Night Coach and the Care Console ([METHODS.md](METHODS.md)). The full illustrated version, with interactive signal scenarios, is at [`/site/technical-design.html`](../apps/web/public/site/technical-design.html).

## Contents

1. [Technical thesis](#1-technical-thesis)
2. [System architecture](#2-system-architecture)
3. [Mechanical design](#3-mechanical-design)
4. [Algorithm design](#4-algorithm-design)
5. [Closed-loop control](#5-closed-loop-control)
6. [Research resources](#6-research-resources)
7. [Validation metrics](#7-validation-metrics)

---

## 1. Technical thesis

**Personalized respiratory therapy through multimodal sensing and intelligent mechanical design.**

| Pillar | Goal |
|---|---|
| **Mechanical personalization** | A patient-specific interface that minimizes leakage, facial pressure and interference with sleeping position |
| **Multimodal sensing** | Combine signals from the PAP machine, a mask-mounted sensor and compatible wearables |
| **Adaptive intelligence** | Tell respiratory events apart from mask-related problems, and adapt support to the individual within clinically validated safety limits |

Automatic pressure adjustment, humidification, leak compensation and expiratory pressure relief already exist in commercial machines, so they are not Snug innovations on their own. **Our differentiation is how the mechanical interface, physiological sensors and control algorithms work together.**

## 2. System architecture

Instead of putting every sensor in the machine, information is collected where it is best measured: the machine measures breathing mechanics, the mask measures its local physical environment, and an optional wearable adds physiological context.

```mermaid
flowchart TB
    subgraph Sources[Signal sources]
        AIR["Snug Air<br/>pressure · airflow · leak<br/><i>future PAP machine</i>"]
        CLIP["Snug Clip<br/>mask motion · humidity<br/><i>proposed accessory</i>"]
        WEAR["External wearable<br/>SpO₂ · heart rate · movement<br/><i>optional, compatible device</i>"]
    end
    FUSION["Snug Fusion Engine<br/>synchronization · signal quality · sensor fusion"]
    ADAPT["Snug Adapt + Comfort Graph<br/>patient-specific state estimation"]
    CARE["Patient and care team<br/>insights and interventions"]
    CTRL["Future PAP controller<br/>independent safety controls"]
    AIR --> FUSION
    CLIP --> FUSION
    WEAR --> FUSION
    FUSION --> ADAPT
    ADAPT --> CARE
    ADAPT --> CTRL
```

Automated therapeutic control is a future stage. Access to data from today's PAP machines depends on manufacturer compatibility.

## 3. Mechanical design

### 3.1 Snug Custom: patient-specific mask cushion

A **standardized reusable frame with a customized, replaceable silicone cushion**, rather than a fully custom mask per patient.

1. **3D facial scan:** capture the facial surface (the prototype's Snug Fit is the first step toward this).
2. **Geometry processing:** identify contact regions and facial contours.
3. **Parametric CAD:** generate the patient-specific cushion geometry.
4. **Mechanical simulation:** evaluate seal and contact-pressure distribution.
5. **Manufacturing:** produce and inspect a validated silicone interface.

| Design variable | Intended improvement |
|---|---|
| Cushion contour | Reduce gaps between skin and mask |
| Cushion thickness and stiffness | Distribute contact pressure |
| Headgear tension | Reduce overtightening |
| Hose connection and force distribution | Reduce displacement when turning during sleep |

Computationally designed custom cushions have research precedent. Our hypothesis is the combination of custom geometry with **continuous feedback after the patient starts using the mask**.

#### Prior work we build on

| Study | Key finding | What Snug takes from it |
|---|---|---|
| Lu, Wang, Song, Wong, Mok & Liu, *Computational design of custom-fit PAP masks*, Computers & Graphics 122 (2024) 103998. [Paper](https://sutd-cgl.github.io/supp/Publication/papers/2024-SMI-MaskDesign.pdf) · [code](https://github.com/zLyrikz/MaskDesign) | A personalized cushion on a generic full-face frame (BMC F2), optimized with finite-element simulation, gave lower leakage and more even contact pressure than the commercial mask in tests on four volunteers' face scans. The cushion should fit the face **in its compressed (deformed) state** during therapy, not its resting shape. | Snug Custom's "standard frame + custom cushion" design; evaluate fit after simulated compression, using leak gaps and peak/spread of contact pressure. |
| Same paper, multi-expression extension | A cushion optimized across **three facial expressions** kept pressure more even across all three than one optimized for a single expression or the commercial mask. | Faces move at night (mouth opening, jaw shift) and change over months. Snug Fit should capture several expressions, and Snug Custom should design for all of them. |
| Martelly, Rana & Shimada, *Method for evaluating the fit of custom-fit CPAP masks using finite element analysis*, Computer Methods in Biomechanics and Biomedical Engineering 28(11) (2025) 1800–1817 | A finite-element model can evaluate a custom mask's fit before fabrication; an X-strap configuration spread stress on the face more evenly than the original strap. | Headgear geometry is part of comfort, not only the cushion; include strap layout in simulation. |
| Customized facial CPAP masks, [arXiv:1609.07049](https://arxiv.org/abs/1609.07049) (2016) | In a physics simulation, a mask interface fitted to a scanned face spread contact pressure more evenly than a generic mask designed for an average face. | Early evidence that scan-based personalization reduces pressure hotspots. |

#### From today's prototype to a custom cushion

```mermaid
flowchart LR
    A["Today: Snug Fit<br/>4 iris-scaled measurements<br/>style + size"] --> B["Next: multi-expression scan<br/>neutral · mouth open · relaxed jaw<br/>3D face mesh"]
    B --> C["Align a standard cushion<br/>simulate compression (FEM)"]
    C --> D["Pressure map + leak gaps<br/>choose the style/size with the<br/>lowest, most even pressure"]
    D --> E["Snug Custom<br/>optimize cushion geometry<br/>mold-friendly, standard frame"]
```

The open-source MaskDesign code is a possible starting point for steps C–E; its license must be checked before any reuse.

### 3.2 Snug Clip: connected mask accessory

| Sensor | What it could measure |
|---|---|
| IMU (accelerometer + gyroscope) | Mask movement and orientation changes |
| Temperature | Local temperature trends |
| Humidity | Local moisture conditions |
| Optional contact-force sensor | Changes in localized mask pressure |
| Bluetooth Low Energy | Communication with the Snug ecosystem |

A mask-mounted IMU cannot prove on its own that air is leaking; movement is compared with the leak measured by the PAP machine. The Clip starts as an external accessory that does not interfere with airflow, intentional exhaust vents or safety mechanisms.

Proposed hardware block diagram, on-chip signal pipeline, fusion rule with PAP leak data, and power and data budgets: [README §2.2](../README.md#22-snug-clip-how-the-sensor-works-proposed-hardware).

### 3.3 Snug Air: future PAP machine

Air intake → filter → motor and blower → heated humidifier → patient interface, with pressure and flow sensing feeding an embedded controller. Engineering targets (not demonstrated): lower vibration and noise, more consistent pressure during breathing changes or leaks, personalized humidification, and tighter coordination between interface, sensors and algorithms.

## 4. Algorithm design

**Research question:** can multimodal sensor fusion improve the classification of respiratory events versus comfort-related disturbances?

Conventional auto-adjusting PAP estimates respiratory events from airflow, which unintentional leaks can distort. Three illustrative scenarios:

| Scenario | PAP airflow | Snug Clip motion | Wearable SpO₂ | Interpretation |
|---|---|---|---|---|
| Mask displacement | Irregular | Sudden movement | No clear trend | Interface problem: prioritize fit review |
| Respiratory event | Reduced | Stable | Delayed decline | Possible event: needs validated classification and clinical context |
| Wearable artifact | Stable | Stable | Unreliable | Low-confidence signal: reject or down-weight |

| Stage | Proposed method |
|---|---|
| Preprocessing | Filtering, timestamp alignment, normalization |
| Signal quality | Detect movement artifacts and unreliable readings |
| Features | Airflow morphology, leak trends, motion, oxygenation |
| Temporal classification | 1D CNN, temporal convolutional network or GRU |
| Fusion | Confidence-weighted combination of sensor features |
| Personalization | Learn individual baselines and intervention outcomes |
| Decision layer | Comfort insights, provider review, future validated control |

Start with interpretable signal processing and a simple classifier before anything more complex. The problem is framed as **patient-state estimation**: the true physiological state is not directly observable, so it is inferred from several imperfect signals.

## 5. Closed-loop control

```mermaid
flowchart LR
    subgraph Fast["Fast loop: embedded machine control (proposed)"]
        C[Controller] --> B[Blower] --> P[Patient]
        P -- pressure feedback --> C
    end
    subgraph Slow["Slow loop: personalized intelligence"]
        S[Collect signals] --> E[Estimate patient state] --> Z[Personalize support]
        Z -- Comfort Graph --> S
    end
```

- The **fast loop** keeps prescribed pressure safe using local sensors and independent safety limits. It must work without cloud, Bluetooth or AI; a disconnected wearable must never affect basic therapy.
- The **slow loop** learns from longitudinal feedback, therapy trends and outcomes. **Today's prototype implements a first, rule-based version of this loop:** check-ins and usage feed the Night Coach and the risk score, and supplier fixes are logged as outcomes.
- Adaptive control would need extensive bench testing, clinical validation and regulatory review. Oxygen saturation alone cannot tell whether an event is obstructive, central or an artifact.

## 6. Research resources

| Resource | Potential use |
|---|---|
| [RingTool](https://github.com/thuhci/RingTool) | Reference for wearable PPG and motion-signal processing |
| [HealthRing Dataset](https://zenodo.org/records/18426864) | Benchmarks for physiological estimation from rings |
| [PhysioNet CPAP Pressure and Flow Dataset](https://physionet.org/content/cpap-data-canterbury/1.0.1/) | Pressure-flow modelling |
| [Comprehensive Polysomnography Dataset](https://physionet.org/content/cps-dataset-sleep/1.0.0/) | Sleep-event classification research |
| [National Sleep Research Resource](https://sleepdata.org/datasets) | Clinical sleep research datasets |

These datasets have different subjects, conditions and purposes. They can support separate algorithm-development tasks, but combining them does not produce a validated synchronized sensor-fusion model; that needs an integrated dataset collected for the purpose.

## 7. Validation metrics

| Engineering objective | Metric |
|---|---|
| Better mask fit | Unintentional leak rate |
| Lower facial discomfort | Peak contact pressure, evenness of pressure (standard deviation across the seal), comfort scores |
| More accurate event identification | Sensitivity, specificity, false alarms |
| Reliable physiological sensing | Error against clinical reference instruments |
| Quieter operation | Sound pressure level |
| Better patient experience | Nightly use, 90-day adherence |
| Safe respiratory support | Pressure accuracy, fault response |

See [VALIDATION.md](VALIDATION.md) for how the current prototype would be validated first.
