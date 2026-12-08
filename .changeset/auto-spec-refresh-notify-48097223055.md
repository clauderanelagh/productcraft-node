---
"@productcraft/notify": major
---

Refresh notify OpenAPI types from production.

**Breaking:** fields the API already required are now required in the types: `name` on `categories.create()`, and `category_key`, `name` and `routing` on `notificationTypes.create()` and `notificationTypes.replaceByKey()`. Calls without them were already refused with 400 `VALIDATION_ERROR`; add them. `update()` is unchanged. See the [1.0 migration guide](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/notify-1.0.0.md).
