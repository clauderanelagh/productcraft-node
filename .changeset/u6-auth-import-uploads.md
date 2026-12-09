---
"@productcraft/auth": minor
---

Staged uploads for end-user import: `auth.admin.app(id).endUsers.imports.uploads.create()` and `.retrieve()`, and the public `auth.endUsers.imports.uploads.send(token, { body, content_type })` (no API key: the upload URL is the credential). `imports.create()` and `imports.dryRun()` take `upload_id` in place of `body` (the body and its `content_type` are all or nothing), and `imports.mappings.suggest()` takes `upload_id` in place of `columns`.
