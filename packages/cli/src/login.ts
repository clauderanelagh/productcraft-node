/**
 * `productcraft login`: get a workspace API key without pasting one. Starts an agent access
 * request on ProductCraft, prints the approval link and code, waits while a person approves it in
 * the console, then prints the key once. Same flow any agent can run over plain HTTP
 * (productcraft.co/docs/ai/api-key; RFC 8628 device authorization shape).
 */
import { spawn } from "node:child_process";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { CLI_VERSION, CliError, UsageError, credentialsPath, type Context } from "./context.js";
import type { Command } from "./commands.js";

export const PLATFORM_BASE_URL = "https://api.platform-auth.productcraft.co";
export const PLATFORM_BASE_URL_ENV = "PRODUCTCRAFT_PLATFORM_BASE_URL";

const PRESETS = [
  "full",
  "readonly",
  "mail-full",
  "mail-send",
  "mail-inbox",
  "waitlist-full",
  "waitlist-write",
  "social-full",
  "trawl-jobs",
  "flags",
  "flags-dev",
  "notify-full",
  "notify-send",
  "notify-readonly",
  "auth-full",
  "auth-readonly",
];

interface Started {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete: string;
  expires_in: number;
  interval: number;
}

interface Issued {
  api_key: string;
  key_id: string;
  name: string;
  workspace_id: string;
  workspace_slug: string | null;
  preset: string;
  allowed: string[];
  actions: string[];
  expires_at: string | null;
}

interface ErrorBody {
  code?: string;
  message?: string | string[];
  details?: { interval?: number } | null;
  request_id?: string;
}

const str = (ctx: Context, name: string): string | undefined => {
  const v = ctx.flags[name];
  return typeof v === "string" ? v : undefined;
};

async function post(ctx: Context, base: string, path: string, body: unknown): Promise<{ status: number; json: unknown }> {
  const f = ctx.io.fetch ?? fetch;
  let res: Response;
  try {
    res = await f(`${base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "user-agent": `productcraft-cli/${CLI_VERSION}` },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new CliError(`Cannot reach ${base}: ${(e as Error).message}`);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { message: text };
  }
  return { status: res.status, json };
}

function apiFailure(status: number, body: ErrorBody): CliError {
  const message = Array.isArray(body.message) ? body.message.join("; ") : (body.message ?? `HTTP ${status}`);
  return new CliError(`${message} (${body.code ?? `HTTP ${status}`}${body.request_id ? `, request_id ${body.request_id}` : ""})`);
}

/** Opens a URL in the default browser when there is one; never fails the command. */
function openBrowser(url: string): boolean {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    const child = spawn(cmd, args, { stdio: "ignore", detached: true });
    child.on("error", () => undefined);
    child.unref();
    return true;
  } catch {
    return false;
  }
}

async function login(ctx: Context): Promise<number> {
  const base = (str(ctx, "base-url") ?? ctx.io.env[PLATFORM_BASE_URL_ENV] ?? PLATFORM_BASE_URL).replace(/\/$/, "");
  const preset = str(ctx, "preset") ?? "full";
  if (!PRESETS.includes(preset)) throw new UsageError(`--preset must be one of: ${PRESETS.join(", ")}`);
  const name = str(ctx, "name") ?? "productcraft CLI";
  const reason = str(ctx, "reason");

  const started = await post(ctx, base, "/v1/agent-access/requests", {
    client_name: name,
    preset,
    ...(reason ? { reason } : {}),
  });
  if (started.status !== 201) throw apiFailure(started.status, started.json as ErrorBody);
  const req = started.json as Started;

  const say = (s: string) => (ctx.json ? ctx.io.stderr(`${s}\n`) : ctx.out(s));
  say(`Open this link to approve, and check the code matches:\n\n  ${req.verification_uri_complete}\n\n  Code: ${req.user_code}\n`);
  if (!ctx.flags["no-browser"] && !ctx.io.env.CI && process.stdout.isTTY && ctx.io.fetch === undefined) {
    openBrowser(req.verification_uri_complete);
  }
  say(`Waiting for approval (expires in ${Math.round(req.expires_in / 60)} minutes)…`);

  let interval = Math.max(1, req.interval);
  const deadline = Date.now() + req.expires_in * 1000;
  for (;;) {
    await ctx.io.sleep(interval * 1000);
    const polled = await post(ctx, base, "/v1/agent-access/token", { device_code: req.device_code });
    if (polled.status === 200) {
      const key = polled.json as Issued;
      return finish(ctx, key);
    }
    const body = (polled.json ?? {}) as ErrorBody;
    switch (body.code) {
      case "AUTHORIZATION_PENDING":
        break;
      case "SLOW_DOWN":
        interval = Math.max(interval + 5, body.details?.interval ?? 0);
        break;
      case "ACCESS_DENIED":
        throw new CliError("The request was denied. No key was issued.");
      case "EXPIRED_TOKEN":
        throw new CliError("The request expired before it was approved. Run productcraft login again.");
      default:
        if (polled.status === 429) {
          interval += 5;
          break;
        }
        throw apiFailure(polled.status, body);
    }
    if (Date.now() > deadline) throw new CliError("The request expired before it was approved. Run productcraft login again.");
  }
}

async function finish(ctx: Context, key: Issued): Promise<number> {
  let savedTo: string | null = null;
  if (ctx.flags.save === true) {
    savedTo = credentialsPath(ctx.io.env);
    await mkdir(dirname(savedTo), { recursive: true, mode: 0o700 });
    const content = `${JSON.stringify(
      { api_key: key.api_key, key_id: key.key_id, workspace_id: key.workspace_id, workspace_slug: key.workspace_slug, expires_at: key.expires_at },
      null,
      2,
    )}\n`;
    await writeFile(savedTo, content, { mode: 0o600 });
    await chmod(savedTo, 0o600);
  }
  if (ctx.json) {
    ctx.outJson({ ...key, saved_to: savedTo });
    return 0;
  }
  ctx.out(`\nApproved. Key "${key.name}" for workspace ${key.workspace_slug ?? key.workspace_id}${key.expires_at ? `, expires ${key.expires_at.slice(0, 10)}` : ""}.`);
  if (key.allowed.length) ctx.out(`It can:\n${key.allowed.map((a) => `  - ${a}`).join("\n")}`);
  ctx.out(`\nThis is the only time the key is shown. Set it in your shell:\n\n  export PRODUCTCRAFT_API_KEY=${key.api_key}\n`);
  if (savedTo) ctx.out(`Saved to ${savedTo} (readable only by you). Commands use it when PRODUCTCRAFT_API_KEY is not set.`);
  else ctx.out("Not saved anywhere. Run with --save to keep it in your user config (readable only by you).");
  return 0;
}

export const LOGIN_COMMANDS: Command[] = [
  {
    path: ["login"],
    summary: "Get a workspace API key by approving this terminal in the browser",
    usage: "productcraft login [--preset <preset>] [--name <name>] [--save]",
    options: {
      preset: { type: "string" },
      name: { type: "string" },
      reason: { type: "string" },
      save: { type: "boolean" },
      "no-browser": { type: "boolean" },
    },
    args: [0, 0],
    help: `Prints a link and a code. Open the link, sign in (or sign up), check the code matches, pick a
workspace and approve. The key is printed here once, with an export line.

Options:
  --preset <preset>     Access to ask for (default full). The person approving can narrow it, never
                        widen it. One of: ${PRESETS.join(", ")}.
                        No key from this command can create keys, manage members, roles, policies or
                        billing, or delete the workspace.
  --name <name>         Name shown on the approval page and on the key (default "productcraft CLI").
  --reason <text>       Why you need access, shown on the approval page.
  --save                Also write the key to ${"$"}XDG_CONFIG_HOME/productcraft/credentials.json
                        (default ~/.config/productcraft/credentials.json), mode 0600. Without
                        --save nothing is written to disk.
  --no-browser          Don't try to open the link.
  --base-url <url>      platform API base URL (default ${PLATFORM_BASE_URL}; env ${PLATFORM_BASE_URL_ENV}).

Examples:
  productcraft login
  productcraft login --preset mail-send --save
  export PRODUCTCRAFT_API_KEY=$(productcraft login --json | jq -r .api_key)`,
    run: login,
  },
];
