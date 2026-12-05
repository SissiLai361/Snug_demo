import { computeAdherence, MASK_LABEL, NIGHTS_NEEDED, type Patient } from "@snug/core";
import { UsageChart } from "../ui";

export function Progress({ patient }: { patient: Patient }) {
  const a = computeAdherence(patient.nights);
  const start = patient.phase === "start";
  return (
    <section className="stack">
      <p className="eyebrow">{start ? "Your first 90 nights" : "Your recent nights"}</p>
      {start && (
        <div className="card big-stat">
          <p className="num">
            {Math.min(a.bestWindowCount, NIGHTS_NEEDED)}
            <span>/{NIGHTS_NEEDED}</span>
          </p>
          <p>
            {a.met
              ? "You’ve met the 90-day usage target."
              : `good nights (4+ h) in your best 30-night stretch. ${a.nightsLeftInTrial} nights left to reach 21.`}
          </p>
          <div className="meter" aria-hidden="true">
            <div style={{ width: `${Math.min(100, (a.bestWindowCount / NIGHTS_NEEDED) * 100)}%` }} />
          </div>
        </div>
      )}
      <div className="card">
        <p className="field-label">Last {Math.min(30, patient.nights.length)} nights</p>
        <UsageChart nights={patient.nights} width={340} height={130} />
        <p className="muted small">
          This week: {a.last7Avg} h a night
          {a.trend !== 0 && ` (${a.trend > 0 ? "up" : "down"} ${Math.abs(a.trend)} h lately)`}
        </p>
      </div>
      <div className="card">
        <p className="field-label">Your mask</p>
        {patient.fit ? (
          <p>
            {MASK_LABEL[patient.fit.maskType]}, size {patient.fit.size}
            {patient.fit.chinStrap && " + chin strap"} · from Snug Fit
          </p>
        ) : (
          <p>{MASK_LABEL[patient.currentMask]} · no Snug Fit scan yet</p>
        )}
      </div>
      <p className="muted small">Medicare’s rule: 4+ hours on 21 of 30 nights in a row, within the first 90 nights. Coverage has other conditions too.</p>
    </section>
  );
}
