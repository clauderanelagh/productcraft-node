# Migrating to productcraft 2.0

Trawl (AI web extraction) was discontinued on 2026-12-30 and its API no longer runs. `productcraft` 2.0 removes it from the umbrella. Nothing else changes: every other product, option and export is the same as in 1.x.

<!-- snippet-preamble: import { ProductCraft } from "productcraft"; declare const pc: ProductCraft; -->

## What breaks

- `pc.trawl`, the `Trawl` class export, the `TrawlErrorCode` type and `overrides.trawl` are gone.
- `PC_BASE_URL` (re-exported from `@productcraft/core` 2.0) no longer has a `trawl` key.

Calls to `pc.trawl` had already stopped working when the service was shut down, so removing them from your code is the whole migration.

```ts before
const job = await pc.trawl.jobs.create({ description: "Extract the title.", json_schema: {} });
```

```ts
// Removed: Trawl is discontinued. Every other product is unchanged.
for await (const list of pc.waitlist.lists.list()) console.log(list.id);
```

`@productcraft/trawl` is deprecated on npm and gets no further releases.
