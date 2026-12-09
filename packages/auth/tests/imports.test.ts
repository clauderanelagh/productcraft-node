/**
 * End-user import (`POST /v1/apps/{app_id}/end-users/import`): the exact wire
 * request users-api reads. The body is the file's bytes as they are, the
 * Content-Type (with its charset) picks the parser, and the options are query
 * parameters (`parseImportQuery` accepts only "true" / "false" for booleans).
 */
import { describe, expect, it, vi } from "vitest";
import { Auth } from "../src/index.js";

interface Captured {
  method: string;
  url: URL;
  headers: Headers;
  body: RequestInit["body"];
  bytes: Uint8Array;
  duplex: unknown;
}

const JOB = {
  id: "8f6b1c2e-3d4a-4b5c-9d6e-7f8091a2b3c4",
  app_id: "3f0c3c1e-8a2b-4c55-9d3f-0a1b2c3d4e5f",
  status: "queued",
};
const DRY_RUN = { dry_run: true, total_rows: 2, valid_rows: 2, invalid_rows: 0, errors: [] };

function capture(status: number, json: unknown, failFirst = 0) {
  const calls: Captured[] = [];
  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const body = init?.body;
    const bytes = body == null ? new Uint8Array() : new Uint8Array(await new Response(body).arrayBuffer());
    calls.push({
      method: init?.method ?? "GET",
      url: new URL(String(input)),
      headers: new Headers(init?.headers),
      body,
      bytes,
      duplex: (init as { duplex?: unknown } | undefined)?.duplex,
    });
    if (calls.length <= failFirst) {
      return Response.json({ statusCode: 503, code: "SERVICE_UNAVAILABLE", message: "down" }, { status: 503 });
    }
    return Response.json(json, { status, headers: { "x-request-id": `req_${calls.length}` } });
  }) as unknown as typeof globalThis.fetch;
  const auth = new Auth({ baseUrl: "https://api.auth.example", apiKey: "pcft_test_key", fetch, maxRetries: 2 });
  return { calls, imports: auth.admin.app(JOB.app_id).endUsers.imports };
}

const CSV = "email,display_name\r\nana@example.com,Ana Costa\r\nrui@example.com,Rui Lopes\r\n";

describe("endUsers.imports.create", () => {
  it("sends a CSV string as text/csv with the charset, the options as query, and the Idempotency-Key", async () => {
    const { calls, imports } = capture(202, JOB);
    const job = await imports.create(
      {
        body: CSV,
        content_type: "text/csv; charset=utf-8",
        on_existing: "skip",
        unsupported_hash: "drop",
        header: true,
        mapping_id: "6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
      },
      { idempotencyKey: "import-2026-12-06" },
    );
    expect(job.id).toBe(JOB.id);
    expect(job.lastResponse.status).toBe(202);
    const call = calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.url.origin + call.url.pathname).toBe(`https://api.auth.example/v1/apps/${JOB.app_id}/end-users/import`);
    expect([...call.url.searchParams].sort()).toEqual([
      ["header", "true"],
      ["mapping_id", "6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d"],
      ["on_existing", "skip"],
      ["unsupported_hash", "drop"],
    ]);
    expect(call.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(call.headers.get("idempotency-key")).toBe("import-2026-12-06");
    expect(call.headers.get("authorization")).toBe("Bearer pcft_test_key");
    expect(call.body).toBe(CSV);
    expect(new TextDecoder().decode(call.bytes)).toBe(CSV);
  });

  it("sends windows-1252 bytes unchanged (no re-encoding) and never a dry_run flag", async () => {
    const { calls, imports } = capture(202, JOB);
    // "email\r\njosé@example.com\r\n" in windows-1252: é is the single byte 0xE9, invalid on its own in UTF-8.
    const bytes = Uint8Array.from([...Buffer.from("email\r\njos", "latin1"), 0xe9, ...Buffer.from("@example.com\r\n", "latin1")]);
    await imports.create({ body: bytes, content_type: "text/csv; charset=windows-1252" });
    const call = calls[0]!;
    expect(call.body).toBe(bytes);
    expect([...call.bytes]).toEqual([...bytes]);
    expect(call.headers.get("content-type")).toBe("text/csv; charset=windows-1252");
    expect(call.url.searchParams.has("dry_run")).toBe(false);
    // A key is generated when none is given, so a retried upload is one job.
    expect(call.headers.get("idempotency-key")).toMatch(/^pc_[0-9a-f-]{36}$/);
  });

  it("sends a Blob as application/x-ndjson and retries with the same key and bytes", async () => {
    const { calls, imports } = capture(202, JOB, 1);
    const ndjson = '{"email":"ana@example.com"}\n{"email":"rui@example.com"}\n';
    await imports.create({ body: new Blob([ndjson]), content_type: "application/x-ndjson" }, { idempotencyKey: "k1" });
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      expect(call.headers.get("content-type")).toBe("application/x-ndjson");
      expect(call.headers.get("idempotency-key")).toBe("k1");
      expect(new TextDecoder().decode(call.bytes)).toBe(ndjson);
    }
  });

  it("streams a ReadableStream with duplex half and never retries it", async () => {
    const { calls, imports } = capture(202, JOB, 1);
    const stream = new Blob([CSV]).stream();
    await expect(imports.create({ body: stream, content_type: "text/csv" })).rejects.toMatchObject({ status: 503 });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.duplex).toBe("half");
    expect(new TextDecoder().decode(calls[0]!.bytes)).toBe(CSV);
  });

  it("types: content_type is required and limited to the declared types; dry_run is not a create option", () => {
    const { imports } = capture(202, JOB);
    // @ts-expect-error the API takes more than one type, so the caller names it
    void imports.create({ body: CSV }).catch(() => {});
    // @ts-expect-error not a type users-api accepts
    void imports.create({ body: CSV, content_type: "application/json" }).catch(() => {});
    // @ts-expect-error a dry run is imports.dryRun()
    void imports.create({ body: CSV, content_type: "text/csv", dry_run: true }).catch(() => {});
  });
});

describe("endUsers.imports by upload_id (staged upload)", () => {
  const UPLOAD = "33333333-3333-4333-8333-333333333333";

  it("sends no body and no Content-Type, with upload_id in the query", async () => {
    const { calls, imports } = capture(202, JOB);
    await imports.create({ upload_id: UPLOAD, on_existing: "skip" }, { idempotencyKey: "k-up" });
    const call = calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.body).toBeUndefined();
    expect(call.headers.has("content-type")).toBe(false);
    expect([...call.url.searchParams].sort()).toEqual([
      ["on_existing", "skip"],
      ["upload_id", UPLOAD],
    ]);
    expect(call.headers.get("idempotency-key")).toBe("k-up");
  });

  it("dry runs an upload the same way", async () => {
    const { calls, imports } = capture(200, DRY_RUN);
    await imports.dryRun({ upload_id: UPLOAD });
    expect(calls[0]!.body).toBeUndefined();
    expect(calls[0]!.url.searchParams.get("dry_run")).toBe("true");
  });

  it("types: a body still needs its content_type", () => {
    const { imports } = capture(202, JOB);
    // @ts-expect-error a body without its Content-Type
    void imports.create({ upload_id: UPLOAD, body: CSV }).catch(() => {});
    // @ts-expect-error a Content-Type without a body
    void imports.create({ upload_id: UPLOAD, content_type: "text/csv" }).catch(() => {});
  });
});

describe("endUsers.imports.uploads", () => {
  it("send PUTs the bytes to the token path with no Authorization header", async () => {
    const calls: Captured[] = [];
    const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const body = init?.body;
      calls.push({ method: init?.method ?? "GET", url: new URL(String(input)), headers: new Headers(init?.headers), body, bytes: new Uint8Array(await new Response(body).arrayBuffer()), duplex: undefined });
      return Response.json({ upload_id: "33333333-3333-4333-8333-333333333333", size_bytes: 3, sha256: "x" }, { status: 200 });
    }) as unknown as typeof globalThis.fetch;
    const auth = new Auth({ baseUrl: "https://api.auth.example", apiKey: "pcft_test_key", fetch });
    await auth.endUsers.imports.uploads.send("pciu_token", { body: CSV, content_type: "text/csv" });
    const call = calls[0]!;
    expect(call.method).toBe("PUT");
    expect(call.url.pathname).toBe("/v1/import-uploads/pciu_token");
    expect(call.headers.has("authorization")).toBe(false);
    expect(new TextDecoder().decode(call.bytes)).toBe(CSV);
  });
});

describe("endUsers.imports.dryRun", () => {
  it("sends the same request with dry_run=true and resolves to the summary", async () => {
    const { calls, imports } = capture(200, DRY_RUN);
    const summary = await imports.dryRun({ body: CSV, content_type: "text/csv; charset=utf-8", on_existing: "error", header: true });
    expect(summary.lastResponse.status).toBe(200);
    expect(summary).toMatchObject(DRY_RUN);
    const call = calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.url.pathname).toBe(`/v1/apps/${JOB.app_id}/end-users/import`);
    expect([...call.url.searchParams].sort()).toEqual([
      ["dry_run", "true"],
      ["header", "true"],
      ["on_existing", "error"],
    ]);
    expect(call.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(new TextDecoder().decode(call.bytes)).toBe(CSV);
  });
});
