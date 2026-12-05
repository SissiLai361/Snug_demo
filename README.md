<p align="center">
  <img src="apps/web/public/snug-mark.svg" width="96" alt="Snug logo" />
</p>

<h1 align="center">Snug</h1>
<p align="center"><b>Sleep apnea treatment you don't feel.</b><br/>
Johns Hopkins University · WiCS Hackathon 2026</p>

Snug helps people stay on CPAP through their first 90 nights. It fits the mask right on night one, hears how each night actually felt, and turns every comfort problem into a fix, coordinated with the patient's equipment supplier. It works with any CPAP brand.

![Snug live demo: patient app and Care Console side by side](docs/screenshots/demo-side-by-side.png)

---

## The problem

- Obstructive sleep apnea affects an estimated **80 million Americans**, and most are undiagnosed.
- CPAP works, but many patients stop. In a French national study of **480,000** new users, **23%** stopped within a year; in a US study of **789,260** patients, about **1 in 4** missed Medicare's adherence target.
- The main reason is the **mask**: leaks and dry mouth top the list of complaints, and leaks patients feel often don't match what the machine records.
- When a patient quits early, the **equipment supplier** loses Medicare payments too: coverage depends on using CPAP 4+ hours a night on 21 of 30 nights in the first 90.

Today's tools are tied to one machine brand and see only machine data. Nobody hears the patient early enough to fix the fit.

## What Snug does

| Product | What it does | In this repo |
|---|---|---|
| **Snug Fit** | Phone face scan + sleep position + comfort concern → compares all four mask styles (nasal pillows, nasal, oronasal/full face, total face) and sizes each one, across brands | ✅ Working prototype |
| **Snug Night Coach** | 10-second morning check-in → one clear next step, a fit-check request, 90-day progress | ✅ Working prototype |
| **Snug Care Console** | Supplier workspace: patients ranked by dropout risk with the reasons shown, one-click fixes, live updates | ✅ Working prototype |
| Snug Clip, Custom, Adapt, Detect, Air | Mask sensor, custom cushions, adaptive therapy, screening, integrated PAP | Concepts on the [product website](apps/web/public/site/index.html) |

Snug never diagnoses and never changes therapy settings. It recommends; a supplier or clinician decides.

## What's in this repository

1. **A working prototype** (`apps/web`, `server`, `packages/core`): the patient app (Snug Fit + Night Coach) and the Care Console, kept in sync live, so a check-in on a phone moves the patient up the supplier's queue within a second.
2. **The product website** (`apps/web/public/site/index.html`, served at `/site/index.html`): the full vision built by our team, including care packages, the product portfolio, the Comfort Graph and an insurance cost estimator. Its tools are illustrative simulations.

## Try it

**Online:** _[add your deployed link here]_ (see "Deploy" below).

**On your own computer:** requires [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/SissiLai361/Snug_demo.git
cd Snug_demo
npm install
npm run dev
```

Keep that terminal open. While it is running, these pages work in your browser (they will not open from GitHub, because they point to your own computer):

| Page | Local address |
|---|---|
| Start page | http://localhost:5173 |
| **Side-by-side demo** | http://localhost:5173/demo |
| Patient app | http://localhost:5173/patient |
| Care Console | http://localhost:5173/care |
| Product website | http://localhost:5173/site/index.html |

The face scan uses your webcam (browsers allow it on `localhost`). Phones only allow the camera on HTTPS sites, so to use a real phone, deploy first.

Other commands:

```bash
npm test        # 21 automated tests (core logic + server)
npm run build   # production build
npm start       # serves everything on http://localhost:8787
```

If no server is reachable, the web app runs in **demo mode**: data stays in that browser and syncs between its tabs. The badge in the corner shows which mode you're in.

### Deploy

| Option | Best for | How |
|---|---|---|
| **Netlify** (static) | A link judges can open any time | Add new site → Import from GitHub → this repo. `netlify.toml` sets everything. Runs in demo mode (no phone-to-laptop sync). |
| **Render** (with server) | Presenting with a real phone and a laptop | New → Blueprint → this repo. `render.yaml` sets everything. Live sync between devices. The free tier sleeps when idle; open it a minute early. |

## Demo walkthrough (about 60 seconds)

1. Open `/demo` (or `/care` on a laptop and `/patient` on a phone). Click **Reset demo**.
2. **Fit tab:** start the face scan. Snug finds 478 face points on the device and takes four measurements. Choose *Side* and *Mask leaked*, then **Compare mask styles** → *Nasal pillows, size M*, with all four styles rated underneath.
3. **Night Coach tab:** set hours to **2.6**, tap **Dry mouth** and **Mask leaked**, comfort **3**, then **Get my insight**. The coach explains that air is escaping through the mouth and suggests a chin strap. Tap **Request a fit check**.
4. **Care Console:** Mike jumps to the top as **Follow up**, with each reason and its points listed. Click **Ship chin strap** and his score drops.

The demo patients are fictional: **Mike**, 53, newly diagnosed (Snug Start); **Sarah**, 47, two years on therapy after losing 15% of her weight (Snug Optimize); plus Ana and Luis.

| Patient app | Care Console |
|---|---|
| ![Patient app screens](docs/screenshots/patient-app.png) | ![Care Console](docs/screenshots/care-console.png) |

## How it works

```
packages/core   Shared TypeScript logic, used by both server and browser:
                mask matching, Night Coach rules, dropout-risk score,
                Medicare adherence math, demo patients (with unit tests)
server          Node.js + Express + WebSocket. Holds demo data in memory,
                broadcasts every change, serves the built web app
apps/web        React + TypeScript + Vite: patient app, Care Console,
                side-by-side demo, and the product website
```

- **Face measurement** (`apps/web/src/patient/FaceScanner.tsx`, `packages/core/src/maskFit.ts`): Google's MediaPipe Face Landmarker runs in the browser and returns 478 points. The human iris is about 11.7 mm wide in almost all adults, so we use it as a built-in ruler to turn pixels into millimetres, then take the median of 30 frames. No image leaves the device.
- **Mask matching across four styles** (`maskFit.ts`): each style seals on a different part of the face, so each is scored and sized differently:

  | Style | Seals on | Sized from |
  |---|---|---|
  | Nasal pillows | Nostrils | Nose width |
  | Nasal | Nose bridge and upper lip | Nose bridge to base of nose |
  | Oronasal (full face) | Nose bridge to below the lower lip | Nose bridge to below the lower lip |
  | Total face | Around the edge of the face | Forehead to chin |

  Readable rules score every style for the person's sleep position, mouth breathing and main concern (for example, claustrophobia favours nasal pillows; mouth breathing favours oronasal; nose-bridge pressure favours pillows or total face), and the app shows all four with a rating and the reasons. Thresholds and weights are demo values, not a validated fitting tool.
- **Night Coach** (`coach.ts`): deterministic rules, so every reply is predictable and reviewable. No generative AI is used in this prototype.
- **Dropout-risk score** (`risk.ts`): plain rules, each with points and a reason a supplier can read: low or falling use, recent symptoms, low comfort, time left in the 90-day window, large weight change and open fit-check requests. A recent supplier fix lowers the score. Illustrative weights, not a validated clinical model.
- **Medicare rule** (`adherence.ts`): 4+ hours on at least 21 of any 30 consecutive nights within the first 90. Real coverage has other conditions too.

## Business model (proposed)

From our product website; all prices are proposed launch estimates and still need validation.

| Package | For | Proposed price |
|---|---|---|
| Snug Discover | People worried about their sleep | Free entry |
| **Snug Start** | Newly diagnosed, first 90 nights | $19/month launch rate + $699 PAP machine (one-time) |
| Snug Optimize | Existing CPAP users | $24/month launch rate |
| Snug 360 | Comprehensive ongoing support | $39/month launch rate |
| Snug Family | Household add-on | +$8/month |

The **Care Console** is licensed to equipment suppliers, whose revenue depends on patients passing the 90-day check. Hardware (Snug Clip $149, Snug Custom from $199) is planned.

## Limitations and safety

- Hackathon prototype with **fictional patients**. Not a medical device and not for clinical use.
- Demo data lives in server memory and resets on restart. No accounts, no real health data.
- Hours of use are typed in; a real product would read them from the CPAP machine.
- Measurements are approximate, and mask sizes vary by manufacturer. A supplier confirms every fit.
- Snug does not diagnose, and never changes pressure or other therapy settings.

## Roadmap

1. **Now:** Snug Fit, Night Coach and Care Console prototype (this repo).
2. **Next 3 months:** interview equipment suppliers and CPAP users; recruit a clinical advisor and a pilot site.
3. **By month 12:** a 50-patient pilot comparing 90-day use with usual care; first paid supplier trial; Snug Clip prototype.
4. **Later:** custom cushions, FDA pathway for sensor features, insurer partnerships.

## Team

- **Yijun (Sissi) Lai**, product & engineering · JHU Electrical & Computer Engineering
- **Katherine Dong**, clinical pilot & business · JHU Public Health & Economics

## Sources

- Pépin J-L et al. CPAP therapy termination rates by OSA phenotype: a French nationwide database analysis. *J Clin Med*, 2021.
- Patel SR et al. Variability in CPAP adherence by age and sex in 789,260 US patients. *JCSM*, 2021. [PMC7803941](https://pmc.ncbi.nlm.nih.gov/articles/PMC7803941/)
- Lebret M et al. Mask side-effects in long-term CPAP patients (InterfaceVent). *Respiratory Research*, 2021. [PubMed 33451313](https://pubmed.ncbi.nlm.nih.gov/33451313/)
- CMS Local Coverage Determination for PAP devices for obstructive sleep apnea (L33718).
