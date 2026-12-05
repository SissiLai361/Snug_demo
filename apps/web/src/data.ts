import { useEffect, useState } from "react";
import {
  careAction,
  computeRisk,
  requestFitCheck,
  saveFit,
  seedState,
  submitCheckIn,
  type CareActionType,
  type CheckInInput,
  type CoachReply,
  type FitMeasurements,
  type FitPreferences,
  type FitResult,
  type Risk,
  type SnugState,
} from "@snug/core";

/**
 * Data layer. "live" talks to the Snug server over REST + WebSocket so a phone
 * and a laptop stay in sync. If no server is reachable it falls back to
 * "local" mode: state lives in this browser and syncs across tabs.
 */
export interface Snapshot {
  state: SnugState;
  risks: Record<string, Risk>;
}
export type Mode = "connecting" | "live" | "local";

type Listener = () => void;
const listeners = new Set<Listener>();
let snapshot: Snapshot | null = null;
let mode: Mode = "connecting";
const emit = () => listeners.forEach((l) => l());

const withRisks = (state: SnugState): Snapshot => ({
  state,
  risks: Object.fromEntries(Object.values(state.patients).map((p) => [p.id, computeRisk(p)])),
});

// ---- local fallback -------------------------------------------------------
const LS_KEY = "snug-demo-state";
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("snug-demo") : null;

function loadLocal(): SnugState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as SnugState;
  } catch {
    /* storage unavailable */
  }
  return seedState();
}
function setLocal(state: SnugState) {
  snapshot = withRisks(state);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  channel?.postMessage(state);
  emit();
}
channel?.addEventListener("message", (e) => {
  if (mode !== "local") return;
  snapshot = withRisks(e.data as SnugState);
  emit();
});

function startLocal() {
  mode = "local";
  snapshot = withRisks(loadLocal());
  emit();
}

// ---- live connection ------------------------------------------------------
let started = false;
function start() {
  if (started) return;
  started = true;
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  let opened = false;
  const connect = () => {
    const ws = new WebSocket(`${proto}//${location.host}/ws`);
    ws.onopen = () => {
      opened = true;
      mode = "live";
      emit();
    };
    ws.onmessage = (m) => {
      const data = JSON.parse(m.data);
      if (data.type === "state") {
        snapshot = { state: data.state, risks: data.risks };
        emit();
      }
    };
    ws.onclose = () => {
      if (opened && mode === "live") setTimeout(connect, 1500); // reconnect
    };
  };
  connect();
  setTimeout(() => {
    if (!opened) startLocal();
  }, 2500);
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error ?? "Request failed");
  snapshot = { state: json.state, risks: json.risks };
  emit();
  return json as T;
}

const current = () => {
  if (!snapshot) throw new Error("Not loaded yet");
  return snapshot.state;
};

export const api = {
  async checkin(patientId: string, input: CheckInInput): Promise<CoachReply> {
    if (mode === "live") return (await post<{ reply: CoachReply }>(`/api/patients/${patientId}/checkin`, input)).reply;
    const r = submitCheckIn(current(), patientId, input);
    setLocal(r.state);
    return r.reply;
  },
  async fit(patientId: string, measurements: FitMeasurements, preferences: FitPreferences): Promise<FitResult> {
    if (mode === "live")
      return (await post<{ fit: FitResult }>(`/api/patients/${patientId}/fit`, { measurements, preferences })).fit;
    const r = saveFit(current(), patientId, measurements, preferences);
    setLocal(r.state);
    return r.fit;
  },
  async fitCheck(patientId: string, reason: string) {
    if (mode === "live") return void (await post(`/api/patients/${patientId}/fit-check`, { reason }));
    setLocal(requestFitCheck(current(), patientId, reason));
  },
  async action(patientId: string, type: CareActionType) {
    if (mode === "live") return void (await post(`/api/patients/${patientId}/actions`, { type }));
    setLocal(careAction(current(), patientId, type));
  },
  async reset() {
    if (mode === "live") return void (await post(`/api/reset`, {}));
    setLocal(seedState());
  },
};

export function useSnug(): { snapshot: Snapshot | null; mode: Mode } {
  const [, force] = useState(0);
  useEffect(() => {
    start();
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return { snapshot, mode };
}
