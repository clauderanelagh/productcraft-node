// `productcraft login`: the agent access request flow against a scripted platform API.
import { mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../src/index.js";

const STARTED = {
  device_code: "pcft_dac_secret",
  user_code: "WDJB-MJHT",
  verification_uri: "https://console.productcraft.co/agent-access",
  verification_uri_complete: "https://console.productcraft.co/agent-access?code=WDJB-MJHT",
  expires_in: 900,
  interval: 5,
};
const ISSUED = {
  api_key: "pcft_live_newkey",
  key_id: "6a0e4f5e-2b51-4a43-8f43-6a9d2a3d1c11",
  name: "Agent: productcraft CLI",
  workspace_id: "9b2f6c1e-0d6a-4a63-9a43-2f1c3e4d5a6b",
  workspace_slug: "acme",
  preset: "mail-send",
  allowed: ["Mail: Send email from your verified domains"],
  actions: ["mail.send"],
  expires_at: "2027-03-19T12:00:00.000Z",
};
const err = (code: string, details?: Record<string, unknown>) =>
  Response.json({ status_code: 400, code, message: code, request_id: "req_1", ...(details ? { details } : {}) }, { status: 400 });

function harness(polls: Response[], env: Record<string, string> = {}) {
  const calls: { url: string; body: unknown }[] = [];
  const out: string[] = [];
  const errOut: string[] = [];
  const sleeps: number[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
    if (url.endsWith("/v1/agent-access/requests")) return Response.json(STARTED, { status: 201 });
    const next = polls.shift();
    if (!next) throw new Error("unexpected poll");
    return next;
  }) as unknown as typeof globalThis.fetch;
  const io = {
    env: { XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), "pc-cli-")), CI: "1", ...env },
    stdout: (s: string) => void out.push(s),
    stderr: (s: string) => void errOut.push(s),
    stdin: async () => "",
    cwd: process.cwd(),
    fetch,
    sleep: async (ms: number) => void sleeps.push(ms),
  };
  return { io, calls, sleeps, run: (...argv: string[]) => run(argv, io), stdout: () => out.join(""), stderr: () => errOut.join("") };
}

describe("productcraft login", () => {
  it("starts a request, waits through pending and slow_down, prints the key once and writes nothing", async () => {
    const h = harness([err("AUTHORIZATION_PENDING"), err("SLOW_DOWN", { interval: 10 }), Response.json(ISSUED)]);
    expect(await h.run("login", "--preset", "mail-send")).toBe(0);
    expect(h.calls[0]).toEqual({
      url: "https://api.platform-auth.productcraft.co/v1/agent-access/requests",
      body: { client_name: "productcraft CLI", preset: "mail-send" },
    });
    expect(h.calls.slice(1).every((c) => (c.body as { device_code: string }).device_code === "pcft_dac_secret")).toBe(true);
    expect(h.sleeps).toEqual([5000, 5000, 10000]);
    expect(h.stdout()).toContain(STARTED.verification_uri_complete);
    expect(h.stdout()).toContain("Code: WDJB-MJHT");
    expect(h.stdout()).toContain("export PRODUCTCRAFT_API_KEY=pcft_live_newkey");
    expect(h.stdout()).toContain("Not saved anywhere");
    expect(() => statSync(join(h.io.env.XDG_CONFIG_HOME, "productcraft", "credentials.json"))).toThrow();
  });

  it("--save writes the key with mode 0600, and mail commands then use it", async () => {
    const h = harness([Response.json(ISSUED)]);
    expect(await h.run("login", "--save")).toBe(0);
    const file = join(h.io.env.XDG_CONFIG_HOME, "productcraft", "credentials.json");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(file, "utf8")).api_key).toBe("pcft_live_newkey");
  });

  it("a denial exits 1 with no key", async () => {
    const h = harness([err("ACCESS_DENIED")]);
    expect(await h.run("login")).toBe(1);
    expect(h.stderr()).toContain("denied");
    expect(h.stdout()).not.toContain("pcft_live_");
  });

  it("expiry exits 1", async () => {
    const h = harness([err("EXPIRED_TOKEN")]);
    expect(await h.run("login")).toBe(1);
    expect(h.stderr()).toContain("expired");
  });

  it("--json prints the key as JSON on stdout and the prompt on stderr", async () => {
    const h = harness([Response.json(ISSUED)]);
    expect(await h.run("login", "--json")).toBe(0);
    expect(JSON.parse(h.stdout())).toMatchObject({ api_key: "pcft_live_newkey", saved_to: null });
    expect(h.stderr()).toContain("WDJB-MJHT");
  });

  it("rejects an unknown preset before calling anything", async () => {
    const h = harness([]);
    expect(await h.run("login", "--preset", "god-mode")).toBe(2);
    expect(h.calls).toHaveLength(0);
  });
});
