/** Plain-text output helpers: aligned tables and key/value blocks, no colours (pipes stay clean). */

const cell = (v: unknown): string => (v === null || v === undefined || v === "" ? "-" : String(v));

/** An aligned table with a header row. */
export function table(columns: string[], rows: unknown[][]): string {
  const text = rows.map((r) => r.map(cell));
  const widths = columns.map((c, i) => Math.max(c.length, ...text.map((r) => (r[i] ?? "").length)));
  const line = (r: string[]) =>
    r
      .map((v, i) => (i === r.length - 1 ? v : v.padEnd(widths[i] ?? 0)))
      .join("  ")
      .trimEnd();
  return [line(columns), ...text.map(line)].join("\n");
}

/** `Key   value` lines, keys padded to one width. Rows whose value is `undefined` are skipped. */
export function keyValues(pairs: Array<[string, unknown]>): string {
  const shown = pairs.filter(([, v]) => v !== undefined);
  const width = Math.max(...shown.map(([k]) => k.length));
  return shown.map(([k, v]) => `${k.padEnd(width)}  ${cell(v)}`).join("\n");
}

/** Joins a string or list of strings with ", ". */
export const list = (v: unknown): string => (Array.isArray(v) ? v.join(", ") : cell(v));
