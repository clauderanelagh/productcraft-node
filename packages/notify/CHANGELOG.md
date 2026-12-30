# @productcraft/notify

## 1.1.2

### Patch Changes

- Updated dependencies [11e83d1]
  - @productcraft/core@2.0.0

## 1.1.1

### Patch Changes

- 575ba34: Refreshed from the production specs: realistic request examples in the docs, and error-code lists that match what the APIs return. No API change.

## 1.1.0

### Minor Changes

- d5777b3: Refresh notify OpenAPI types from production.

## 1.0.0

### Major Changes

- c981f9c: Refresh notify OpenAPI types from production.

  **Breaking:** fields the API already required are now required in the types: `name` on `categories.create()`, and `category_key`, `name` and `routing` on `notificationTypes.create()` and `notificationTypes.replaceByKey()`. Calls without them were already refused with 400 `VALIDATION_ERROR`; add them. `update()` is unchanged. See the [1.0 migration guide](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/notify-1.0.0.md).

### Minor Changes

- 02f5acc: Refresh notify OpenAPI types from production.

## 0.4.1

### Patch Changes

- 9478a4a: README: Flags and Notify are included in every ProductCraft plan (link to https://productcraft.co/pricing), no longer described as free during a preview.

## 0.4.0

### Minor Changes

- ca41983: Approval requests ("agents propose, humans approve") and the webhook channel:
  - `@productcraft/notify`: `notify.approvals.create / list / retrieve / cancel / recordDecision` (ask people a yes/no question on any channel; `wait_seconds` waits for the answer), `notify.client({ token }).approvals.retrieve / decide`, the `approval` config on notification types, the `webhook` channel, and the `approval.resolved` and `notification.webhook` webhook events.
  - `@productcraft/notify-js`: `client.approvals.get(id)` and `client.approvals.decide(id, "approve" | "reject", reason?)`.
  - `@productcraft/notify-react`: `<NotifyApproval item={item} />` (who asks, a reason box, Approve and Reject, then the outcome), rendered by `<NotifyInbox/>` for approval items; strings in all six locales.

## 0.3.0

### Minor Changes

- 01fa1a3: Hosted preference page and batching:
  - `notify.recipients.createPreferenceLink(externalId, { category_key? })`: a signed, year-long link to the page Notify hosts where a recipient switches categories per channel, sets quiet hours and a time zone, or unsubscribes from everything (critical types excepted). Notify emails already link to it from their one-click unsubscribe header and as `{{{preferences_url}}}`.
  - `notify.settings.update({ branding })`: name, logo, accent colour and privacy link of that page.
  - `batch` on notification types: a window (fixed or sliding, per data key) or a daily/weekly digest at the recipient's local time. Email and push send one message per batch rendered with `batch.count`, `batch.items` and `batch.actors`; the inbox collapses.
  - `notify.batches.list()`, `.retrieve(batchId)` and `.flush(batchId)`; deliveries carry `batch_id`, and dry runs say which batch a send would join.

## 0.2.0

### Minor Changes

- 810d5ac: Spec refresh: `effective_quiet_hours` on preference sets (the window that applies: the recipient's own or the workspace default), the `default_off` delivery reason (a channel off by default that the recipient never turned on, distinct from `suppressed_preference`), `cancellation_key` limited to `A-Z a-z 0-9 . _ : @ | -`, and Idempotency-Keys may contain dots (`invoice.paid:inv_123`).

## 0.1.1

### Patch Changes

- 01bee2f: Refreshed from the live Notify API: every operation documents its `401` and the `ErrorResponseDto` error envelope, the removed error codes `MAIL_NOT_ENABLED`, `EMAIL_PAUSED` and `EMAIL_BACKLOG_FULL` are gone, and client routes name `SERVICE_NOT_ENABLED` (Notify turned off for the workspace). The README now points at `@productcraft/notify-js` and `@productcraft/notify-react`, which have shipped.

## 0.1.0

### Minor Changes

- 299a794: New package `@productcraft/notify` (preview): one call notifies a user across an in-app inbox, email (through ProductCraft Mail), web push, APNs and FCM.
  - `Notify`: the generated client for recipients (`identify`, `bulkIdentify`, devices, preferences, timeline, erasure), categories, notification types and their per-channel templates (versions, revert, `replaceByKey`), `notifications.send` (always with an `Idempotency-Key`; `dry_run` typed), cancel and retract, deliveries, recipient tokens (`recipientTokens.mint`, `recipients.revokeTokens`, `settings.revokeAllTokens`), channels (APNs and FCM credentials you upload, VAPID keys), settings, setup status, stats, export and webhooks with typed events (`webhooks.unwrap`).
  - `notify.client({ token })`: browser- and app-safe calls for one recipient (inbox list, counts, mark, interact; device registration; web push key; preferences) with the short-lived recipient token your backend mints. It sends only that token, never an API key, and refuses a `pcft_` key. `notify.client` is still the typed `openapi-fetch` escape hatch (`notify.client.GET(…)`).
  - `@productcraft/notify/testing`: the generated `createMockFetch()`.
  - `productcraft`: `pc.notify`.
  - `@productcraft/core`: `PC_BASE_URL.notify`.

### Patch Changes

- Updated dependencies [299a794]
  - @productcraft/core@1.5.0
