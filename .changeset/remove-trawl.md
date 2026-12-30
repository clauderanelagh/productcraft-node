---
"productcraft": major
"@productcraft/core": major
"@productcraft/platform-auth": major
"@productcraft/cli": minor
---

Remove Trawl, which was discontinued on 2026-12-30 (its API no longer runs). `productcraft` drops `pc.trawl`, the `Trawl` and `TrawlErrorCode` exports and `overrides.trawl`; `@productcraft/core` drops `PC_BASE_URL.trawl`; the CLI no longer offers the `trawl-jobs` key preset; `@productcraft/platform-auth` drops `trawl` from its product unions and `trawl-jobs` from its key presets. Nothing else changes. Migration guides: [productcraft 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/productcraft-2.0.0.md), [core 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/core-2.0.0.md), [platform-auth 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/platform-auth-2.0.0.md). `@productcraft/trawl` is deprecated on npm.
