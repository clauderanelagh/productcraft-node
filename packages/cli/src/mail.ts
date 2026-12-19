/** The `productcraft mail …` commands. Every call goes through the @productcraft/mail SDK. */
import { basename } from "node:path";
import { CliError, UsageError, type Context } from "./context.js";
import { keyValues, list, table } from "./format.js";
import { loadTemplates } from "./templates.js";
import type { Command } from "./commands.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (ctx: Context, name: string): string | undefined => {
  const v = ctx.flags[name];
  return typeof v === "string" ? v : undefined;
};
const strs = (ctx: Context, name: string): string[] => {
  const v = ctx.flags[name];
  return Array.isArray(v) ? (v as string[]) : typeof v === "string" ? [v] : [];
};
/** Addresses from repeated flags; a value without `<` may also hold several, comma-separated. */
const addresses = (ctx: Context, name: string): string[] =>
  strs(ctx, name).flatMap((v) => (v.includes("<") ? [v.trim()] : v.split(",").map((s) => s.trim()))).filter(Boolean);
const one = (v: string[]): string | string[] => (v.length === 1 ? v[0]! : v);

function parseJson(text: string, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (e) {
    throw new UsageError(`${what} is not valid JSON: ${(e as Error).message}`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new UsageError(`${what} must be a JSON object`);
  return value as Record<string, unknown>;
}

// ---------------------------------------------------------------- mail send

async function send(ctx: Context): Promise<number> {
  const from = str(ctx, "from");
  const to = addresses(ctx, "to");
  if (!from) throw new UsageError("--from is required (an address on one of your verified sending domains)");
  if (to.length === 0) throw new UsageError("--to is required");

  const html = str(ctx, "html") ?? (str(ctx, "html-file") ? await ctx.readText(str(ctx, "html-file")!) : undefined);
  const text = str(ctx, "text") ?? (str(ctx, "text-file") ? await ctx.readText(str(ctx, "text-file")!) : undefined);
  const template = str(ctx, "template");
  const dataText = str(ctx, "data") ?? (str(ctx, "data-file") ? await ctx.readText(str(ctx, "data-file")!) : undefined);
  if (template && (html !== undefined || text !== undefined)) {
    throw new UsageError("Pass either --template or a body (--html, --text), not both");
  }
  if (!template && html === undefined && text === undefined) {
    throw new UsageError("Nothing to send: pass --html, --html-file, --text, --text-file or --template");
  }
  if (dataText !== undefined && !template) throw new UsageError("--data only applies to --template");
  const subject = str(ctx, "subject");
  if (!template && !subject) throw new UsageError("--subject is required unless you send a --template");

  const tags = strs(ctx, "tag").map((t) => {
    const i = t.indexOf("=");
    if (i < 1) throw new UsageError(`--tag must look like name=value; got "${t}"`);
    return { name: t.slice(0, i), value: t.slice(i + 1) };
  });
  const headers: Record<string, string> = {};
  for (const h of strs(ctx, "header")) {
    const i = h.indexOf(":");
    if (i < 1) throw new UsageError(`--header must look like "Name: value"; got "${h}"`);
    headers[h.slice(0, i).trim()] = h.slice(i + 1).trim();
  }
  const attachments = await Promise.all(
    strs(ctx, "attach").map(async (p) =>
      /^https:\/\//.test(p)
        ? { filename: basename(new URL(p).pathname) || "attachment", path: p }
        : { filename: basename(p), content: (await ctx.readBytes(p)).toString("base64") },
    ),
  );
  const cc = addresses(ctx, "cc");
  const bcc = addresses(ctx, "bcc");
  const replyTo = addresses(ctx, "reply-to");
  const scheduledAt = str(ctx, "scheduled-at");
  const idempotencyKey = str(ctx, "idempotency-key");

  type SendParams = Parameters<ReturnType<Context["mail"]>["emails"]["send"]>[0];
  const params = {
    from,
    to: one(to),
    ...(subject !== undefined ? { subject } : {}),
    ...(html !== undefined ? { html } : {}),
    ...(text !== undefined ? { text } : {}),
    ...(template ? { template: { name: template, ...(dataText !== undefined ? { data: parseJson(dataText, "--data") } : {}) } } : {}),
    ...(cc.length ? { cc: one(cc) } : {}),
    ...(bcc.length ? { bcc: one(bcc) } : {}),
    ...(replyTo.length ? { reply_to: one(replyTo) } : {}),
    ...(tags.length ? { tags } : {}),
    ...(Object.keys(headers).length ? { headers } : {}),
    ...(attachments.length ? { attachments } : {}),
    ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
  } as SendParams; // the checks above enforce exactly one of a body and a template
  const result = await ctx.mail().emails.send(params, idempotencyKey ? { idempotencyKey } : {});
  if (ctx.json) ctx.outJson(result);
  else {
    ctx.out(result.scheduled_at ? `Scheduled email ${result.id} for ${result.scheduled_at}` : `Sent email ${result.id}`);
    ctx.out(`Check delivery: productcraft mail emails get ${result.id} --wait`);
  }
  return 0;
}

// ---------------------------------------------------------------- mail domains

async function domainsList(ctx: Context): Promise<number> {
  const domains = [];
  for await (const d of ctx.mail().domains.list({ limit: 100 })) domains.push(d);
  if (ctx.json) ctx.outJson(domains);
  else if (domains.length === 0) ctx.out("No domains yet. Add one in the console under Mail > Domains.");
  else
    ctx.out(
      table(
        ["DOMAIN", "STATUS", "HEALTH", "SENDS", "RECEIVES", "REGION", "ID"],
        domains.map((d) => [d.fqdn, d.status, d.health, d.capabilities?.sending ? "yes" : "no", d.capabilities?.receiving ? "yes" : "no", d.region, d.id]),
      ),
    );
  return 0;
}

/** A domain id, or its name looked up in the domain list. */
async function domainId(ctx: Context, ref: string): Promise<string> {
  if (UUID_RE.test(ref)) return ref;
  const name = ref.toLowerCase().replace(/\.$/, "");
  for await (const d of ctx.mail().domains.list({ limit: 100 })) {
    if (d.fqdn?.toLowerCase() === name || d.name?.toLowerCase() === name) return d.id;
  }
  throw new CliError(`No domain named ${ref} in this workspace. List them with: productcraft mail domains list`);
}

async function domainsVerify(ctx: Context): Promise<number> {
  const id = await domainId(ctx, ctx.positionals[0]!);
  const check = await ctx.mail().domains.dnsRecords.check(id);
  const active = check.status === "active";
  if (ctx.json) ctx.outJson(check);
  else {
    const failing = check.records.filter((r) => r.required && r.state !== "verified").length;
    ctx.out(
      active
        ? `${check.fqdn} is active: the required DNS records are verified.`
        : `${check.fqdn} is ${check.status}: ${failing} required record${failing === 1 ? " is" : "s are"} not verified yet.`,
    );
    ctx.out();
    ctx.out(
      table(
        ["TYPE", "HOST", "STATE", "REQUIRED", "VALUE"],
        check.records.map((r) => [r.type, r.host, r.state, r.required ? "yes" : "no", r.state === "verified" ? "" : r.value]),
      ),
    );
    const hints = check.records.filter((r) => r.state !== "verified" && r.hint).map((r) => `  ${r.type} ${r.host}: ${r.hint}`);
    if (hints.length) ctx.out(`\n${hints.join("\n")}`);
  }
  return active ? 0 : 1;
}

// ---------------------------------------------------------------- mail emails get

const PENDING = new Set(["queued", "sent", "deferred"]);

async function emailsGet(ctx: Context): Promise<number> {
  const id = ctx.positionals[0]!;
  const wait = ctx.flags.wait === true;
  const timeoutRaw = str(ctx, "timeout") ?? "60";
  const timeout = Number(timeoutRaw);
  if (!Number.isFinite(timeout) || timeout <= 0) throw new UsageError(`--timeout must be a number of seconds; got "${timeoutRaw}"`);
  const deadline = Date.now() + timeout * 1000;
  let email = await ctx.mail().emails.retrieve(id);
  while (wait && email.messages.some((m) => PENDING.has(m.status)) && Date.now() < deadline) {
    await ctx.io.sleep(2000);
    email = await ctx.mail().emails.retrieve(id);
  }
  const pending = email.messages.some((m) => PENDING.has(m.status));
  if (ctx.json) ctx.outJson(email);
  else {
    ctx.out(
      keyValues([
        ["Email", email.id],
        ["From", email.from],
        ["To", list(email.to)],
        ["Cc", email.cc.length ? list(email.cc) : undefined],
        ["Subject", email.subject],
        ["Template", email.template_name ?? undefined],
        ["Status", email.last_event],
        ["Created", email.created_at],
        ["Scheduled", email.scheduled_at ?? undefined],
      ]),
    );
    if (email.messages.length) {
      ctx.out();
      ctx.out(table(["RECIPIENT", "STATUS", "MESSAGE ID"], email.messages.map((m) => [m.to, m.status, m.id])));
    }
  }
  if (wait && pending) {
    ctx.io.stderr(`Still ${email.last_event} after ${timeout}s; run the command again later.\n`);
    return 1;
  }
  return 0;
}

// ---------------------------------------------------------------- mail webhooks events

async function eventsList(ctx: Context): Promise<number> {
  const limitRaw = str(ctx, "limit") ?? "20";
  const limit = Number(limitRaw);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new UsageError(`--limit must be 1 to 100; got "${limitRaw}"`);
  const type = str(ctx, "type");
  const emailId = str(ctx, "email");
  const page = await ctx.mail().webhooks.events.list({
    limit,
    ...(type ? { type: type as never } : {}),
    ...(emailId ? { email_id: emailId } : {}),
  });
  if (ctx.json) ctx.outJson(page.data);
  else if (page.data.length === 0) ctx.out("No webhook events in the last 30 days.");
  else ctx.out(table(["EVENT", "TYPE", "STATUS", "CREATED"], page.data.map((e) => [e.id, e.type, e.status, e.created_at])));
  return 0;
}

async function eventsReplay(ctx: Context): Promise<number> {
  const eventId = ctx.positionals[0]!;
  const endpoint = str(ctx, "endpoint");
  const result = await ctx.mail().webhooks.events.replay(eventId, endpoint ? { endpoint_id: endpoint } : {});
  const failed = result.attempts.filter((a) => !a.succeeded);
  if (ctx.json) ctx.outJson(result);
  else if (result.attempts.length === 0) ctx.out(`No switched-on endpoint receives ${eventId}'s event type; nothing was sent.`);
  else {
    ctx.out(`Replayed ${result.event_id} to ${result.attempts.length} endpoint${result.attempts.length === 1 ? "" : "s"}:`);
    ctx.out(
      table(
        ["ENDPOINT", "URL", "RESULT", "HTTP", "LATENCY"],
        result.attempts.map((a) => [
          a.endpoint_id,
          a.url,
          a.succeeded ? "delivered" : (a.error_message ?? "failed"),
          a.status_code,
          a.latency_ms !== null && a.latency_ms !== undefined ? `${a.latency_ms} ms` : undefined,
        ]),
      ),
    );
  }
  return failed.length ? 1 : 0;
}

// ---------------------------------------------------------------- mail templates push

async function templatesPush(ctx: Context): Promise<number> {
  const inputs = ctx.positionals.length ? ctx.positionals : ["."];
  const templates = await loadTemplates(ctx, inputs);
  const dryRun = ctx.flags["dry-run"] === true;
  const note = str(ctx, "note");
  if (dryRun) {
    if (ctx.json) ctx.outJson(templates.map(({ name, kind, path, subject }) => ({ name, kind, path, subject })));
    else {
      ctx.out(table(["KIND", "NAME", "FILE", "SUBJECT"], templates.map((t) => [t.kind, t.name, t.path, t.subject])));
      ctx.out(`\n${templates.length} to push (dry run: nothing was sent).`);
    }
    return 0;
  }
  const results: Array<Record<string, unknown>> = [];
  let failures = 0;
  for (const t of templates) {
    try {
      const saved = await ctx.mail().templates.create({
        name: t.name,
        kind: t.kind,
        subject: t.subject,
        body_html: t.body_html,
        ...(t.body_text !== undefined ? { body_text: t.body_text } : {}),
        ...(t.variables_schema ? { variables_schema: t.variables_schema } : {}),
        ...(note ? { version_note: note } : {}),
      });
      results.push({ name: t.name, kind: t.kind, path: t.path, ok: true, version: saved.version });
      if (!ctx.json) ctx.out(`pushed  ${t.kind.padEnd(8)}  ${t.name}  (version ${saved.version})`);
    } catch (e) {
      failures += 1;
      const err = e as { code?: string; message?: string; requestId?: string };
      results.push({ name: t.name, kind: t.kind, path: t.path, ok: false, error: { code: err.code, message: err.message, request_id: err.requestId } });
      if (!ctx.json) {
        ctx.io.stderr(`failed  ${t.kind.padEnd(8)}  ${t.name}: ${err.message ?? String(e)}${err.code ? ` (${err.code}` : ""}${err.requestId ? `, request_id ${err.requestId})` : err.code ? ")" : ""}\n`);
      }
    }
  }
  if (ctx.json) ctx.outJson(results);
  else ctx.out(`\n${templates.length - failures} pushed, ${failures} failed.`);
  return failures ? 1 : 0;
}

// ---------------------------------------------------------------- registry

export const MAIL_COMMANDS: Command[] = [
  {
    path: ["mail", "send"],
    summary: "Send an email (HTML, text or a saved template)",
    usage: "productcraft mail send --from <address> --to <address> (--subject <s> --html <html> | --template <name>) [options]",
    options: {
      from: { type: "string" },
      to: { type: "string", multiple: true },
      cc: { type: "string", multiple: true },
      bcc: { type: "string", multiple: true },
      "reply-to": { type: "string", multiple: true },
      subject: { type: "string" },
      html: { type: "string" },
      "html-file": { type: "string" },
      text: { type: "string" },
      "text-file": { type: "string" },
      template: { type: "string" },
      data: { type: "string" },
      "data-file": { type: "string" },
      tag: { type: "string", multiple: true },
      header: { type: "string", multiple: true },
      attach: { type: "string", multiple: true },
      "scheduled-at": { type: "string" },
      "idempotency-key": { type: "string" },
    },
    args: [0, 0],
    help: `Options:
  --from <address>          Sender, e.g. "Acme <hello@mail.acme.com>". Its domain must be a verified sending domain.
  --to <address>            Recipient. Repeat the flag or separate with commas (up to 50 across to, cc and bcc).
  --cc, --bcc <address>     Copy recipients. Same rules as --to.
  --reply-to <address>      Reply-To address.
  --subject <text>          Subject line (not needed with --template).
  --html <html>             HTML body. Or --html-file <path> ("-" reads standard input).
  --text <text>             Plain-text body. Or --text-file <path>.
  --template <name>         Send a saved template instead of a body.
  --data <json>             Template data as a JSON object. Or --data-file <path>.
  --tag <name=value>        Tag the email (repeatable).
  --header <"Name: value">  Custom header (repeatable).
  --attach <path|https-url> Attach a file (repeatable; 10 MB in total).
  --scheduled-at <when>     Send later: an ISO 8601 time or "in 1 hour".
  --idempotency-key <key>   Reuse a key so a retried command never sends twice. One is generated otherwise.

Examples:
  productcraft mail send --from "Acme <hello@mail.acme.com>" --to success@simulator.amazonses.com \\
    --subject "Welcome" --html "<p>Thanks for signing up.</p>"
  productcraft mail send --from hello@mail.acme.com --to ada@example.com \\
    --template welcome --data '{"first_name":"Ada"}'`,
    run: send,
  },
  {
    path: ["mail", "domains", "list"],
    summary: "List sending and receiving domains with their status",
    usage: "productcraft mail domains list",
    options: {},
    args: [0, 0],
    help: `Prints every domain in the workspace: status (pending, active, failed), DNS health, whether it sends
and receives, its region and id.`,
    run: domainsList,
  },
  {
    path: ["mail", "domains", "verify"],
    summary: "Check a domain's DNS records now",
    usage: "productcraft mail domains verify <domain-id | domain-name>",
    options: {},
    args: [1, 1],
    help: `Checks every DNS record of the domain now, instead of waiting for the next automatic check, and
prints each record's state (verified, missing, mismatch, conflict, propagating). A pending domain whose
required records pass becomes active. Exits 0 when the domain is active and 1 otherwise. One check per
domain every 10 seconds.

Examples:
  productcraft mail domains verify mail.acme.com
  productcraft mail domains verify 3f0c3c1e-8a2b-4c55-9d3f-0a1b2c3d4e5f`,
    run: domainsVerify,
  },
  {
    path: ["mail", "emails", "get"],
    summary: "Show an email and the delivery status of each recipient",
    usage: "productcraft mail emails get <email-id> [--wait] [--timeout <seconds>]",
    options: { wait: { type: "boolean" }, timeout: { type: "string" } },
    args: [1, 1],
    help: `Options:
  --wait                Poll every 2 seconds until no recipient is queued, sent or deferred.
  --timeout <seconds>   How long --wait polls before giving up with exit code 1 (default 60).

Example:
  productcraft mail emails get 0b1c2d3e-4f50-6172-8394-a5b6c7d8e9f0 --wait`,
    run: emailsGet,
  },
  {
    path: ["mail", "webhooks", "events", "list"],
    summary: "List recent webhook events (kept for 30 days)",
    usage: "productcraft mail webhooks events list [--type <event-type>] [--email <email-id>] [--limit <n>]",
    options: { type: { type: "string" }, email: { type: "string" }, limit: { type: "string" } },
    args: [0, 0],
    help: `Options:
  --type <event-type>   Only this type, e.g. email.delivered.
  --email <email-id>    Only events about this email.
  --limit <n>           How many, newest first (1 to 100, default 20).`,
    run: eventsList,
  },
  {
    path: ["mail", "webhooks", "events", "replay"],
    summary: "Send a logged webhook event to your endpoints again",
    usage: "productcraft mail webhooks events replay <event-id> [--endpoint <endpoint-id>]",
    options: { endpoint: { type: "string" } },
    args: [1, 1],
    help: `Sends the same event (same body and webhook-id, freshly signed) to every switched-on endpoint that
receives its type, or only to --endpoint. Waits for your receivers (up to 15 s each) and prints each
attempt. Exits 1 when any endpoint did not answer with a 2xx.

Options:
  --endpoint <endpoint-id>   Replay to this endpoint only.

Example:
  productcraft mail webhooks events replay evt_3f0c1a2b-4c5d-4e6f-8a9b-0c1d2e3f4a5b`,
    run: eventsReplay,
  },
  {
    path: ["mail", "templates", "push"],
    summary: "Create or update templates, layouts and partials from files",
    usage: "productcraft mail templates push [folder | file.hbs ...] [--dry-run] [--note <text>]",
    options: { "dry-run": { type: "boolean" }, note: { type: "string" } },
    args: [0, Infinity],
    help: `Reads the same layout as Mail's GitHub sync (default folder: the current one):

  templates/<name>.hbs           HTML body (Handlebars)
  templates/<name>.subject.txt   Subject line (required for templates)
  templates/<name>.text.txt      Plain-text body (optional)
  templates/<name>.vars.json     JSON Schema for the template data (optional)
  layouts/<name>.hbs, partials/<name>.hbs   Same files, no subject

Partials and layouts are pushed before the templates that use them. Each push that changes a template
publishes it as its next version at once (sends use it from then on); unchanged files publish nothing.
Every file is checked before anything is sent. Exits 1 when any template fails.

Options:
  --dry-run       List what would be pushed and send nothing.
  --note <text>   Version note recorded with each published version.

Examples:
  productcraft mail templates push ./emails
  productcraft mail templates push emails/templates/welcome.hbs --note "Shorter subject"`,
    run: templatesPush,
  },
];
