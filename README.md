# Snug

**Sleep apnea treatment you don't feel.**

Hackathon demo for the WiCS Hackathon 2026 (Johns Hopkins). Snug helps people get through their first 90 nights of CPAP: it fits the mask right on night one, hears what the machine can't (leaks, dry mouth), and turns each problem into a fix routed through the equipment supplier.

> Fictional patients. Demo logic only. Not a medical device, and Snug never changes therapy settings.

## What's in the demo

| Screen | URL | What it does |
|---|---|---|
| **Snug Fit** | `/patient` → Fit | Live face scan in the browser (MediaPipe Face Landmarker, 478 points). Uses the iris (~11.7 mm) as a ruler to measure nose width and face height, then matches a mask type and size across brands. Manual entry if there's no camera. |
| **Snug Coach** | `/patient` → Coach | Morning check-in (hours, symptoms, comfort) → one clear next step, a "Request a fit check" button, and progress toward Medicare's 90-day target. |
| **Progress** | `/patient` → Progress | 21-of-30 progress meter and nightly-use chart. |
| **Snug Care** | `/care` | Supplier console: patients ranked by a transparent dropout-risk score with every reason shown, usage chart, one-click actions, live activity feed. |
| **Side by side** | `/demo` | Phone and console on one screen, for presenting from one laptop. |

Snug Clip (sensor), Snug Custom, Adapt, Detect and Air are concepts on the team website, not in this demo.

## Run it locally

Needs Node 20+.

```bash
npm install
npm run dev
```

- Patient app: http://localhost:5173/patient
- Supplier console: http://localhost:5173/care
- Side by side: http://localhost:5173/demo

The camera works on `localhost`. To use a **phone**, deploy it (below) so it has HTTPS, because phone browsers only open the camera on secure sites.

If the server isn't running, the web app falls back to **offline demo mode**: data stays in that browser and syncs between its tabs (the badge in the corner says which mode you're in).

```bash
npm test          # 16 core tests + 4 server tests
npm run build     # production build
npm start         # serves the app + live sync on http://localhost:8787
```

## Deploy (phone + laptop demo)

**Render (free):** New → Blueprint → choose this repo. `render.yaml` builds everything and gives you one HTTPS URL. Open `/patient` on the phone and `/care` on the laptop. (The free tier sleeps when idle; open the URL a minute before you present.)

## Demo script (60 seconds)

1. Laptop on `/care`, phone on `/patient`. Press **Reset demo** first.
2. **Fit tab:** "Snug Fit scans Mike's face on his phone. 478 points, all on the device." → pick *Side*, *Mask leaked* → **Get my mask match** → *Nasal pillows, size M*.
3. **Coach tab:** hours **2.6**, tap **Dry mouth** + **Mask leaked**, comfort **3** → **Get my insight** → "Air is escaping through your mouth…" → **Request a fit check**.
4. **Laptop:** Mike jumps to the top as **Follow up**, with the reasons listed. Click **Ship chin strap** and the score drops.
5. Close: "The patient feels heard, and the supplier keeps the patient."

## How it's built

```
packages/core   Shared TypeScript logic: mask matching, Night Coach rules,
                risk score, Medicare adherence math, demo patients (+ tests)
server          Express + WebSocket. Holds demo state in memory, broadcasts
                every change, serves the built web app
apps/web        React + Vite. Patient app, Snug Care console, demo view
```

- **Risk score** (`packages/core/src/risk.ts`): plain rules with points and a reason for each (low use, falling use, recent symptoms, low comfort, time left in the 90-day window, weight change, fit-check request; a recent supplier fix lowers it). Illustrative weights, not a validated model.
- **Mask matching** (`packages/core/src/maskFit.ts`): demo thresholds; a supplier or clinician confirms every recommendation.
- **Medicare rule** (`packages/core/src/adherence.ts`): 4+ hours on 21 of any 30 consecutive nights within the first 90. Coverage has other conditions too.

## Team

Yijun (Sissi) Lai, product & engineering · Katherine Dong, clinical pilot & business
