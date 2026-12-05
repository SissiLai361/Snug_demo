import { useState } from "react";
import { SYMPTOM_LABEL, type CoachReply, type Patient, type Symptom } from "@snug/core";
import { api } from "../data";

const CHOICES: Symptom[] = ["dry_mouth", "mask_leak", "facial_pressure", "claustrophobia", "none"];

export function CheckIn({ patient, onGoFit }: { patient: Patient; onGoFit: () => void }) {
  const [hours, setHours] = useState(4);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [comfort, setComfort] = useState(5);
  const [reply, setReply] = useState<CoachReply | null>(null);
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggle = (s: Symptom) =>
    setSymptoms((cur) =>
      s === "none" ? ["none"] : cur.includes(s) ? cur.filter((x) => x !== s) : [...cur.filter((x) => x !== "none"), s],
    );

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      setReply(await api.checkin(patient.id, { hours, symptoms, comfort }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const ask = async () => {
    const reason = symptoms.filter((s) => s !== "none").map((s) => SYMPTOM_LABEL[s]).join(" + ") || "Comfort problem";
    await api.fitCheck(patient.id, reason);
    setRequested(true);
  };

  if (reply) {
    return (
      <section className="stack">
        <p className="eyebrow">Snug Night Coach</p>
        <div className="card coach">
          <h2>{reply.headline}</h2>
          <p>{reply.message}</p>
          {reply.tips.length > 0 && (
            <ul className="tips">
              {reply.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
        {reply.suggestFitCheck &&
          (requested ? (
            <p className="card ok">Your supplier has been asked for a fit check. They’ll be in touch.</p>
          ) : (
            <button className="btn primary" onClick={ask}>
              Request a fit check
            </button>
          ))}
        <button className="btn ghost" onClick={onGoFit}>
          Re-check my mask fit
        </button>
        <p className="progress-line">{reply.progress}</p>
        <p className="muted small">{reply.safety}</p>
        <button className="btn link" onClick={() => { setReply(null); setRequested(false); setSymptoms([]); }}>
          New check-in
        </button>
      </section>
    );
  }

  return (
    <section className="stack">
      <h1 className="greet">Good morning, {patient.name}.</h1>
      <p className="muted">How was night {patient.currentNight}?</p>

      <div className="card">
        <label className="field-label" htmlFor="hours">
          Hours with your mask: <strong>{hours.toFixed(1)} h</strong>
        </label>
        <input id="hours" type="range" min={0} max={9} step={0.1} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        <p className="muted small">In the full product this comes from the CPAP machine automatically.</p>
      </div>

      <div className="card">
        <p className="field-label">Anything bother you?</p>
        <div className="chips">
          {CHOICES.map((s) => (
            <button key={s} className={symptoms.includes(s) ? "chip on" : "chip"} aria-pressed={symptoms.includes(s)} onClick={() => toggle(s)}>
              {SYMPTOM_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <label className="field-label" htmlFor="comfort">
          Comfort: <strong>{comfort}/10</strong>
        </label>
        <input id="comfort" type="range" min={0} max={10} step={1} value={comfort} onChange={(e) => setComfort(Number(e.target.value))} />
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn primary" onClick={submit} disabled={busy}>
        {busy ? "Sending…" : "Get my insight"}
      </button>
    </section>
  );
}
