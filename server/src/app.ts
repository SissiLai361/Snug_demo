import express, { type Request, type Response } from "express";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import {
  careAction,
  computeRisk,
  requestFitCheck,
  saveFit,
  seedState,
  submitCheckIn,
  type CareActionType,
  type MaskType,
  type Risk,
  type SleepPosition,
  type SnugState,
  type Symptom,
} from "@snug/core";

const SYMPTOMS: Symptom[] = ["dry_mouth", "mask_leak", "facial_pressure", "claustrophobia", "none"];
const POSITIONS: SleepPosition[] = ["side", "back", "stomach"];
const ACTIONS: CareActionType[] = ["refit", "chin_strap", "humidifier_tips", "call", "reviewed"];

export interface Snapshot {
  type: "state";
  state: SnugState;
  risks: Record<string, Risk>;
}

class BadRequest extends Error {}

const num = (v: unknown, name: string, min: number, max: number): number => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new BadRequest(`${name} must be a number from ${min} to ${max}`);
  return n;
};
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], name: string): T => {
  if (typeof v !== "string" || !allowed.includes(v as T)) throw new BadRequest(`${name} must be one of: ${allowed.join(", ")}`);
  return v as T;
};

export function createSnugServer() {
  let state = seedState();
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  const snapshot = (): Snapshot => ({
    type: "state",
    state,
    risks: Object.fromEntries(Object.values(state.patients).map((p) => [p.id, computeRisk(p)])),
  });

  const server = createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });
  const broadcast = () => {
    const msg = JSON.stringify(snapshot());
    for (const c of wss.clients) if (c.readyState === WebSocket.OPEN) c.send(msg);
  };
  wss.on("connection", (socket) => socket.send(JSON.stringify(snapshot())));

  const patientId = (req: Request) => {
    const id = String(req.params.id);
    if (!state.patients[id]) throw new BadRequest(`Unknown patient: ${id}`);
    return id;
  };

  const route =
    (fn: (req: Request) => unknown) =>
    (req: Request, res: Response) => {
      try {
        const body = fn(req);
        broadcast();
        res.json({ ok: true, ...(body as object), ...snapshot() });
      } catch (e) {
        const status = e instanceof BadRequest ? 400 : 500;
        res.status(status).json({ ok: false, error: (e as Error).message });
      }
    };

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/state", (_req, res) => res.json(snapshot()));

  app.post(
    "/api/patients/:id/checkin",
    route((req) => {
      const id = patientId(req);
      const b = req.body ?? {};
      const symptoms = Array.isArray(b.symptoms) ? b.symptoms.map((s: unknown) => oneOf(s, SYMPTOMS, "symptom")) : [];
      const result = submitCheckIn(state, id, {
        hours: num(b.hours, "hours", 0, 12),
        comfort: num(b.comfort, "comfort", 0, 10),
        symptoms,
      });
      state = result.state;
      return { reply: result.reply };
    }),
  );

  app.post(
    "/api/patients/:id/fit",
    route((req) => {
      const id = patientId(req);
      const m = req.body?.measurements ?? {};
      const p = req.body?.preferences ?? {};
      const result = saveFit(
        state,
        id,
        {
          noseWidthMm: num(m.noseWidthMm, "noseWidthMm", 15, 70),
          noseHeightMm: num(m.noseHeightMm, "noseHeightMm", 25, 90),
          bridgeToLipMm: num(m.bridgeToLipMm, "bridgeToLipMm", 50, 140),
          faceHeightMm: num(m.faceHeightMm, "faceHeightMm", 120, 260),
          source: m.source === "camera" ? "camera" : "manual",
        },
        {
          sleepPosition: oneOf(p.sleepPosition, POSITIONS, "sleepPosition"),
          concern: oneOf(p.concern, SYMPTOMS, "concern"),
          mouthBreather: Boolean(p.mouthBreather),
        },
      );
      state = result.state;
      return { fit: result.fit };
    }),
  );

  app.post(
    "/api/patients/:id/fit-check",
    route((req) => {
      const reason = String(req.body?.reason ?? "Comfort problem").slice(0, 140);
      state = requestFitCheck(state, patientId(req), reason);
      return {};
    }),
  );

  app.post(
    "/api/patients/:id/actions",
    route((req) => {
      state = careAction(state, patientId(req), oneOf(req.body?.type, ACTIONS, "type"));
      return {};
    }),
  );

  app.post(
    "/api/reset",
    route(() => {
      state = seedState();
      return {};
    }),
  );

  // Serve the built web app when it exists (production / single deploy).
  const here = dirname(fileURLToPath(import.meta.url));
  const webDist = join(here, "../../apps/web/dist");
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api|ws).*/, (_req, res) => res.sendFile(join(webDist, "index.html")));
  }

  return { app, server, wss };
}

export type { MaskType };
