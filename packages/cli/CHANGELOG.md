# @productcraft/cli

## 0.3.0

### Minor Changes

- 11e83d1: Remove Trawl, which was discontinued on 2026-12-30 (its API no longer runs). `productcraft` drops `pc.trawl`, the `Trawl` and `TrawlErrorCode` exports and `overrides.trawl`; `@productcraft/core` drops `PC_BASE_URL.trawl`; the CLI no longer offers the `trawl-jobs` key preset; `@productcraft/platform-auth` drops `trawl` from its product unions and `trawl-jobs` from its key presets. Nothing else changes. Migration guides: [productcraft 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/productcraft-2.0.0.md), [core 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/core-2.0.0.md), [platform-auth 2.0](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/platform-auth-2.0.0.md). `@productcraft/trawl` is deprecated on npm.

### Patch Changes

- @productcraft/mail@2.2.1

## 0.2.0

### Minor Changes

- 3e876eb: Add `productcraft login`: get a workspace API key without copying one from the console. It prints a link and a code; a person signs in, checks the code, picks a workspace and approves, and the key is printed in the terminal once with an `export PRODUCTCRAFT_API_KEY=…` line. `--preset` asks for less (the approver can narrow it, never widen it), and `--save` stores the key in `~/.config/productcraft/credentials.json` (mode 0600), which the other commands then use. Nothing is written to disk without `--save`.

## 0.1.0

### Minor Changes

- c9b34c9: New package: the `productcraft` command line for Mail. `mail send` (HTML, text or a saved template, with cc/bcc, tags, headers, attachments and scheduling), `mail domains list` and `mail domains verify`, `mail emails get --wait`, `mail webhooks events list` and `replay`, and `mail templates push` (the same file layout as Mail's GitHub sync). Built on `@productcraft/mail`; the API key comes from `PRODUCTCRAFT_API_KEY` or `--api-key` and is never written to disk. Human-readable output by default, `--json` for scripts; exit code 1 with the error code and request_id on API errors, 2 on invalid usage.
