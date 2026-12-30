# @productcraft/waitlist

## 2.8.1

### Patch Changes

- Updated dependencies [11e83d1]
  - @productcraft/core@2.0.0

## 2.8.0

### Minor Changes

- b819131: Refresh waitlist OpenAPI types from production.

## 2.7.0

### Minor Changes

- c981f9c: Refresh waitlist OpenAPI types from production.

## 2.6.0

### Minor Changes

- 9dabf83: Referral reward fulfilment: the `entry.milestone_reached` webhook event (typed, with `data.milestone`), `lists.milestoneAwards.list()` / `.update()` to track handing rewards out, and the `milestone_template_name` workspace setting.

## 2.5.0

### Minor Changes

- daf4682: Invite waves and access codes: `lists.inviteWaves.create/list/retrieve/cancel` (the next N by place in line, now or on a schedule, into an Auth app or with single-use access codes) and `lists.accessCodes.redeem()`.

## 2.4.0

### Minor Changes

- 82e8e80: Entrant status page: `entries.me({ token })` on the public scope (place in line, referral link and count, rewards progress, status link), and the waitlist settings `signup_page_url` and `status_page_url`.

## 2.3.0

### Minor Changes

- d260d11: Referral fraud checks and bot checks: `lists.entries.release()` for held entries, the `held` entry status and `fraud_signals` on entries, waitlist settings `fraud_protection` and `captcha_provider` / `captcha_site_key` / `captcha_secret_key` (reCAPTCHA, Turnstile or hCaptcha), `captcha` on the public info, and `captcha_token` / `device_id` on public sign-ups.

## 2.2.0

### Minor Changes

- 457b503: Email confirmation (double opt-in): `entries.confirm({ token })` and `entries.resendConfirmation({ email })` on the public scope; waitlist `settings.email_confirmation` and `confirmation_expiry_days`; the `unconfirmed` entry status, `confirmed_at` on entries, `email_confirmation` on the public info, and the `confirm_template_name` workspace setting.

## 2.1.0

### Minor Changes

- b5edeb1: Re-export `PaymentRequiredError` (402). Trawl's `jobs.create` documents `402 TRAWL_CREDITS_EXHAUSTED`, so its JSDoc and api.md error table now list it.

  Noun model names from the spec: Trawl's stats are `Trawl.Stats`, `StatsTotals`, `StatsWindowTotals`, `StatsSeries` and `StatsSeriesPoint`; every product's webhook lists and replay are `WebhookEndpointList`, `WebhookEventList` and `WebhookEventReplay`. The former names (`TrawlWorkspaceStats`, `ListWebhookEndpoints`, `ReplayWebhookEvent`, …) stay as deprecated aliases. Examples name their results after the thing (`const webhookEndpoint`, `const stats`), not the response shape.

### Patch Changes

- Updated dependencies [b5edeb1]
  - @productcraft/core@1.3.0

## 2.0.0

### Major Changes

- a689df7: **Breaking: `lists.entries.bulk()` row errors carry the string error code.** A failed row is `{ code, status_code, message }`, where `code` is a `Waitlist.ErrorCode` (`NOT_FOUND`, `CONFLICT`, ...) like a thrown error's; the HTTP status moved from `code` to `status_code`. The Waitlist API already sends this shape, so 1.x types were wrong at runtime. Migration guide: https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/waitlist-2.0.0.md

  Also: `settings.notifications.test(slot)` takes the slot union (`"welcome" | "approved" | "rejected"`), `@productcraft/waitlist/testing` exports `signWebhook()`, and the `lists.analytics.timeline` reference example passes a valid range.

## 1.2.0

### Minor Changes

- 9536669: App-mail review fixes, all from the spec or the shared runtime:
  - **`withResponse().rateLimit` works on every product.** ProductCraft APIs send one set of `X-RateLimit-*` headers per named window (`-short`, one second; `-long`, one minute), which 1.x parsed as nothing. `rateLimit` is now the binding window (fewest left), with `window` naming it and `windows` holding each one. New type `RateLimitWindow`.
  - **Mail: a send without content no longer compiles.** `Mail.EmailSendParams` (and each `emails.batch` row) is html with a subject, text with a subject, or a template; `mail.emails.send({ from, to })`, and html together with a template, are type errors instead of a 400 `EMAIL_CONTENT_CONFLICT`. The generated examples in api.md and the README send a body.
  - **Model names are nouns.** Mail: `EmailSendResponse` (was `SendEmail`), `EmailBatchResponse` (`SendBatchOpenApi`), `TemplateSendResponse` (`SendAccepted`), `MessageEraseResponse` (`DeleteByRecipient`), `IntegrationList`, `SmtpConfigList`, `TemplateTagList`; every product with webhooks: `WebhookEventTypeList` (was `ListWebhookEventTypes`). The old names stay as deprecated aliases for all of 1.x. Object models are named interfaces, so editors show `Mail.WebhookEndpointWithSecret`, not `components["schemas"]["WebhookEndpointWithSecretDto"]`.
  - **Mail: `received.timeline()`** is the daily count of received mail (it never counted sends). `messages.timeline()` and `Mail.MessageTimelineParams` stay as deprecated aliases.
  - **Mail: `mailboxes.messages.*(mailboxId, messageId)`** instead of `(id, mid)` (positional names only; calls are unchanged).
  - **Every product re-exports the runtime's types**: `import type { Page, PagePromise, APIPromise, RequestOptions, ClientOptions, PollOptions, WithResponse, RateLimitInfo, LastResponse } from "@productcraft/mail"`, and in the namespace (`Mail.Page<Mail.Email>`), so nothing has to import `@productcraft/core`, which strict pnpm and Yarn PnP refuse as a transitive dependency.

### Patch Changes

- Updated dependencies [9536669]
  - @productcraft/core@1.2.0

## 1.1.0

### Minor Changes

- 5084e47: `webhooks.sign({ payload })` signs a test event the way ProductCraft signs deliveries, for testing a handler with `webhooks.unwrap`. Reference examples use the spec's parameter examples, and type hovers no longer show the internal `Open<…>` wrapper.

### Patch Changes

- Updated dependencies [5084e47]
  - @productcraft/core@1.1.0

## 1.0.2

### Patch Changes

- 99207cc: Types now resolve for CommonJS consumers on `moduleResolution: node16`/`nodenext`: each `exports` entry points `require` at the CommonJS declarations (`dist/*.d.cts`) instead of the ESM `.d.ts`, which TypeScript rejected with TS1479. `@productcraft/<product>/testing` now resolves under `moduleResolution: node10` too (a `typesVersions` fallback). `@productcraft/auth` no longer imports jose's ESM-only types in its public declarations; `AuthClaims`, `AuthGetKeyFn` and the JWKS key types are structurally identical and still work with `jose.jwtVerify`. No runtime change.
- Updated dependencies [99207cc]
  - @productcraft/core@1.0.1

## 1.0.1

### Patch Changes

- Updated dependencies [ac1db59]
- Updated dependencies [9facfd6]
- Updated dependencies [6aa992e]
  - @productcraft/core@1.0.0

## 1.0.0

### Major Changes

- 2514c25: **@productcraft/waitlist 1.0: generated resource methods, stable.** Every operation is now a method generated from the Waitlist OpenAPI spec over the shared `@productcraft/core` runtime:
  - `waitlist.lists.*` for the waitlists themselves (`create`, `list`, `retrieve`, `update`, `updateStatus`, `delete`), `waitlist.lists.entries.*` (`list`, `retrieve`, `update`, `delete`, `bulk`, `count`, `export`, `inviteToApp`), `lists.variants`, `lists.testEntries`, `lists.analytics`, plus `settings`, `stats` and `waitlist.webhooks.endpoints/events/eventTypes`.
  - `new Waitlist().public({ workspace, waitlist })`: the keyless, browser-safe scope for signup forms (`entries.create`, `info.retrieve`, `leaderboard.list`). It never sends a credential, even from a keyed client.
  - `waitlist.webhooks.unwrap({ payload, headers, secret? })` verifies Standard Webhooks or the older `X-Waitlist-Signature` and returns the typed `entry.created` / `entry.approved` / `entry.rejected` union, then `UnknownWebhookEvent`.
  - Auto-pagination (`for await`), automatic `Idempotency-Key` on creates and the public submit, retries with backoff honouring `Retry-After`, per-attempt timeouts, typed error classes carrying `requestId` and `docUrl`, `lastResponse` and `.withResponse()`. The CSV export resolves to the raw `Response`.
  - `@productcraft/waitlist/testing` exports `createMockFetch()`; the package ships `api.md` and `manifest.json`.

  Breaking: a client constructed with a workspace key in a browser now throws `ConfigurationError` unless you pass `dangerouslyAllowBrowser: true` (the keyless client is unaffected). Not breaking for `.client` users: `waitlist.client` is still the typed `openapi-fetch` client over the same `paths`. The deprecated `/webhooks` and `/webhooks/{id}` routes and the bare `/leaderboard` array have no SDK methods (use `.client`, or `webhooks.endpoints` and `public(…).leaderboard.list()`). Requires Node 20.3+. Migration guide: https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/waitlist-1.0.0.md

### Patch Changes

- ca7418e: Refresh waitlist OpenAPI types from production.

## 0.2.5

### Patch Changes

- 32e342a: Refresh waitlist OpenAPI types from production.

## 0.2.4

### Patch Changes

- b87f6f9: Refresh waitlist OpenAPI types from production.

## 0.2.3

### Patch Changes

- 4a00e63: Refresh waitlist OpenAPI types from production.
- Updated dependencies [1a6edbb]
  - @productcraft/core@0.4.0

## 0.2.2

### Patch Changes

- 534e23d: Refresh waitlist OpenAPI types from production.

## 0.2.1

### Patch Changes

- fc081fa: Refresh waitlist OpenAPI types from production.

## 0.2.0

### Minor Changes

- ed8300f: Credentials from the environment. Server-side, omit `auth` and every client reads your `pcft_` workspace key from `PRODUCTCRAFT_API_KEY`; an explicit `auth` still wins. `auth.consumer()` now takes an optional slug that defaults to `PRODUCTCRAFT_AUTH_APP`, and consumer routes never read a credential from the environment (pass `auth` explicitly for PAK-only consumer routes). Hosts are never read from the environment: override them in code with `baseUrl`. No fallback happens where there is no `process` global (browsers).

### Patch Changes

- d26dd1e: Refresh waitlist OpenAPI types from production.
- Updated dependencies [ed8300f]
  - @productcraft/core@0.3.0

## 0.1.2

### Patch Changes

- f696df6: Refresh waitlist OpenAPI types from production.
- 5adf146: Refresh waitlist OpenAPI types from production.
- bee8f96: Package metadata: homepage now points at the product docs on productcraft.co, an issue tracker link is listed, and README links work on npmjs.com.
- Updated dependencies [bee8f96]
  - @productcraft/core@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies [2904862]
  - @productcraft/core@0.2.0

## 0.1.0

### Minor Changes

- f49319c: Rename the per-product packages to the rebranded product names — the
  final step of the ProductCraft rebrand (Heimdall→Auth, Envoi→Mail,
  Rally→Waitlist, Agora→Social):
  - `@productcraft/heimdall` → `@productcraft/auth` (class `Heimdall` → `Auth`)
  - `@productcraft/heimdall-passport` → `@productcraft/auth-passport`
    (`createHeimdallJwtStrategy` → `createAuthJwtStrategy`)
  - `@productcraft/envoi` → `@productcraft/mail` (class `Envoi` → `Mail`)
  - `@productcraft/rally` → `@productcraft/waitlist` (class `Rally` → `Waitlist`)
  - `@productcraft/agora` → `@productcraft/social` (class `Agora` → `Social`)
  - `@productcraft/core`: `PC_BASE_URL` keys renamed to match
    (`heimdall`→`auth`, `envoi`→`mail`, `rally`→`waitlist`, `agora`→`social`)
  - `productcraft` umbrella: accessors renamed (`pc.auth`, `pc.mail`,
    `pc.waitlist`, `pc.social`); per-surface config overrides moved under
    a nested `overrides` key because the Auth surface's flat `auth` key
    would collide with the shared `auth` credential field.

  Wire contracts are unchanged: the legacy consumer JWT issuer literal
  stays `"heimdall"` (exported as `AUTH_LEGACY_ISSUER`), `pcft:heimdall:` /
  `pcft:envoi:` resource URNs, `ENVOI_*` error codes, and all old hosts
  keep working. The old npm package names remain published and receive a
  deprecation notice pointing here.

### Patch Changes

- Updated dependencies [f49319c]
  - @productcraft/core@0.1.0

## 0.0.10

### Patch Changes

- ffab086: Regenerate all surfaces from the post-rebrand-scrub API specs: every
  operation/property description now uses the new product names (Auth,
  Mail, Social, Waitlist); stale permission strings in descriptions
  corrected to the live catalog (auth._/mail._/social._/waitlist._).
  The Waitlist workspace-settings endpoint is now documented at its
  canonical path `/v1/workspaces/{workspace_id}/waitlist/settings`
  (the old `/rally/settings` path still works on the wire for existing
  clients). No request/response shape, auth, or scope changes.

## 0.0.9

### Patch Changes

- 3f9c383: Regenerate all specs against the rebranded production APIs.

  Now that the monorepo's OpenAPI `setTitle()` calls are fixed, the live
  `/docs-json` serves the new product names, so `pnpm refresh-specs` picks up
  the correct branding (`Auth API`, `Social API`, `Mail API`, `Waitlist API`)
  plus every API change since the last (pre-rebrand) snapshot:
  - **heimdall (Auth)** — **breaking surface change.** The invite API was
    redesigned from app/workspace invites to **end-user invites**. The old
    `appController*Invite` operations are gone, so the SDK wrappers were
    retargeted:
    - `heimdall.app(appId).invites.{list,create,revoke}` now drive the
      end-user-invite admin endpoints (`/v1/apps/{app_id}/end-users/invites`);
      `create` takes `CreateEndUserInviteDto` (was `CreateInviteDto`).
    - `heimdall.consumer(slug).auth.acceptInvite(...)` is new — the
      accept-invite flow moved to the consumer (end-user) surface
      (`/{app_slug}/v1/auth/accept-invite`, `ConsumerAcceptInviteDto`).
    - `heimdall.apps.acceptInvite(...)` was **removed** (the app-admin
      accept operation no longer exists upstream).
    - Exported types: `CreateInviteDto` / `AcceptInviteDto` →
      `CreateEndUserInviteDto` / `ConsumerAcceptInviteDto`, plus
      `EndUserInviteResponseDto`.
  - **envoi (Mail)** — picks up the GitHub-OAuth integration endpoints +
    fields added since the snapshot.
  - **platform-auth** — picks up the Apple/OAuth sign-in fields +
    `email_verified_at` and related additions.
  - **agora (Social)** — permission-scope strings in error descriptions
    rebranded (`agora.* → social.*`).
  - **rally (Waitlist)** — description copy refreshed (`mailbox-api → mail-api`).

## 0.0.8

### Patch Changes

- 91e0664: Fix stale product hosts + permission scopes in the published READMEs after
  the platform rebrand. The SDK's runtime base URLs (in `@productcraft/core`)
  were already retargeted; these are the doc strings that lagged behind:
  - **heimdall** — the documented JWT `iss` value and the "generated from"
    spec host now read `https://api.auth.productcraft.co` (was the retired
    `api.heimdall.productcraft.co`). A customer who pinned the old issuer in
    their own verifier would reject otherwise-valid tokens.
  - **agora** — spec host is `https://social.productcraft.co` (was `agora.`).
  - **rally** — spec host is `https://api.waitlist.productcraft.co` (was
    `api.rally.`).
  - **platform-auth** — the IAM policy examples use the rebranded permission
    actions (`heimdall.* → auth.*`, `envoi.* → mail.*`); resource-URN
    namespaces (`pcft:heimdall:` / `pcft:envoi:`) intentionally stay as-is,
    matching what the services still emit.

  Docs-only — no runtime or type changes. Package/surface names are unchanged
  (the public-API rename is deferred to v1.0).

## 0.0.7

### Patch Changes

- Updated dependencies [734798c]
  - @productcraft/core@0.0.5

## 0.0.6

### Patch Changes

- Updated dependencies [d18aa84]
  - @productcraft/core@0.0.4

## 0.0.5

### Patch Changes

- a757470: README truth pass against the live API.

  Verified end-to-end on prod (2026-05-25) during an SDK shakedown. Six READMEs had request/response shapes the API rejects when copy-pasted:
  - **platform-auth** — Quickstart claimed `data.policy.statements[…]` + `data.enabled_services[…]`; real wire is flat `data.policy: PolicyStatement[]` + `data.services: string[]`. `/v1/introspect/api-key` is **POST**, not GET. Workspace create body is `display_name`, not `name`. PAT mint requires `policy_ids: [<uuid>]` referencing pre-authored `workspace_policy` rows — not an inline `policy: [...]`. Added an auth-mode table explaining which surfaces accept PAK vs. require human session.
  - **heimdall** — Removed non-existent `heimdall.idp.list()`. Fixed `apps.create` to `{ display_name, slug, workspace_id }` (was `{ name, slug }`). Fixed `app.endUsers.update` to `{ display_name?, email? }` and added the separate `updateStatus` call. Roles are two-step: `create({ name })` then `setPermissions(roleName, { permissions })` — the SDK type doesn't carry `permissions` on create. Added required `permissions: []` to `apiKeys.create`. Consumer signup body is `{ email, password, username, display_name? }`, not `{ identifier, password }`. Password reset body is `{ token, new_password }`. Auth-config update uses flat camelCase fields (`passwordMinLength: 12`), not nested `{ passwordPolicy: { ... } }`.
  - **envoi** — Template lint body is `body_html` (wire) / `bodyHtml` (camelCase DTO), not `html`.
  - **rally** — Waitlist create body is `display_name`, not `name`. Variant create requires `{ kind: "ab" | "locale", slug, locale? }`, not `{ slug, weight }`. Analytics timeline query is `{ since: <ISO-8601> }`, not `{ bucket, lookback }`.
  - **agora** — Community create body is `display_name`, not `name`. Post create requires `actor_id` in the body alongside the `X-Acting-As` header.
  - **productcraft (umbrella)** — Envoi send example used `/v1/mailboxes/{mailboxId}/messages/send`, which 404s. Real path is `/v1/workspaces/{workspace_id}/templates/{name}/send`.

  No code changes — README-only. Patch bump per package so the new README ships in the tarball.

## 0.0.4

### Patch Changes

- 5c6f806: Rewrite the README + package.json description to match Rally's actual surface — waitlist management with public-form signups, variants for A/B/n landing pages, referrals, position + leaderboard, approval workflow with invite-to-app, signed outbound webhooks, and CSV export. Quick-start now correctly distinguishes the public unauthenticated submit endpoint from the workspace-admin path, includes the `recaptcha_token` field, and surfaces the variant/referral round-trip flow customers actually use.

## 0.0.3

### Patch Changes

- 52b6058: Refresh rally OpenAPI types from production.
- 52b6058: Add READMEs so npmjs.com renders documentation for each package instead of "This package does not have a README." No functional changes.
- Updated dependencies [52b6058]
  - @productcraft/core@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [47e7e8c]
  - @productcraft/core@0.0.2
