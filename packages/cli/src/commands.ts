/** Command table, argument parsing, help and error reporting for `productcraft`. */
import { parseArgs, type ParseArgsConfig } from "node:util";
import { APIError, ProductCraftError } from "@productcraft/mail";
import { API_KEY_ENV, CLI_VERSION, CliError, Context, UsageError, WORKSPACE_ENV, type CliIO } from "./context.js";
import { LOGIN_COMMANDS } from "./login.js";
import { MAIL_COMMANDS } from "./mail.js";

export interface Command {
  /** Words that select the command, e.g. `["mail", "send"]`. */
  path: string[];
  summary: string;
  usage: string;
  /** Options beyond the global ones. */
  options: NonNullable<ParseArgsConfig["options"]>;
  /** Minimum and maximum positional arguments. */
  args: [number, number];
  /** Help text after the usage line: options and examples. */
  help: string;
  run(ctx: Context): Promise<number>;
}

const COMMANDS: Command[] = [...LOGIN_COMMANDS, ...MAIL_COMMANDS];

const GLOBAL_OPTIONS = {
  "api-key": { type: "string" },
  workspace: { type: "string" },
  "base-url": { type: "string" },
  json: { type: "boolean" },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "v" },
} as const;
const VALUE_FLAGS = new Set(["--api-key", "--workspace", "--base-url"]);

const GLOBAL_HELP = `Global options:
  --api-key <key>       Workspace API key. Default: the ${API_KEY_ENV} environment variable (preferred:
                        a flag lands in your shell history), else the key "productcraft login --save"
                        stored. Nothing is written to disk without --save.
  --workspace <id>      Workspace UUID or slug. Default: ${WORKSPACE_ENV}, else the key's own workspace.
  --json                Print the API response as JSON (for scripts and jq).
  -h, --help            Show help for any command.

Exit codes: 0 success, 1 API or command failure (the error code and request_id go to stderr),
2 invalid usage.`;

/** Splits argv into the command words it starts with (global flags may come first) and the rest. */
function route(argv: string[]): { words: string[]; rest: string[] } {
  const words: string[] = [];
  const rest: string[] = [];
  let i = 0;
  for (; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("-")) {
      rest.push(a);
      if (VALUE_FLAGS.has(a) && i + 1 < argv.length) rest.push(argv[++i]!);
      continue;
    }
    const candidate = [...words, a];
    if (!COMMANDS.some((c) => candidate.every((w, j) => c.path[j] === w))) break;
    words.push(a);
    if (COMMANDS.some((c) => c.path.length === candidate.length && c.path.every((w, j) => w === candidate[j]))) {
      i++;
      break;
    }
  }
  return { words, rest: [...rest, ...argv.slice(i)] };
}

/** Help for a group of commands (`productcraft`, `productcraft mail`, …). */
function groupHelp(prefix: string[]): string {
  const cmds = COMMANDS.filter((c) => prefix.every((w, j) => c.path[j] === w));
  const width = Math.max(...cmds.map((c) => c.path.join(" ").length));
  const intro =
    prefix.length === 0
      ? `productcraft ${CLI_VERSION}: the ProductCraft command line.\n\nUsage: productcraft <command> [options]\n`
      : `Usage: productcraft ${prefix.join(" ")} <command> [options]\n`;
  return `${intro}
Commands:
${cmds.map((c) => `  ${c.path.join(" ").padEnd(width)}   ${c.summary}`).join("\n")}

Run "productcraft <command> --help" for a command's options.

${GLOBAL_HELP}
`;
}

function commandHelp(c: Command): string {
  return `${c.summary}.\n\nUsage: ${c.usage}\n\n${c.help}\n\n${GLOBAL_HELP}\n`;
}

/** Prints an error the way every command reports one; returns the exit code. */
function report(io: CliIO, json: boolean, err: unknown, hint?: string): number {
  // The SDK wraps a failed workspace lookup (e.g. a revoked key) in a ConfigurationError whose cause
  // is the API error: report the API error, so its code and request_id are shown.
  const cause = err instanceof Error ? err.cause : undefined;
  const wrapped = !(err instanceof APIError) && cause instanceof APIError;
  const e = wrapped ? cause : err;
  if (e instanceof APIError) {
    if (json) {
      io.stderr(
        `${JSON.stringify({ error: { status: e.status, code: e.code ?? null, message: e.message, request_id: e.requestId ?? null, details: e.details ?? null } }, null, 2)}\n`,
      );
    } else {
      const lines = [`Error: ${e.message}`, `  code:       ${e.code ?? "(none)"} (HTTP ${e.status})`, `  request_id: ${e.requestId ?? "(none)"}`];
      if (e.details) lines.push(`  details:    ${JSON.stringify(e.details)}`);
      for (const f of e.errors) lines.push(`  ${f.param}: ${f.message}`);
      if (wrapped) lines.push(`  while:      looking up the API key's workspace (pass --workspace to skip the lookup)`);
      if (e.status === 401) lines.push(`  Check the API key (${API_KEY_ENV} or --api-key).`);
      if (e.docUrl) lines.push(`  docs:       ${e.docUrl}`);
      io.stderr(`${lines.join("\n")}\n`);
    }
    return 1;
  }
  const usage = e instanceof UsageError;
  const message = e instanceof Error ? e.message : String(e);
  if (json) io.stderr(`${JSON.stringify({ error: { code: usage ? "USAGE" : e instanceof CliError ? "CLI_ERROR" : "ERROR", message } }, null, 2)}\n`);
  else io.stderr(`Error: ${message}\n${usage && hint ? `${hint}\n` : ""}`);
  if (!usage && !(e instanceof CliError) && !(e instanceof ProductCraftError) && !json && e instanceof Error && e.stack && io.env.PRODUCTCRAFT_DEBUG) {
    io.stderr(`${e.stack}\n`);
  }
  return usage ? 2 : 1;
}

/**
 * Runs `productcraft <argv…>` and resolves to the exit code. Never throws and never calls
 * `process.exit`, so tests (and other tools) can call it with their own `io`.
 */
export async function run(argv: string[], io: Partial<CliIO> = {}): Promise<number> {
  const full: CliIO = {
    env: io.env ?? process.env,
    stdout: io.stdout ?? ((s) => void process.stdout.write(s)),
    stderr: io.stderr ?? ((s) => void process.stderr.write(s)),
    stdin:
      io.stdin ??
      (async () => {
        const chunks: Buffer[] = [];
        for await (const c of process.stdin) chunks.push(c as Buffer);
        return Buffer.concat(chunks).toString("utf8");
      }),
    cwd: io.cwd ?? process.cwd(),
    sleep: io.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
    ...(io.fetch ? { fetch: io.fetch } : {}),
  };
  const json = argv.includes("--json");
  const { words, rest } = route(argv);
  const command = COMMANDS.find((c) => c.path.length === words.length && c.path.every((w, j) => w === words[j]));

  if (!command) {
    if (rest.includes("--version") || rest.includes("-v")) {
      full.stdout(`${CLI_VERSION}\n`);
      return 0;
    }
    const unknown = rest.find((a) => !a.startsWith("-"));
    const wantsHelp = rest.includes("--help") || rest.includes("-h") || (words.length === 0 && (rest.length === 0 || unknown === "help"));
    if (wantsHelp || (!unknown && rest.length === 0)) {
      full.stdout(groupHelp(words));
      return words.length === 0 || wantsHelp ? 0 : 2;
    }
    full.stderr(
      `Error: unknown command "${[...words, unknown ?? rest[0]].join(" ")}".\n\n${groupHelp(words)}`,
    );
    return 2;
  }

  const hint = `Run "productcraft ${command.path.join(" ")} --help" for usage.`;
  let parsed: { values: Record<string, unknown>; positionals: string[] };
  try {
    parsed = parseArgs({ args: rest, options: { ...GLOBAL_OPTIONS, ...command.options }, allowPositionals: true, strict: true });
  } catch (e) {
    return report(full, json, new UsageError((e as Error).message.replace(/^TypeError \[[A-Z_]+\]: /, "")), hint);
  }
  if (parsed.values.help) {
    full.stdout(commandHelp(command));
    return 0;
  }
  const [min, max] = command.args;
  if (parsed.positionals.length < min || parsed.positionals.length > max) {
    return report(full, json, new UsageError(`expected: ${command.usage}`), hint);
  }
  const ctx = new Context(full, parsed.values, parsed.positionals);
  try {
    return await command.run(ctx);
  } catch (e) {
    return report(full, json, e, hint);
  }
}

/** Entry point of the `productcraft` bin: runs with `process.argv` and sets the exit code. */
export async function main(): Promise<void> {
  process.exitCode = await run(process.argv.slice(2));
}
