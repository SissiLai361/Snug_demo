import { useEffect, useRef, useState } from "react";
import {
  computeAdherence,
  MASK_LABEL,
  NIGHTS_NEEDED,
  SYMPTOM_LABEL,
  type CareActionType,
  type Patient,
  type Risk,
  type RiskLevel,
} from "@snug/core";
import { api, useSnug } from "../data";
import { BackLink, HomeLink, ModeBadge, RiskPill, timeAgo, UsageChart } from "../ui";

const ACTIONS: [CareActionType, string][] = [
  ["chin_strap", "Ship chin strap"],
  ["refit", "Schedule mask refit"],
  ["humidifier_tips", "Send humidifier tips"],
  ["call", "Book support call"],
  ["reviewed", "Mark reviewed"],
];

export function CareConsole() {
  const { snapshot, mode } = useSnug();
  const [selected, setSelected] = useState<string | null>(null);
  const [flash, setFlash] = useState<Record<string, boolean>>({});
  const prevLevels = useRef<Record<string, RiskLevel>>({});

  // Briefly highlight a row whose risk level changed.
  useEffect(() => {
    if (!snapshot) return;
    const changed: Record<string, boolean> = {};
    for (const [id, r] of Object.entries(snapshot.risks)) {
      if (prevLevels.current[id] && prevLevels.current[id] !== r.level) changed[id] = true;
      prevLevels.current[id] = r.level;
    }
    if (Object.keys(changed).length) {
      setFlash(changed);
      const t = setTimeout(() => setFlash({}), 2600);
      return () => clearTimeout(t);
    }
  }, [snapshot]);

  if (!snapshot) return <div className="console loading">Loading…</div>;
  const { state, risks } = snapshot;
  const rows = Object.values(state.patients).sort((a, b) => risks[b.id].score - risks[a.id].score);
  const current = state.patients[selected ?? rows[0].id];
  const counts = { high: 0, medium: 0, low: 0 };
  rows.forEach((p) => counts[risks[p.id].level]++);
  const openRequests = rows.filter((p) => p.fitCheckRequest).length;

  return (
    <div className="console">
      <header className="console-top">
        <div className="row">
          <HomeLink size={30} />
          <span className="console-title">Care Console</span>
          <span className="muted console-sub">· Equipment supplier workspace · fictional patients</span>
        </div>
        <div className="row">
          <ModeBadge mode={mode} />
          <BackLink />
          <button className="btn ghost small" onClick={() => api.reset()}>
            Reset demo
          </button>
        </div>
      </header>

      <section className="kpis">
        <div className="kpi"><span className="kpi-num">{counts.high}</span> need follow-up</div>
        <div className="kpi"><span className="kpi-num">{counts.medium}</span> to watch</div>
        <div className="kpi"><span className="kpi-num">{counts.low}</span> on track</div>
        <div className="kpi"><span className="kpi-num">{openRequests}</span> fit-check requests</div>
      </section>

      <div className="console-grid">
        <section className="panel queue">
          <h2>Patient queue</h2>
          <p className="muted small">Ranked by dropout risk. Transparent rules, not a validated clinical model.</p>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Plan · night</th>
                <th className="num-col">7-night avg</th>
                <th className="concern-col">Latest concern</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const a = computeAdherence(p.nights);
                const r = risks[p.id];
                const last = p.checkins[p.checkins.length - 1];
                const concern = last?.symptoms.filter((s) => s !== "none").map((s) => SYMPTOM_LABEL[s]).join(", ") || "None";
                return (
                  <tr
                    key={p.id}
                    className={`${current.id === p.id ? "selected" : ""} ${flash[p.id] ? "flash" : ""}`}
                    onClick={() => setSelected(p.id)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && setSelected(p.id)}
                  >
                    <td>
                      <strong>{p.name}</strong>, {p.age}
                      {p.fitCheckRequest && <span className="flag">Fit check requested</span>}
                    </td>
                    <td>{p.plan} · {p.phase === "start" ? `${p.currentNight - 1}/90` : "long-term"}</td>
                    <td className="num-col">{a.last7Avg} h</td>
                    <td className="concern-col">{concern}</td>
                    <td>
                      <RiskPill level={r.level} label={r.label} /> <span className="score">{r.score}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>

          <h3>Live activity</h3>
          <ul className="activity">
            {state.activity.length === 0 && <li className="muted">Waiting for patient check-ins…</li>}
            {state.activity.slice(0, 8).map((e) => (
              <li key={e.id}>
                <span className="muted small">{timeAgo(e.at)}</span> {e.text}
              </li>
            ))}
          </ul>
        </section>

        <PatientDetail patient={current} risk={risks[current.id]} />
      </div>
    </div>
  );
}

function PatientDetail({ patient: p, risk }: { patient: Patient; risk: Risk }) {
  const a = computeAdherence(p.nights);
  const [busy, setBusy] = useState<CareActionType | null>(null);
  const act = async (t: CareActionType) => {
    setBusy(t);
    try {
      await api.action(p.id, t);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="panel detail" aria-live="polite">
      <div className="detail-head">
        <div>
          <h2>
            {p.name}, {p.age}
          </h2>
          <p className="muted small">{p.note}</p>
        </div>
        <RiskPill level={risk.level} label={`${risk.label} · ${risk.score}`} />
      </div>

      {p.fitCheckRequest && (
        <div className="request">
          <strong>Fit check requested</strong> {timeAgo(p.fitCheckRequest.at)}: {p.fitCheckRequest.reason}
        </div>
      )}

      <h3>Why this score</h3>
      {risk.factors.length === 0 ? (
        <p className="muted">No risk signals.</p>
      ) : (
        <ul className="factors">
          {risk.factors.map((f) => (
            <li key={f.reason}>
              <span className={f.points < 0 ? "pts neg" : "pts"}>{f.points > 0 ? `+${f.points}` : f.points}</span> {f.reason}
            </li>
          ))}
        </ul>
      )}

      <h3>Nightly use</h3>
      <UsageChart nights={p.nights} height={140} />
      <div className="stat-row">
        {p.phase === "start" && (
          <span>
            <strong>{Math.min(a.bestWindowCount, NIGHTS_NEEDED)}/{NIGHTS_NEEDED}</strong> good nights in best 30
          </span>
        )}
        {p.phase === "start" && (
          <span>
            <strong>{a.nightsLeftInTrial}</strong> nights left of 90
          </span>
        )}
        <span>
          <strong>{a.last7Avg} h</strong> this week
        </span>
      </div>

      <h3>Mask</h3>
      <p>
        {p.fit
          ? `Snug Fit: ${MASK_LABEL[p.fit.maskType]}, size ${p.fit.size}${p.fit.chinStrap ? " + chin strap" : ""} (${p.fit.options[0]?.sizedBy ?? ""}; ${p.fit.measurements.source === "camera" ? "face scan" : "entered by hand"})`
          : `${MASK_LABEL[p.currentMask]} · no Snug Fit scan yet`}
      </p>

      <h3>Actions</h3>
      <div className="actions">
        {ACTIONS.map(([t, label]) => (
          <button key={t} className={t === "reviewed" ? "btn ghost small" : "btn primary small"} disabled={busy !== null} onClick={() => act(t)}>
            {busy === t ? "…" : label}
          </button>
        ))}
      </div>
      {p.actions.length > 0 && (
        <ul className="history">
          {[...p.actions].reverse().slice(0, 4).map((x) => (
            <li key={x.id}>
              {x.label} <span className="muted small">{timeAgo(x.at)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">Snug never changes therapy settings. Clinical decisions stay with the care team.</p>
    </section>
  );
}
