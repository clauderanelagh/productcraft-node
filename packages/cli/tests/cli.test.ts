// The productcraft CLI over the generated Mail mock fetch: argument parsing, the
// request each command sends, human and --json output, and exit codes.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createMockFetch } from "@productcraft/mail/testing";
import { run, CLI_VERSION } from "../src/index.js";

const WS = "9b2f6c1e-0d6a-4a63-9a43-2f1c3e4d5a6b";
const DOMAIN_ID = "3f0c3c1e-8a2b-4c55-9d3f-0a1b2c3d4e5f";

function harness(overrides: Parameters<typeof createMockFetch>[0] = {}, env: Record<string, string> = {}, cwd = process.cwd()) {
  const fetch = createMockFetch(overrides);
  const out: string[] = [];
  const err: string[] = [];
  const sleeps: number[] = [];
  const io = {
    env: { PRODUCTCRAFT_API_KEY: "pcft_live_test", PRODUCTCRAFT_WORKSPACE_ID: WS, ...env },
    stdout: (s: string) => void out.push(s),
    stderr: (s: string) => void err.push(s),
    stdin: async () => "<p>from stdin</p>",
    cwd,
    fetch,
    sleep: async (ms: number) => void sleeps.push(ms),
  };
  return {
    fetch,
    sleeps,
    run: (...argv: string[]) => run(argv, io),
    stdout: () => out.join(""),
    stderr: () => err.join(""),
  };
}

const error = (status: number, code: string, message: string) =>
  Response.json({ statusCode: status, code, message, request_id: "req_body" }, { status, headers: { "x-request-id": "req_123" } });

describe("help and usage", () => {
  it("prints the command list with no arguments and the version with --version", async () => {
    const h = harness();
    expect(await h.run()).toBe(0);
    expect(h.stdout()).toContain("mail send");
    expect(h.stdout()).toContain("mail templates push");
    expect(h.stdout()).toContain("PRODUCTCRAFT_API_KEY");
    const v = harness();
    expect(await v.run("--version")).toBe(0);
    expect(v.stdout().trim()).toBe(CLI_VERSION);
  });

  it("prints command help for --help, group help for a group", async () => {
    const h = harness();
    expect(await h.run("mail", "send", "--help")).toBe(0);
    expect(h.stdout()).toContain("--idempotency-key");
    expect(h.stdout()).toContain("Exit codes");
    const g = harness();
    expect(await g.run("mail", "domains", "--help")).toBe(0);
    expect(g.stdout()).toContain("mail domains verify");
    expect(g.stdout()).not.toContain("mail send");
    expect(g.fetch.calls).toHaveLength(0);
  });

  it("exits 2 on an unknown command or option, without calling the API", async () => {
    const h = harness();
    expect(await h.run("mail", "sned")).toBe(2);
    expect(h.stderr()).toContain('unknown command "mail sned"');
    const o = harness();
    expect(await o.run("mail", "domains", "list", "--bogus")).toBe(2);
    expect(o.stderr()).toContain("--bogus");
    expect(o.stderr()).toContain("productcraft mail domains list --help");
    expect([...h.fetch.calls, ...o.fetch.calls]).toHaveLength(0);
  });

  it("exits 2 without an API key and names the variable", async () => {
    const h = harness({}, { PRODUCTCRAFT_API_KEY: "" });
    expect(await h.run("mail", "domains", "list")).toBe(2);
    expect(h.stderr()).toContain("PRODUCTCRAFT_API_KEY");
    expect(h.fetch.calls).toHaveLength(0);
  });

  it("uses --api-key over the environment", async () => {
    const h = harness({ "domains.list": { data: [], pagination: { next_cursor: null, has_more: false } } });
    expect(await h.run("--api-key", "pcft_live_flag", "mail", "domains", "list")).toBe(0);
    expect(h.fetch.calls[0]!.headers.get("authorization")).toBe("Bearer pcft_live_flag");
  });
});

describe("mail send", () => {
  it("sends html to several recipients with tags, headers and an idempotency key", async () => {
    const h = harness({ "emails.send": { id: "e-1" } });
    const code = await h.run(
      "mail", "send",
      "--from", "Acme <hello@mail.acme.com>",
      "--to", "a@example.com, b@example.com",
      "--to", "Ada <ada@example.com>",
      "--subject", "Hi",
      "--html", "<p>ok</p>",
      "--tag", "kind=welcome",
      "--header", "X-Campaign: launch",
      "--idempotency-key", "order-1",
    );
    expect(code).toBe(0);
    const call = h.fetch.calls[0]!;
    expect(call.operation).toBe("emails.send");
    expect(call.url.pathname).toBe(`/v1/workspaces/${WS}/emails`);
    expect(call.headers.get("idempotency-key")).toBe("order-1");
    expect(call.body).toEqual({
      from: "Acme <hello@mail.acme.com>",
      to: ["a@example.com", "b@example.com", "Ada <ada@example.com>"],
      subject: "Hi",
      html: "<p>ok</p>",
      tags: [{ name: "kind", value: "welcome" }],
      headers: { "X-Campaign": "launch" },
    });
    expect(h.stdout()).toContain("Sent email e-1");
    expect(h.stdout()).toContain("productcraft mail emails get e-1");
  });

  it("sends a template with data, reads --html-file - from stdin and prints --json", async () => {
    const t = harness({ "emails.send": { id: "e-2" } });
    expect(await t.run("mail", "send", "--from", "a@mail.acme.com", "--to", "b@example.com", "--template", "welcome", "--data", '{"first_name":"Ada"}', "--json")).toBe(0);
    expect(t.fetch.calls[0]!.body).toEqual({ from: "a@mail.acme.com", to: "b@example.com", template: { name: "welcome", data: { first_name: "Ada" } } });
    expect(JSON.parse(t.stdout())).toEqual({ id: "e-2" });
    expect(t.fetch.calls[0]!.headers.get("idempotency-key")).toBeTruthy();

    const s = harness({ "emails.send": { id: "e-3" } });
    expect(await s.run("mail", "send", "--from", "a@mail.acme.com", "--to", "b@example.com", "--subject", "s", "--html-file", "-")).toBe(0);
    expect((s.fetch.calls[0]!.body as { html: string }).html).toBe("<p>from stdin</p>");
  });

  it("refuses conflicting or missing content with exit 2 and sends nothing", async () => {
    for (const args of [
      ["--to", "b@example.com", "--subject", "s", "--html", "x"],
      ["--from", "a@mail.acme.com", "--subject", "s", "--html", "x"],
      ["--from", "a@mail.acme.com", "--to", "b@example.com", "--template", "t", "--html", "x"],
      ["--from", "a@mail.acme.com", "--to", "b@example.com", "--subject", "s"],
      ["--from", "a@mail.acme.com", "--to", "b@example.com", "--html", "x"],
      ["--from", "a@mail.acme.com", "--to", "b@example.com", "--template", "t", "--data", "[1]"],
      ["--from", "a@mail.acme.com", "--to", "b@example.com", "--subject", "s", "--html", "x", "--tag", "novalue"],
    ]) {
      const h = harness();
      expect(await h.run("mail", "send", ...args), args.join(" ")).toBe(2);
      expect(h.fetch.calls).toHaveLength(0);
    }
  });

  it("prints the error code and request_id of an API error and exits 1", async () => {
    const h = harness({ "emails.send": error(422, "from_domain_not_verified", "The From domain is not verified") });
    expect(await h.run("mail", "send", "--from", "a@nope.com", "--to", "b@example.com", "--subject", "s", "--text", "x")).toBe(1);
    expect(h.stderr()).toContain("Error: The From domain is not verified");
    expect(h.stderr()).toContain("from_domain_not_verified (HTTP 422)");
    expect(h.stderr()).toContain("request_id: req_123");
    expect(h.stdout()).toBe("");

    const j = harness({ "domains.list": error(401, "UNAUTHORIZED", "Invalid API key") });
    expect(await j.run("mail", "domains", "list", "--json")).toBe(1);
    expect(JSON.parse(j.stderr())).toMatchObject({ error: { status: 401, code: "UNAUTHORIZED", request_id: "req_123" } });
  });
});

describe("workspace lookup", () => {
  it("reports a rejected key during the workspace lookup with the API error's code and request_id", async () => {
    const lookups: string[] = [];
    const mock = createMockFetch();
    const fetch = async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes("/v1/api-keys/self")) {
        lookups.push(url);
        return error(401, "UNAUTHORIZED", "Invalid API key");
      }
      return mock(input, init);
    };
    const err: string[] = [];
    const code = await run(["mail", "domains", "list"], {
      env: { PRODUCTCRAFT_API_KEY: "pcft_live_revoked" },
      stdout: () => {},
      stderr: (s) => void err.push(s),
      fetch,
    });
    expect(code).toBe(1);
    expect(lookups).toHaveLength(1);
    expect(err.join("")).toContain("UNAUTHORIZED (HTTP 401)");
    expect(err.join("")).toContain("request_id: req_123");
    expect(err.join("")).toContain("looking up the API key's workspace");
    expect(mock.calls).toHaveLength(0);
  });
});

describe("mail domains", () => {
  const domains = {
    data: [
      { id: DOMAIN_ID, fqdn: "mail.acme.com", name: "mail.acme.com", status: "active", health: "ok", region: "eu-north-1", capabilities: { sending: true, receiving: false } },
      { id: "7a0c3c1e-8a2b-4c55-9d3f-0a1b2c3d4e5f", fqdn: "new.acme.com", name: "new.acme.com", status: "pending", health: null, region: "eu-north-1", capabilities: { sending: true, receiving: true } },
    ],
    pagination: { next_cursor: null, has_more: false },
  };
  const records = (status: string, state: string) => ({
    domain_id: DOMAIN_ID,
    fqdn: "new.acme.com",
    status,
    records: [
      { type: "TXT", host: "new.acme.com", state, required: true, value: "v=spf1 include:amazonses.com ~all", hint: state === "verified" ? null : "Add this TXT record" },
      { type: "TXT", host: "_dmarc.new.acme.com", state: "missing", required: false, value: "v=DMARC1; p=none", hint: null },
    ],
  });

  it("lists domains as a table and as JSON", async () => {
    const h = harness({ "domains.list": domains });
    expect(await h.run("mail", "domains", "list")).toBe(0);
    expect(h.stdout()).toMatch(/DOMAIN\s+STATUS\s+HEALTH/);
    expect(h.stdout()).toMatch(/mail\.acme\.com\s+active\s+ok\s+yes\s+no\s+eu-north-1/);
    const j = harness({ "domains.list": domains });
    expect(await j.run("mail", "domains", "list", "--json")).toBe(0);
    expect(JSON.parse(j.stdout())).toHaveLength(2);
  });

  it("verifies by name: looks the id up, checks the records, exits 1 while pending", async () => {
    const h = harness({ "domains.list": domains, "domains.dnsRecords.check": records("pending", "missing") });
    expect(await h.run("mail", "domains", "verify", "new.acme.com")).toBe(1);
    expect(h.fetch.calls.map((c) => c.operation)).toEqual(["domains.list", "domains.dnsRecords.check"]);
    expect(h.fetch.calls[1]!.url.pathname).toBe(`/v1/workspaces/${WS}/domains/7a0c3c1e-8a2b-4c55-9d3f-0a1b2c3d4e5f/dns-records/check`);
    expect(h.stdout()).toContain("new.acme.com is pending: 1 required record is not verified yet.");
    expect(h.stdout()).toContain("Add this TXT record");

    const ok = harness({ "domains.dnsRecords.check": records("active", "verified") });
    expect(await ok.run("mail", "domains", "verify", DOMAIN_ID)).toBe(0);
    expect(ok.fetch.calls.map((c) => c.operation)).toEqual(["domains.dnsRecords.check"]);
    expect(ok.stdout()).toContain("is active");
  });

  it("fails cleanly for a domain name that is not in the workspace", async () => {
    const h = harness({ "domains.list": domains });
    expect(await h.run("mail", "domains", "verify", "other.com")).toBe(1);
    expect(h.stderr()).toContain("No domain named other.com");
  });
});

describe("mail emails get", () => {
  const email = (status: string) => ({
    id: "e-1", from: "a@mail.acme.com", to: ["b@example.com"], cc: [], bcc: [], reply_to: [], subject: "Hi", template_name: null,
    tags: [], last_event: status, recipient_count: 1, created_at: "2026-12-19T10:00:00Z", scheduled_at: null, headers: {},
    messages: [{ id: "m-1", to: "b@example.com", status }], attachments: [],
  });

  it("shows the email and per-recipient status", async () => {
    const h = harness({ "emails.retrieve": email("delivered") });
    expect(await h.run("mail", "emails", "get", "e-1")).toBe(0);
    expect(h.stdout()).toMatch(/Status\s+delivered/);
    expect(h.stdout()).toMatch(/b@example\.com\s+delivered\s+m-1/);
  });

  it("--wait polls until no recipient is pending", async () => {
    const seq = ["queued", "sent", "delivered"];
    const h = harness({ "emails.retrieve": () => email(seq.shift() ?? "delivered") });
    expect(await h.run("mail", "emails", "get", "e-1", "--wait")).toBe(0);
    expect(h.fetch.calls).toHaveLength(3);
    expect(h.sleeps).toEqual([2000, 2000]);
    expect(h.stdout()).toMatch(/Status\s+delivered/);
  });

  it("--wait exits 1 when the timeout passes", async () => {
    const h = harness({ "emails.retrieve": email("sent") });
    expect(await h.run("mail", "emails", "get", "e-1", "--wait", "--timeout", "0.001")).toBe(1);
    expect(h.stderr()).toContain("Still sent");
  });
});

describe("mail webhooks events", () => {
  const attempt = (succeeded: boolean) => ({
    id: "a1", event_id: "evt_1", endpoint_id: "ep-1", event_type: "email.delivered", attempt_number: 2, trigger: "replay",
    url: "https://example.com/hook", status_code: succeeded ? 200 : 500, succeeded, error_message: succeeded ? null : "HTTP 500",
    response_body: null, latency_ms: 42, attempted_at: "2026-12-19T10:00:00Z", response_body_truncated: false, domain_id: null,
  });

  it("replays to one endpoint and exits 0 on success, 1 when an endpoint fails", async () => {
    const h = harness({ "webhooks.events.replay": { event_id: "evt_1", attempts: [attempt(true)] } });
    expect(await h.run("mail", "webhooks", "events", "replay", "evt_1", "--endpoint", "ep-1")).toBe(0);
    expect(h.fetch.calls[0]!.url.pathname).toBe(`/v1/workspaces/${WS}/webhooks/events/evt_1/replay`);
    expect(h.fetch.calls[0]!.url.searchParams.get("endpoint_id")).toBe("ep-1");
    expect(h.stdout()).toMatch(/ep-1\s+https:\/\/example\.com\/hook\s+delivered\s+200\s+42 ms/);

    const f = harness({ "webhooks.events.replay": { event_id: "evt_1", attempts: [attempt(false)] } });
    expect(await f.run("mail", "webhooks", "events", "replay", "evt_1")).toBe(1);
    expect(f.stdout()).toContain("HTTP 500");
  });

  it("lists events with filters", async () => {
    const h = harness({
      "webhooks.events.list": { data: [{ id: "evt_1", type: "email.delivered", status: "delivered", created_at: "2026-12-19T10:00:00Z" }], pagination: { next_cursor: null, has_more: false } },
    });
    expect(await h.run("mail", "webhooks", "events", "list", "--type", "email.delivered", "--limit", "5")).toBe(0);
    expect(h.fetch.calls[0]!.url.searchParams.get("type")).toBe("email.delivered");
    expect(h.fetch.calls[0]!.url.searchParams.get("limit")).toBe("5");
    expect(h.stdout()).toMatch(/evt_1\s+email\.delivered/);
  });
});

describe("mail templates push", () => {
  function repo(files: Record<string, string>): string {
    const dir = mkdtempSync(join(tmpdir(), "pc-cli-"));
    for (const [p, body] of Object.entries(files)) {
      mkdirSync(join(dir, p, ".."), { recursive: true });
      writeFileSync(join(dir, p), body);
    }
    return dir;
  }

  it("pushes partials and layouts before templates, with subject, text and vars", async () => {
    const dir = repo({
      "templates/welcome.hbs": "<p>Hi {{first_name}}</p>{{> footer}}",
      "templates/welcome.subject.txt": "Welcome, {{first_name}}\n",
      "templates/welcome.text.txt": "Hi {{first_name}}",
      "templates/welcome.vars.json": '{"type":"object","properties":{"first_name":{"type":"string"}}}',
      "partials/footer.hbs": "<footer>Acme</footer>",
      "layouts/base.hbs": "<html>{{{body}}}</html>",
    });
    const h = harness({ "templates.create": (c: { body: unknown }) => ({ ...(c.body as object), version: 3 }) }, {}, dir);
    expect(await h.run("mail", "templates", "push", "--note", "from CI")).toBe(0);
    const bodies = h.fetch.calls.map((c) => c.body as Record<string, unknown>);
    expect(bodies.map((b) => `${b.kind}:${b.name}`)).toEqual(["partial:footer", "layout:base", "template:welcome"]);
    expect(bodies[2]).toEqual({
      name: "welcome",
      kind: "template",
      subject: "Welcome, {{first_name}}",
      body_html: "<p>Hi {{first_name}}</p>{{> footer}}",
      body_text: "Hi {{first_name}}",
      variables_schema: { type: "object", properties: { first_name: { type: "string" } } },
      version_note: "from CI",
    });
    expect(bodies[0]!.subject).toBe("");
    expect(h.stdout()).toContain("3 pushed, 0 failed.");
  });

  it("checks every file first: a template without a subject pushes nothing", async () => {
    const dir = repo({ "templates/a.hbs": "<p>a</p>", "templates/a.subject.txt": "A", "templates/b.hbs": "<p>b</p>" });
    const h = harness({}, {}, dir);
    expect(await h.run("mail", "templates", "push", ".")).toBe(1);
    expect(h.stderr()).toContain("missing b.subject.txt");
    expect(h.fetch.calls).toHaveLength(0);
  });

  it("--dry-run lists without sending; a failing template exits 1 and the rest still push", async () => {
    const dir = repo({ "templates/a.hbs": "<p>a</p>", "templates/a.subject.txt": "A", "templates/b.hbs": "{{#if}}", "templates/b.subject.txt": "B" });
    const d = harness({}, {}, dir);
    expect(await d.run("mail", "templates", "push", "templates", "--dry-run")).toBe(0);
    expect(d.stdout()).toContain("2 to push");
    expect(d.fetch.calls).toHaveLength(0);

    const h = harness(
      { "templates.create": (c: { body: { name: string } }) => (c.body.name === "b" ? error(400, "TEMPLATE_SYNTAX_ERROR", "Parse error") : { version: 1 }) },
      {},
      dir,
    );
    expect(await h.run("mail", "templates", "push", "templates/a.hbs", "templates/b.hbs")).toBe(1);
    expect(h.stdout()).toContain("1 pushed, 1 failed.");
    expect(h.stderr()).toContain("b: Parse error (TEMPLATE_SYNTAX_ERROR, request_id req_123)");
  });
});
