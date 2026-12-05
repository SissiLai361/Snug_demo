import { useState } from "react";
import {
  MASK_DESCRIPTION,
  MASK_LABEL,
  MASK_SHORT,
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

type Dim = keyof Omit<FitMeasurements, "source">;
const FIELDS: [Dim, string, number, number][] = [
  ["noseWidthMm", "Nose width (nasal pillows)", 20, 55],
  ["noseHeightMm", "Nose bridge to base of nose (nasal mask)", 30, 75],
  ["bridgeToLipMm", "Nose bridge to below lower lip (oronasal)", 60, 120],
  ["faceHeightMm", "Forehead to chin (total face)", 140, 230],
];

export function FitScreen({ patient }: { patient: Patient }) {
  const [measurements, setMeasurements] = useState<FitMeasurements | null>(null);
  const [manual, setManual] = useState(false);
  const [dims, setDims] = useState<Record<Dim, number>>({ noseWidthMm: 34, noseHeightMm: 50, bridgeToLipMm: 86, faceHeightMm: 185 });
  const [position, setPosition] = useState<SleepPosition>(patient.sleepPosition);
  const [concern, setConcern] = useState<Symptom>("mask_leak");
  const [mouth, setMouth] = useState(false);
  const [result, setResult] = useState<FitResult | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    const m = measurements ?? { ...dims, source: "manual" as const };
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
          <p className="muted small match-desc">{MASK_DESCRIPTION[result.maskType]}</p>
          <ul className="tips">
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>

        <p className="field-label">All four styles, for you</p>
        <div className="styles">
          {result.options.map((o) => (
            <details key={o.maskType} className={`style-row rating-${o.rating.replace(/\s/g, "-").toLowerCase()}`}>
              <summary>
                <span className="style-name">{MASK_SHORT[o.maskType]}</span>
                <span className="style-size">Size {o.size}</span>
                <span className="style-rating">{o.rating}</span>
              </summary>
              <p className="muted small">{MASK_DESCRIPTION[o.maskType]}</p>
              <p className="small">Sized by {o.sizedBy}.</p>
              {o.notes.length > 0 && (
                <ul className="tips small">
                  {o.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}
            </details>
          ))}
        </div>
        <p className="muted small">
          Works across mask brands. Each style is sized from a different measurement, and real sizes vary by manufacturer. Your
          supplier confirms the final choice; this is a demo rule, not a validated fitting tool.
        </p>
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
      <p className="muted">
        We compare all four mask styles: nasal pillows, nasal, oronasal (full face) and total face. Each one seals on a
        different part of your face, so each is sized from a different measurement.
      </p>

      {!manual && !measurements && <FaceScanner onMeasured={setMeasurements} />}
      {measurements && (
        <div className="card ok">
          <p>Measured from your face scan:</p>
          <p className="small">
            Nose width {measurements.noseWidthMm} mm · nose height {measurements.noseHeightMm} mm · bridge to below lip{" "}
            {measurements.bridgeToLipMm} mm · forehead to chin {measurements.faceHeightMm} mm
          </p>
        </div>
      )}
      {!measurements && (
        <button className="btn link" onClick={() => setManual((v) => !v)}>
          {manual ? "Use the camera instead" : "No camera? Enter measurements by hand"}
        </button>
      )}
      {manual && !measurements && (
        <div className="card two">
          {FIELDS.map(([k, label, min, max]) => (
            <label key={k}>
              {label}, mm
              <input type="number" min={min} max={max} value={dims[k]} onChange={(e) => setDims((d) => ({ ...d, [k]: Number(e.target.value) }))} />
            </label>
          ))}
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
        Compare mask styles
      </button>
    </section>
  );
}
