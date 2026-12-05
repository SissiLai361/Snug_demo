import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { WebSocket } from "ws";
import { createSnugServer } from "./app.js";

const { server, wss } = createSnugServer();
let base = "";

beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  wss.close();
  await new Promise((r) => server.close(r));
});

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe("Snug server", () => {
  it("returns the seeded state with risk scores", async () => {
    const res = await fetch(base + "/api/state");
    const json = await res.json();
    expect(Object.keys(json.state.patients)).toEqual(["mike", "sarah", "ana", "luis"]);
    expect(json.risks.ana.level).toBe("low");
  });

  it("pushes a live update to the console when a patient checks in", async () => {
    const ws = new WebSocket(base.replace("http", "ws") + "/ws");
    const messages: any[] = [];
    await new Promise<void>((resolve) => {
      ws.on("message", (m) => {
        messages.push(JSON.parse(String(m)));
        if (messages.length === 2) resolve();
        if (messages.length === 1) post("/api/patients/mike/checkin", { hours: 2.6, symptoms: ["dry_mouth", "mask_leak"], comfort: 3 });
      });
    });
    ws.close();
    expect(messages[1].risks.mike.level).toBe("high");
    expect(messages[1].state.activity[0].text).toContain("Mike");
  });

  it("rejects bad input", async () => {
    const res = await post("/api/patients/mike/checkin", { hours: 99, symptoms: [], comfort: 5 });
    expect(res.status).toBe(400);
    const res2 = await post("/api/patients/nobody/actions", { type: "refit" });
    expect(res2.status).toBe(400);
  });

  it("records a supplier action and can reset", async () => {
    const res = await post("/api/patients/mike/actions", { type: "chin_strap" });
    const json = await res.json();
    expect(json.state.patients.mike.actions.at(-1).type).toBe("chin_strap");
    const reset = await (await post("/api/reset", {})).json();
    expect(reset.state.patients.mike.actions).toHaveLength(0);
  });
});
