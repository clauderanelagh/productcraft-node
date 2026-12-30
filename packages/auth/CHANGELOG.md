# @productcraft/auth

## 1.11.1

### Patch Changes

- Updated dependencies [11e83d1]
  - @productcraft/core@2.0.0

## 1.11.0

### Minor Changes

- 575ba34: Staged uploads for end-user import: `auth.admin.app(id).endUsers.imports.uploads.create()` and `.retrieve()`, and the public `auth.endUsers.imports.uploads.send(token, { body, content_type })` (no API key: the upload URL is the credential). `imports.create()` and `imports.dryRun()` take `upload_id` in place of `body` (the body and its `content_type` are all or nothing), and `imports.mappings.suggest()` takes `upload_id` in place of `columns`.

## 1.10.0

### Minor Changes

- b819131: Refresh auth OpenAPI types from production.

## 1.9.0

### Minor Changes

- c981f9c: Refresh auth OpenAPI types from production.
- 02f5acc: Refresh auth OpenAPI types from production.

## 1.8.0

### Minor Changes

- c6b7537: End-user import sends the file. `auth.admin.app(id).endUsers.imports.create({ body, content_type, … })` now uploads the CSV or NDJSON as it is (a string, `Uint8Array`, `ArrayBuffer`, `Blob` or `ReadableStream`) with the `Content-Type` you name, including its charset (`"text/csv; charset=windows-1252"` for Excel-on-Windows files), plus `mapping_id`, `on_existing`, `unsupported_hash` and `header`. Before this, `imports.create()` sent no body, so every call failed with 400. It still resolves to `Auth.ImportJob` (HTTP 202).

  New: `imports.dryRun({ body, content_type, … })` validates the same request without writing anything and resolves to `Auth.ImportDryRun` (counts of valid, invalid and duplicate rows, what it would create, update or skip, and the first row errors). Also new from the API: `imports.list()` for recent import jobs and `imports.mappings.{list,create,retrieve,update,delete,suggest}` for saved column mappings.

### Patch Changes

- Updated dependencies [c6b7537]
  - @productcraft/core@1.5.1

## 1.7.0

### Minor Changes

- 8eba80d: Auth test mode: `test_mode` (`enabled`, `code`, `allow_in_production`, read-only `active`) on the auth config, and the `TEST_MODE_PRODUCTION_APP` error code. `+pc_test` addresses then sign in with the fixed code and are never emailed.

## 1.6.0

### Minor Changes

- 00f94b9: Sign in with Microsoft and any OpenID Connect provider. The provider config methods accept `microsoft` and `oidc-<key>` ids (the `provider` parameter is now a string; the `OAuthProvider` enum type alias is gone because generic ids cannot be enumerated), `admin.app(id).authConfig.providers.discoverOidc({ issuer })` checks an issuer's discovery document, and `ProviderBlockedReason` gains `discovery_failed`.

## 1.5.0

### Minor Changes

- eb00152: Passwordless email sign-in: `consumer(slug).email.config()`, `email.start({ email })` and `email.verify({ flow_id, code | token })` (magic link and 6-digit code, sign-up and sign-in in one flow), `passwordless_email` on the auth config, the `sign_in` notification template slot and `seed_defaults`, and an `mfa_required` outcome on `exchangeProviderCode`. Also picks up the agent-access and other Auth API additions since the last refresh.

## 1.4.0

### Minor Changes

- b5edeb1: Re-export `PaymentRequiredError` (402). Trawl's `jobs.create` documents `402 TRAWL_CREDITS_EXHAUSTED`, so its JSDoc and api.md error table now list it.

  Noun model names from the spec: Trawl's stats are `Trawl.Stats`, `StatsTotals`, `StatsWindowTotals`, `StatsSeries` and `StatsSeriesPoint`; every product's webhook lists and replay are `WebhookEndpointList`, `WebhookEventList` and `WebhookEventReplay`. The former names (`TrawlWorkspaceStats`, `ListWebhookEndpoints`, `ReplayWebhookEvent`, …) stay as deprecated aliases. Examples name their results after the thing (`const webhookEndpoint`, `const stats`), not the response shape.

### Patch Changes

- Updated dependencies [b5edeb1]
  - @productcraft/core@1.3.0

## 1.3.0

### Minor Changes

- a689df7: From the app-waitlist review, in the generator:
  - **`signWebhook()` in `/testing`.** Every product with webhooks exports `signWebhook({ payload, secret })` from `@productcraft/<product>/testing`. It signs a test event the way ProductCraft signs deliveries, for a webhook handler test that has no client (the same as `webhooks.sign()`).
  - **Enum path arguments are typed.** A positional argument whose path parameter is an enum takes that union instead of `string`, so `auth.consumer(slug).auth.signinWithProvider("facebook", ...)` no longer compiles. A `string` variable needs narrowing to the union first.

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

- 5084e47: - `auth.webhooks.sign({ payload })`: sign a test event for `webhooks.unwrap` (Stripe's `generateTestHeaderString`).
  - Every method's reference entry and JSDoc names the credential its route takes (`workspace_key`, `end_user_token`, `app_api_key`, `m2m_token`), from the Auth spec. The README says which `consumer(slug)` routes take which credential: `consumer(slug).users`, `.roles` and `.permissions` take an app API key or M2M token and refuse a workspace key; it also says when to use them rather than `admin.app(id).endUsers`.
  - The quick start turns sign-up on: a new app starts with `signup_enabled: false`.
  - `apps.list()` auto-pagination no longer loops (the API now honours `cursor`; the runtime also stops on a repeated cursor).
  - Reference examples use the spec's example values instead of `"app"` and `"string"`, and type hovers show `string | null` instead of `Open<string | null>`.

### Patch Changes

- Updated dependencies [5084e47]
  - @productcraft/core@1.1.0

## 1.0.1

### Patch Changes

- 99207cc: Types now resolve for CommonJS consumers on `moduleResolution: node16`/`nodenext`: each `exports` entry points `require` at the CommonJS declarations (`dist/*.d.cts`) instead of the ESM `.d.ts`, which TypeScript rejected with TS1479. `@productcraft/<product>/testing` now resolves under `moduleResolution: node10` too (a `typesVersions` fallback). `@productcraft/auth` no longer imports jose's ESM-only types in its public declarations; `AuthClaims`, `AuthGetKeyFn` and the JWKS key types are structurally identical and still work with `jose.jwtVerify`. No runtime change.
- Updated dependencies [99207cc]
  - @productcraft/core@1.0.1

## 1.0.0

### Major Changes

- ac1db59: **@productcraft/auth 1.0: every Auth operation, generated.** Auth moves onto the same generator and runtime as the other ProductCraft SDKs (kubb is retired). All of the Auth API is now reachable as methods, where 0.8 covered about a third:
  - `auth.admin.app(appId)` (alias `auth.app(appId)`): end users (contacts, invites, imports, exports, bulk actions, sessions), roles and permissions, API keys, M2M credentials, auth config and providers, custom domains, tenants and tenant keys, audit logs and the audit sink, webhook endpoints and events, notification settings, WebAuthn config, sign-in tests. `auth.apps.*` and `auth.stats.*` at the root.
  - `auth.consumer(slug)`, flattened: `signin`, `signup`, `refresh`, `logout`, `signinWithProvider`, `verifyEmail`, password reset and verification, MFA, `me.*` (profile, sessions, activity, contacts, avatar, MFA factors, step-up), tenants and tenant keys, admin users, `verify.token/authorize`, `oauth.token/introspect`, `wellKnown.jwks`.
  - `auth.verifyToken(jwt, { app })` at the top level, one JWKS cache per app. `consumer(slug).verifyToken`, `jwks`, the passkey ceremonies and the issuer/audience properties are unchanged.
  - Auto-pagination, automatic `Idempotency-Key` on writes that declare it, retries with backoff honouring `Retry-After`, per-attempt timeouts, typed error classes with `requestId` and `docUrl`, `lastResponse` and `.withResponse()`, typed webhooks (`auth.webhooks.unwrap`), `@productcraft/auth/testing` mocks; `signup()` and `me.retrieve()` are typed.
  - The CommonJS build bundles `jose`, so `require("@productcraft/auth")` works on Node 20.3+ (it threw `ERR_REQUIRE_ESM` below Node 20.19).

  Every 0.6 and 0.8 method name still works as a deprecated alias calling the same route, and `AuthHttpError` is an alias of `APIError` (`instanceof` still matches every API error). Breaking: query parameters use their snake_case wire names (`workspaceId` is `workspace_id`, `actorId` is `actor_id`), list methods return pages (`page.next_cursor`, `for await`), `AuthHttpError`'s `data`/`statusText` are `body`/`status`, and a workspace key in a browser needs `dangerouslyAllowBrowser: true`. Migration guide: https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/auth-1.0.0.md

  `@productcraft/auth-passport` 1.0 takes `@productcraft/auth` as a peer dependency (`^1.0.0-0 || ^1`) and its CommonJS build loads on Node 20.3+; its API is unchanged.

  `@productcraft/core`: new client option `credentialFromEnv` (default `true`); `false` never reads `PRODUCTCRAFT_API_KEY`, which Auth's consumer scope uses.

### Patch Changes

- Updated dependencies [ac1db59]
- Updated dependencies [9facfd6]
- Updated dependencies [6aa992e]
  - @productcraft/core@1.0.0

## 0.9.0

### Minor Changes

- e8098b3: Refresh the Auth OpenAPI types from production (users-api/096, the SDK-grade Auth spec): `limit` query params are typed as integers, sign-in responses carry `result` (`session` | `mfa_required` | `mfa_enrollment_required`), MFA enrolment payloads carry `type`, and webhook event payloads are typed. The consumer scope no longer passes a stub `authorization` header to the generated clients (the spec now declares the credential as a security scheme); behaviour is unchanged, the configured credential is still sent.

## 0.8.4

### Patch Changes

- 32e342a: Refresh auth OpenAPI types from production.

## 0.8.3

### Patch Changes

- 4a00e63: Refresh auth OpenAPI types from production.
- Updated dependencies [1a6edbb]
  - @productcraft/core@0.4.0

## 0.8.2

### Patch Changes

- 534e23d: Refresh auth OpenAPI types from production.

## 0.8.1

### Patch Changes

- fc081fa: Refresh auth OpenAPI types from production.

## 0.8.0

### Minor Changes

- ed8300f: Credentials from the environment. Server-side, omit `auth` and every client reads your `pcft_` workspace key from `PRODUCTCRAFT_API_KEY`; an explicit `auth` still wins. `auth.consumer()` now takes an optional slug that defaults to `PRODUCTCRAFT_AUTH_APP`, and consumer routes never read a credential from the environment (pass `auth` explicitly for PAK-only consumer routes). Hosts are never read from the environment: override them in code with `baseUrl`. No fallback happens where there is no `process` global (browsers).
- ed8300f: **Security fix: offline verification now refuses refresh tokens.** `scope.verifyToken()` / `verifyAuthToken()` used to accept a validly signed refresh JWT as if it were an access token, so a backend verifying offline could be authenticated with a leaked refresh token. Tokens with `token_use: "refresh"` or `type: "refresh"` now throw the new `JwtRefreshTokenError` (code `ERR_JWT_REFRESH_TOKEN`, a `JwtVerifyError`), and `createAuthJwtStrategy` fails authentication for them before your verify callback runs. A new `isRefreshToken(claims)` helper is exported for hand-rolled `jose` verification. This matches the server-side checks in the Auth and Platform APIs. Upgrade if you verify Auth tokens offline.

### Patch Changes

- d26dd1e: Refresh auth OpenAPI types from production.
- Updated dependencies [ed8300f]
  - @productcraft/core@0.3.0

## 0.7.1

### Patch Changes

- f696df6: Refresh auth OpenAPI types from production.
- 5adf146: Refresh auth OpenAPI types from production.
- bee8f96: Package metadata: homepage now points at the product docs on productcraft.co, an issue tracker link is listed, and README links work on npmjs.com.
- Updated dependencies [bee8f96]
  - @productcraft/core@0.2.1

## 0.7.0

### Minor Changes

- 86afd44: Passkey (WebAuthn) helpers on the consumer scope. `auth.consumer(slug).passkeys` gains
  `enroll()`, `signIn()` (passwordless), `completeMfaChallenge({ mfa_token })` and `stepUp()`,
  each wrapping the options call, `navigator.credentials`, and the verify call with base64url
  handled in both directions. The guide's encoding layer is exported for customers who want the
  pieces (`toB64u`, `fromB64u`, `decodeOptions`, `encodeCredential`, `createPasskeyCredential`,
  `getPasskeyCredential`), alongside `isPasskeySupported()` and a typed `PasskeyError`
  (`unsupported` / `cancelled` / `timeout` / `invalid_state` / `security` / `no_credential` /
  `unknown`). Nothing touches a browser global at import time, so the package still loads in Node.
  Also refreshes the vendored Auth spec, which adds the generated clients for every
  `/auth/passkey/*`, `/auth/mfa/webauthn/*`, `/me/mfa/*` and `/v1/apps/:id/webauthn-config` route.

## 0.6.0

### Minor Changes

- 85a1454: Add `consumer(slug).auth.sendPasswordResetEmail()` — mints a password-reset code **and** dispatches it via Mail in one call, the counterpart to the existing `sendVerificationEmail()`.

  The `send-password-reset-email` route has existed on the API for a while but was never exposed on the SDK, so the only reachable reset method was `requestReset()` — which mints a code and returns it without sending anything. Apps wiring a plain "forgot password" flow to `requestReset()` got a `2xx`, discarded the returned code, and silently sent no mail. `requestReset()`'s docs now state that it does not email, and both methods cross-reference each other.

  `requestReset()` also now carries its real return type (`ConsumerCodeIssueResponseDto`) instead of an inferred one.

### Patch Changes

- d37513a: README: document the mint-vs-dispatch distinction for one-time codes.

  The consumer quick start taught `requestReset()` as the forgot-password recipe. That method mints a code and returns it without sending anything, so following the README verbatim produced a flow that returned `2xx` and silently emailed nobody. The quick start now uses `sendPasswordResetEmail()`, and a new table contrasts all four `request*` / `send*` methods, notes the separate PAK permissions, and covers the typed `412` Mail-precondition errors. Also fixes `resetPassword` in the example, which named a `token` field that doesn't exist (it's `code`).

## 0.5.2

### Patch Changes

- ee0f176: Routine spec refresh: trawl declares the 429 rate-limit response on job submission; minor auth description updates.

## 0.5.1

### Patch Changes

- Updated dependencies [2904862]
  - @productcraft/core@0.2.0

## 0.5.0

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

## 0.4.1

### Patch Changes

- ffab086: Regenerate all surfaces from the post-rebrand-scrub API specs: every
  operation/property description now uses the new product names (Auth,
  Mail, Social, Waitlist); stale permission strings in descriptions
  corrected to the live catalog (auth._/mail._/social._/waitlist._).
  The Waitlist workspace-settings endpoint is now documented at its
  canonical path `/v1/workspaces/{workspace_id}/waitlist/settings`
  (the old `/rally/settings` path still works on the wire for existing
  clients). No request/response shape, auth, or scope changes.

## 0.4.0

### Minor Changes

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

## 0.3.3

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

## 0.3.2

### Patch Changes

- Updated dependencies [734798c]
  - @productcraft/core@0.0.5

## 0.3.1

### Patch Changes

- Updated dependencies [d18aa84]
  - @productcraft/core@0.0.4

## 0.3.0

### Minor Changes

- 7d797b4: Add typed wrappers for the email-verification flow on `ConsumerScope.auth`.

  Three new methods, each thin proxies into the kubb-generated clients:
  - **`auth.requestVerification(data)`** — mints a 6-digit contact-verification code for delivery via your own channel. Returns `{ code, expires_at }` on match, `{}` on no-match / already-verified (uniform shape — no account enumeration). PAK-required, `heimdall.user.verify.create`.
  - **`auth.sendVerificationEmail(data)`** — mints a fresh code AND dispatches it via the workspace's verified Envoi sender. Returns `{ expires_at }` on success; plaintext code is never returned. Surfaces typed 412 / 503 precondition errors instead of the silent fail-closed of a fire-and-forget mailer. PAK-required, `heimdall.user.verify.send-email`.
  - **`auth.verify(data)`** — public consume. Submits the 6-digit code, flips the bound contact's `verified_at`, returns `{ account_id, email_verified_at }`. 410 on invalid / expired / consumed code.

  Until now downstream consumers had to either pin to the raw HTTP endpoints or fall back to the internal `callDirect` escape hatch (Conquer ships exactly that workaround on `apps/conquer-api/src/auth/auth.controller.ts` and will swap once this version lands).

  Also fixes the contradictory `oauth_link_policy` docstring on `signinWithProvider`: the canonical default in the Heimdall source is `confirm`, not `auto`. The previous draft documented `auto` as default; now matches the `UpdateAuthConfigDto` description.

  Test coverage: 6 new specs on `scope.test.ts` — happy-path URL/body/Authorization for each method, plus 401 propagation on PAK-missing mints and 410 propagation on the verify consume.

### Patch Changes

- 2b1e14e: README: correct JWKS + passport guidance against the live token shape.

  Verified live (2026-05-25) by signing up a Conquer EndUser against `api.heimdall.productcraft.co/conquer` and decoding the access token. Three stale claims fixed:
  - **Issuer** is the per-app URL (`https://api.heimdall.productcraft.co/<appSlug>`), not the literal `"heimdall"`. The previous README's `// the literal string "heimdall"` comment dated from before the 2026-05-24 per-app-issuer migration. `scope.expectedIssuer` already returns the URL form; documented alongside `scope.acceptedIssuers` (URL + legacy) for callers wiring `jose.jwtVerify` during the transition window.
  - **Audience IS minted on every token** (`aud: "<appSlug>"`), exposed as `scope.expectedAudience`. Previous README said "tokens are not minted with an `aud` claim" — out of date. Both the one-line `verifyToken` path and `jose.jwtVerify` now show the audience check.
  - **Algorithm is RS256**, not ES256. The keystore that signs Consumer tokens is `Rs256KeyService`. Passport example corrected.

  Also added a "Token claim shape" table near the top of the JWT-verification section so callers can see `sub` / `aid` / `sid` / `role` / `type` / `amr` / `iat` / `exp` at a glance without decoding a sample token.

## 0.2.1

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

## 0.2.0

### Minor Changes

- 543300b: Per-app issuer + audience on Consumer-API token verification, and a shorter passport-jwt helper.

  The v0.1.0 SDK derived `expectedIssuer` as `baseUrl + appSlug` (`https://api.heimdall.productcraft.co/my-app`). The Heimdall Consumer API at the time minted every token with `iss: "heimdall"` (literal string), so `scope.verifyToken(...)` always threw `JwtIssuerMismatchError`.

  The right fix landed on the server side: tokens now mint with `iss: <heimdallApiPublicUrl>/<appSlug>` (e.g. `https://api.heimdall.productcraft.co/my-app`) and `aud: <appSlug>`. The per-app issuer gives customers something meaningful to pin in their verifier — a token minted for another app on the platform now fails the `iss` check at the application layer too, not just by JWKS-fetch-targeting.

  `@productcraft/heimdall` changes:
  - `scope.expectedIssuer` is back to the URL form: `${baseUrl}/${appSlug}`.
  - `scope.expectedAudience` is new and equals the app slug.
  - `scope.acceptedIssuers` is new — the array of issuer strings `verifyToken` accepts (per-app URL + the legacy `"heimdall"` literal) during the transition window.
  - `scope.verifyToken(token)` now enforces `aud` by default; pass `{ audience: undefined }` to skip.
  - `HEIMDALL_CONSUMER_ISSUER` is renamed to `HEIMDALL_LEGACY_ISSUER` — same value, clearer name.
  - The `expectedAudience` config option on `HeimdallConfig` (introduced as a stub in earlier drafts) is removed; pin audience by-call via `verifyToken(token, { audience: "..." })` if you mint custom tokens with the heimdall key.

  `@productcraft/heimdall-passport` changes:
  - New `createHeimdallJwtStrategy(scope, verify, opts?)` helper builds a fully-configured `passport-jwt` strategy in one call — wires `secretOrKeyProvider`, `issuer` (both per-app URL + legacy literal), `audience` (app slug), `jwtFromRequest` (default: bearer header), and `algorithms` (default: `["RS256"]`). The previous example required ~10 lines of boilerplate per app; now it's 3.
  - `createPassportSecretOrKeyProvider(scope)` stays available for callers who want to compose with `passport-jwt`'s `new Strategy(...)` directly.

  **Breaking** (pre-1.0):
  - `HEIMDALL_CONSUMER_ISSUER` is gone — replace with `HEIMDALL_LEGACY_ISSUER` if you reference it, or just use `scope.expectedIssuer` / `scope.acceptedIssuers` from a `ConsumerScope` instance.
  - `scope.expectedIssuer` is no longer the literal `"heimdall"` string. Code that pins to the literal must switch to `scope.expectedIssuer` (the per-app URL) or `scope.acceptedIssuers` (both forms during the migration window).
  - `verifyToken` now enforces `aud === scope.expectedAudience` by default — pass `{ audience: undefined }` if you don't want this.

## 0.1.0

### Minor Changes

- 52b6058: Add `consumer(slug).auth.signinWithProvider({ provider, id_token, nonce, user? })` — federated sign-in (currently Apple) that exchanges a provider-issued identity token for a Heimdall `{ access_token, refresh_token }` pair. Same response shape as `auth.signin`; account linking on verified-email match is governed by the app's `oauth_link_policy`.

  Realign with the latest production OpenAPI spec:
  - **Renamed:** `ConsumerRequestResetDto` → `ConsumerRequestPasswordResetDto` (the underlying endpoint moved from `/auth/request-reset` to `/auth/request-password-reset`). The `consumer.auth.requestReset(...)` method name is unchanged.
  - **Removed:** the workspace-level `heimdall.idp.*` admin namespace (`idp.list`, `idp.start`, `idp.redirect`, `idp.exchange`, `idp.verifyIdToken`). Federated IdP configuration moved to per-app `auth_config_provider` rows; configure providers through `app(appId).authConfig.*` and consume them client-side via `consumer(slug).auth.signinWithProvider`.
  - **Re-typed:** `heimdall.stats.get()` now accepts an optional `{ workspaceId }` to scope counts to a single workspace (omitting it totals across every workspace the caller belongs to).

  Add a README to the published tarball — the v0.0.2 publish predated the README commit so npmjs.com showed "no README" for the package.

- 9cfa43f: Heimdall SDK v0.1 — ergonomic per-tag namespaces, scope factories, JWT verify.

  The `Heimdall` class now exposes three caller contexts instead of a single
  `client.GET/POST` surface:
  - **Workspace admin** — `heimdall.apps`, `heimdall.idp`, `heimdall.stats`
  - **App-scoped admin** — `heimdall.app(appId).{endUsers,roles,permissions,apiKeys,credentials,auditLogs,authConfig,invites,members}`
  - **Consumer (BFF)** — `heimdall.consumer(appSlug).{auth,me,verify,oauth}`

  Most of the SDK is generated from the OpenAPI spec via `kubb` — only the
  thin resource classes that compose the generated functions into namespaces
  are hand-written.

  JWT verification is built-in: `scope.verifyToken(token)` runs against a
  self-managed JWKS cache (jose's `createRemoteJWKSet` under the hood —
  TTL, singleflight, kid-miss rotation handling). The cache + key resolver
  also compose with `jose.jwtVerify`, NestJS guards, and Hono middleware
  through `scope.jwks.getKey` and `scope.expectedIssuer`.

  New companion package: `@productcraft/heimdall-passport` provides a
  `createPassportSecretOrKeyProvider(scope)` helper for existing Passport
  setups.

### Patch Changes

- Updated dependencies [52b6058]
  - @productcraft/core@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [47e7e8c]
  - @productcraft/core@0.0.2
