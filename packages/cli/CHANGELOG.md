# @productcraft/cli

## 0.1.0

### Minor Changes

- c9b34c9: New package: the `productcraft` command line for Mail. `mail send` (HTML, text or a saved template, with cc/bcc, tags, headers, attachments and scheduling), `mail domains list` and `mail domains verify`, `mail emails get --wait`, `mail webhooks events list` and `replay`, and `mail templates push` (the same file layout as Mail's GitHub sync). Built on `@productcraft/mail`; the API key comes from `PRODUCTCRAFT_API_KEY` or `--api-key` and is never written to disk. Human-readable output by default, `--json` for scripts; exit code 1 with the error code and request_id on API errors, 2 on invalid usage.
