/**
 * Reads templates from disk in the layout Mail's GitHub sync uses, so one folder
 * works for both:
 *
 *   templates/<name>.hbs         the HTML body (Handlebars)
 *   templates/<name>.subject.txt the subject line (templates only)
 *   templates/<name>.text.txt    optional plain-text body
 *   templates/<name>.vars.json   optional JSON Schema for the data
 *   layouts/<name>.hbs, partials/<name>.hbs  (same siblings, no subject)
 */
import { readdir, stat } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { CliError, type Context } from "./context.js";

export type TemplateKind = "template" | "layout" | "partial";

export interface TemplateFile {
  name: string;
  kind: TemplateKind;
  /** Path of the `.hbs` file, relative to the working directory. */
  path: string;
  subject: string;
  body_html: string;
  body_text?: string;
  variables_schema?: Record<string, unknown>;
}

const NAME_RE = /^[a-z0-9][a-z0-9_-]*$/;
const KIND_DIRS: Record<string, TemplateKind> = { templates: "template", layouts: "layout", partials: "partial" };
/** Partials and layouts first: a template that uses one must find it already pushed. */
const ORDER: Record<TemplateKind, number> = { partial: 0, layout: 1, template: 2 };

const isDir = async (p: string) => (await stat(p).catch(() => undefined))?.isDirectory() ?? false;

async function hbsIn(dir: string): Promise<string[]> {
  return (await readdir(dir)).filter((f) => f.endsWith(".hbs")).sort().map((f) => join(dir, f));
}

/** Expands the given files and folders to `.hbs` files with their kind. */
async function expand(ctx: Context, inputs: string[]): Promise<Array<{ file: string; kind: TemplateKind }>> {
  const out: Array<{ file: string; kind: TemplateKind }> = [];
  for (const input of inputs) {
    const abs = ctx.resolvePath(input);
    const info = await stat(abs).catch(() => undefined);
    if (!info) throw new CliError(`Not found: ${input}`);
    if (info.isFile()) {
      if (!abs.endsWith(".hbs")) throw new CliError(`${input}: expected a .hbs file or a folder`);
      out.push({ file: abs, kind: KIND_DIRS[basename(dirname(abs))] ?? "template" });
      continue;
    }
    let found = false;
    for (const [sub, kind] of Object.entries(KIND_DIRS)) {
      if (!(await isDir(join(abs, sub)))) continue;
      for (const file of await hbsIn(join(abs, sub))) out.push({ file, kind });
      found = true;
    }
    if (!found) {
      // A folder of .hbs files: templates/, layouts/ or partials/ itself, or a flat folder of templates.
      const kind = KIND_DIRS[basename(abs)] ?? "template";
      for (const file of await hbsIn(abs)) out.push({ file, kind });
    }
  }
  return out;
}

/** Loads every template under `inputs`, checks names, subjects and vars.json, and orders them for pushing. */
export async function loadTemplates(ctx: Context, inputs: string[]): Promise<TemplateFile[]> {
  const files = await expand(ctx, inputs);
  if (files.length === 0) {
    throw new CliError(
      `No templates found in ${inputs.join(", ")}. Expected templates/<name>.hbs, layouts/<name>.hbs or partials/<name>.hbs.`,
    );
  }
  const seen = new Map<string, string>();
  const problems: string[] = [];
  const result: TemplateFile[] = [];
  for (const { file, kind } of files) {
    const rel = relative(ctx.io.cwd, file) || file;
    const name = basename(file, ".hbs");
    const stem = file.slice(0, -".hbs".length);
    if (!NAME_RE.test(name)) {
      problems.push(`${rel}: name must be lowercase letters, digits, "-" or "_", starting with a letter or digit`);
      continue;
    }
    const other = seen.get(name);
    if (other) {
      problems.push(`${rel}: the name "${name}" is also used by ${other}`);
      continue;
    }
    seen.set(name, rel);
    const optional = async (suffix: string) => {
      const p = `${stem}${suffix}`;
      return (await stat(p).catch(() => undefined))?.isFile() ? ctx.readText(p) : undefined;
    };
    const body_html = await ctx.readText(file);
    const subjectRaw = await optional(".subject.txt");
    const body_text = await optional(".text.txt");
    const varsRaw = await optional(".vars.json");
    if (kind === "template" && !subjectRaw?.trim()) {
      problems.push(`${rel}: missing ${basename(stem)}.subject.txt (every template needs a subject)`);
      continue;
    }
    let variables_schema: Record<string, unknown> | undefined;
    if (varsRaw !== undefined) {
      try {
        const parsed: unknown = JSON.parse(varsRaw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("must be a JSON object");
        variables_schema = parsed as Record<string, unknown>;
      } catch (e) {
        problems.push(`${basename(stem)}.vars.json: ${(e as Error).message}`);
        continue;
      }
    }
    result.push({
      name,
      kind,
      path: rel,
      subject: kind === "template" ? (subjectRaw ?? "").replace(/\r?\n$/, "") : "",
      body_html,
      ...(body_text !== undefined ? { body_text } : {}),
      ...(variables_schema ? { variables_schema } : {}),
    });
  }
  if (problems.length) throw new CliError(`Nothing was pushed:\n  ${problems.join("\n  ")}`);
  return result.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.name.localeCompare(b.name));
}
