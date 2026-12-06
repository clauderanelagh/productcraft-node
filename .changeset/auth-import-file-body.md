---
"@productcraft/auth": minor
---

End-user import sends the file. `auth.admin.app(id).endUsers.imports.create({ body, content_type, … })` now uploads the CSV or NDJSON as it is (a string, `Uint8Array`, `ArrayBuffer`, `Blob` or `ReadableStream`) with the `Content-Type` you name, including its charset (`"text/csv; charset=windows-1252"` for Excel-on-Windows files), plus `mapping_id`, `on_existing`, `unsupported_hash` and `header`. Before this, `imports.create()` sent no body, so every call failed with 400. It still resolves to `Auth.ImportJob` (HTTP 202).

New: `imports.dryRun({ body, content_type, … })` validates the same request without writing anything and resolves to `Auth.ImportDryRun` (counts of valid, invalid and duplicate rows, what it would create, update or skip, and the first row errors). Also new from the API: `imports.list()` for recent import jobs and `imports.mappings.{list,create,retrieve,update,delete,suggest}` for saved column mappings.
