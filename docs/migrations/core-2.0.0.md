# Migrating to @productcraft/core 2.0

Trawl (AI web extraction) was discontinued on 2026-12-30. The only change in `@productcraft/core` 2.0 is that the 0.x helper `PC_BASE_URL` no longer has a `trawl` key. Nothing else changed.

<!-- snippet-preamble: import { PC_BASE_URL } from "@productcraft/core"; -->

```ts before
const url = PC_BASE_URL.trawl;
```

```ts
// Removed: the Trawl API no longer runs. Other products' base URLs are unchanged.
const url = PC_BASE_URL.mail;
```
