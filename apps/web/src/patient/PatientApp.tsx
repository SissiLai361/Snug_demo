import { useState } from "react";
import { MASK_LABEL } from "@snug/core";
import { useSnug } from "../data";
import { BackLink, HomeLink, ModeBadge } from "../ui";
import { CheckIn } from "./CheckIn";
import { FitScreen } from "./FitScreen";
import { Progress } from "./Progress";

type Tab = "today" | "fit" | "progress";

export function PatientApp() {
  const { snapshot, mode } = useSnug();
  const params = new URLSearchParams(location.search);
  const [patientId, setPatientId] = useState(params.get("p") ?? "mike");
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) ?? "today");

  if (!snapshot) return <div className="phone loading">Loading…</div>;
  const patient = snapshot.state.patients[patientId] ?? Object.values(snapshot.state.patients)[0];

  return (
    <div className="phone">
      <header className="phone-top">
        <HomeLink size={28} />
        <div className="row">
          <ModeBadge mode={mode} />
          <BackLink />
        </div>
      </header>
      <div className="demo-switch">
        <label>
          Demo patient{" "}
          <select value={patient.id} onChange={(e) => setPatientId(e.target.value)}>
            {Object.values(snapshot.state.patients).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}, {p.age}
              </option>
            ))}
          </select>
        </label>
        <span className="muted small">Snug {patient.plan} · {MASK_LABEL[patient.fit?.maskType ?? patient.currentMask]}</span>
      </div>

      <main className="phone-body">
        {tab === "today" && <CheckIn key={patient.id} patient={patient} onGoFit={() => setTab("fit")} />}
        {tab === "fit" && <FitScreen key={patient.id} patient={patient} />}
        {tab === "progress" && <Progress patient={patient} />}
      </main>

      <nav className="tabs" aria-label="Snug sections">
        {(
          [
            ["today", "Night Coach"],
            ["fit", "Fit"],
            ["progress", "Progress"],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <button key={t} className={tab === t ? "tab active" : "tab"} onClick={() => setTab(t)} aria-current={tab === t}>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
