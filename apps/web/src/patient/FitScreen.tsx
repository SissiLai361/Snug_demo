import { useState } from "react";
import {
  MASK_LABEL,
  SYMPTOM_LABEL,
  type FitMeasurements,
  type FitResult,
  type Patient,
  type SleepPosition,
  type Symptom,
} from "@snug/core";
import { api } from "../data";
import { FaceScanner } from "./FaceScanner";

const POSITIONS: [SleepPosition, string][] = [
  ["side", "Side"],
  ["back", "Back"],
  ["stomach", "Stomach"],
];
const CONCERNS: Symptom[] = ["mask_leak", "dry_mouth", "facial_pressure", "claustrophobia", "none"];

export function FitScreen({ patient }: { patient: Patient }) {
  const [measurements, setMeasurements] = useState<FitMeasurements | null>(null);
  const [manual, setManual] = useState(false);
  const [nose, setNose] = useState(35);
  const [height, setHeight] = useState(115);
  const [position, setPosition] = useState<SleepPosition>(patient.sleepPosition);
  const [concern, setConcern] = useState<Symptom>("mask_leak");
  const [mouth, setMouth] = useState(false);
  const [result, setResult] = useState<FitResult | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    const m = measurements ?? { noseWidthMm: nose, faceHeightMm: height, source: "manual" as const };
    setError("");
    try {
      setResult(await api.fit(patient.id, m, { sleepPosition: position, concern, mouthBreather: mouth }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (result) {
    return (
      <section className="stack">
        <p className="eyebrow">Snug Fit · your match</p>
        <div className="card match">
          <p className="match-type">{MASK_LABEL[result.maskType]}</p>
          <p className="match-size">
            Size {result.size}
            {result.chinStrap && " + chin strap"}
          </p>
          <ul className="tips">
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {result.alternative && <p className="muted small">Also worth trying: {MASK_LABEL[result.alternative].toLowerCase()}.</p>}
        </div>
        <p className="muted small">Works across mask brands. Your supplier confirms the final choice; this is a demo matching rule, not a validated fitting tool.</p>
        <button className="btn ghost" onClick={() => { setResult(null); setMeasurements(null); }}>
          Scan again
        </button>
      </section>
    );
  }

  return (
    <section className="stack">
      <p className="eyebrow">Snug Fit</p>
      <h1 className="greet">Find a mask that fits.</h1>

      {!manual && !measurements && <FaceScanner onMeasured={setMeasurements} />}
      {measurements && (
        <p className="card ok">
          Measured: nose {measurements.noseWidthMm} mm · face height {measurements.faceHeightMm} mm
        </p>
      )}
      {!measurements && (
        <button className="btn link" onClick={() => setManual((v) => !v)}>
          {manual ? "Use the camera instead" : "No camera? Enter measurements by hand"}
        </button>
      )}
      {manual && !measurements && (
        <div className="card two">
          <label>
            Nose width (mm)
            <input type="number" min={20} max={55} value={nose} onChange={(e) => setNose(Number(e.target.value))} />
          </label>
          <label>
            Face height, nose bridge to chin (mm)
            <input type="number" min={80} max={150} value={height} onChange={(e) => setHeight(Number(e.target.value))} />
          </label>
        </div>
      )}

      <div className="card">
        <p className="field-label">How do you usually sleep?</p>
        <div className="chips">
          {POSITIONS.map(([v, l]) => (
            <button key={v} className={position === v ? "chip on" : "chip"} aria-pressed={position === v} onClick={() => setPosition(v)}>
              {l}
            </button>
          ))}
        </div>
        <p className="field-label">Main comfort concern</p>
        <div className="chips">
          {CONCERNS.map((c) => (
            <button key={c} className={concern === c ? "chip on" : "chip"} aria-pressed={concern === c} onClick={() => setConcern(c)}>
              {c === "none" ? "None" : SYMPTOM_LABEL[c]}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={mouth} onChange={(e) => setMouth(e.target.checked)} /> I often wake with my mouth open
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn primary" onClick={run} disabled={!measurements && !manual}>
        Get my mask match
      </button>
    </section>
  );
}
