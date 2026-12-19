import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { Mail } from "@productcraft/mail";

declare const __PC_CLI_VERSION__: string;
/** The published version of `@productcraft/cli`. */
export const CLI_VERSION: string = typeof __PC_CLI_VERSION__ === "string" ? __PC_CLI_VERSION__ : "0.0.0-dev";

/** Where the CLI reads and writes. `run()` fills in the process defaults; tests pass their own. */
export interface CliIO {
  /** Environment variables (default `process.env`). */
  env: Record<string, string | undefined>;
  /** Writes one chunk to standard output. */
  stdout: (text: string) => void;
  /** Writes one chunk to standard error. */
  stderr: (text: string) => void;
  /** Reads standard input to the end (for `--html-file -`). */
  stdin: () => Promise<string>;
  /** Directory relative paths resolve against (default `process.cwd()`). */
  cwd: string;
  /** `fetch` used for every API call (default the global one). */
  fetch?: typeof fetch;
  /** Waits between polls (default `setTimeout`). */
  sleep: (ms: number) => Promise<void>;
}

/** A mistake in how the command was called: printed with a pointer to `--help`, exit code 2. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

/** A failure that is not an API error (file not found, nothing matched): exit code 1. */
export class CliError extends Error {
  override readonly name = "CliError";
}

export interface GlobalFlags {
  "api-key"?: string;
  workspace?: string;
  "base-url"?: string;
  json?: boolean;
}

export const API_KEY_ENV = "PRODUCTCRAFT_API_KEY";
export const WORKSPACE_ENV = "PRODUCTCRAFT_WORKSPACE_ID";
export const MAIL_BASE_URL_ENV = "PRODUCTCRAFT_MAIL_BASE_URL";

/**
 * Where `productcraft login --save` keeps the key: `$XDG_CONFIG_HOME/productcraft/credentials.json`,
 * else `~/.config/productcraft/credentials.json`. Written only with `--save`, mode 0600.
 */
export function credentialsPath(env: Record<string, string | undefined>): string {
  const base = env.XDG_CONFIG_HOME || join(env.HOME || homedir(), ".config");
  return join(base, "productcraft", "credentials.json");
}

/** The key saved by `productcraft login --save`, or undefined. */
export function savedApiKey(env: Record<string, string | undefined>): string | undefined {
  try {
    const parsed = JSON.parse(readFileSync(credentialsPath(env), "utf8")) as { api_key?: unknown };
    return typeof parsed.api_key === "string" && parsed.api_key ? parsed.api_key : undefined;
  } catch {
    return undefined;
  }
}

/** Everything a command needs: parsed flags, positionals, output helpers and a lazily built client. */
export class Context {
  #mail: Mail | undefined;
  constructor(
    readonly io: CliIO,
    readonly flags: GlobalFlags & Record<string, unknown>,
    readonly positionals: string[],
  ) {}

  get json(): boolean {
    return this.flags.json === true;
  }

  /**
   * The Mail client. The key comes from `--api-key`, else `PRODUCTCRAFT_API_KEY`, else the file
   * `productcraft login --save` wrote. The CLI only writes a key to disk with `login --save`.
   */
  mail(): Mail {
    if (this.#mail) return this.#mail;
    const apiKey = this.flags["api-key"] ?? this.io.env[API_KEY_ENV] ?? savedApiKey(this.io.env);
    if (!apiKey) {
      throw new UsageError(
        `No API key. Run "productcraft login", or set ${API_KEY_ENV} (create one in the console under Workspace > API keys), or pass --api-key.`,
      );
    }
    const workspaceId = this.flags.workspace ?? this.io.env[WORKSPACE_ENV];
    const baseUrl = this.flags["base-url"] ?? this.io.env[MAIL_BASE_URL_ENV];
    this.#mail = new Mail({
      apiKey,
      ...(workspaceId ? { workspaceId } : {}),
      ...(baseUrl ? { baseUrl } : {}),
      ...(this.io.fetch ? { fetch: this.io.fetch } : {}),
    });
    return this.#mail;
  }

  out(text = ""): void {
    this.io.stdout(text.endsWith("\n") ? text : `${text}\n`);
  }

  /** Prints `value` as indented JSON (the `--json` output of every command). */
  outJson(value: unknown): void {
    this.out(JSON.stringify(value, null, 2));
  }

  /** Reads a file (or standard input for `-`) as UTF-8 text. */
  async readText(path: string): Promise<string> {
    if (path === "-") return this.io.stdin();
    return (await this.readBytes(path)).toString("utf8");
  }

  async readBytes(path: string): Promise<Buffer> {
    try {
      return await readFile(resolve(this.io.cwd, path));
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      throw new CliError(code === "ENOENT" ? `File not found: ${path}` : `Cannot read ${path}: ${(e as Error).message}`);
    }
  }

  resolvePath(path: string): string {
    return resolve(this.io.cwd, path);
  }
}
