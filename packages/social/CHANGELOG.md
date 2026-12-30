# @productcraft/social

## 1.8.1

### Patch Changes

- Updated dependencies [11e83d1]
  - @productcraft/core@2.0.0

## 1.8.0

### Minor Changes

- b819131: Refresh social OpenAPI types from production.

## 1.7.0

### Minor Changes

- c981f9c: Refresh social OpenAPI types from production.

## 1.6.0

### Minor Changes

- b5edeb1: Re-export `PaymentRequiredError` (402). Trawl's `jobs.create` documents `402 TRAWL_CREDITS_EXHAUSTED`, so its JSDoc and api.md error table now list it.

  Noun model names from the spec: Trawl's stats are `Trawl.Stats`, `StatsTotals`, `StatsWindowTotals`, `StatsSeries` and `StatsSeriesPoint`; every product's webhook lists and replay are `WebhookEndpointList`, `WebhookEventList` and `WebhookEventReplay`. The former names (`TrawlWorkspaceStats`, `ListWebhookEndpoints`, `ReplayWebhookEvent`, …) stay as deprecated aliases. Examples name their results after the thing (`const webhookEndpoint`, `const stats`), not the response shape.

### Patch Changes

- Updated dependencies [b5edeb1]
  - @productcraft/core@1.3.0

## 1.5.0

### Minor Changes

- 303dac1: App-social review fixes, all from the spec or the generator:
  - **A post without content no longer compiles.** `Social.PostCreateParams` needs a `title`, a `body` or a `url`; `posts.create({})` is a type error instead of a 400. The generated example sends a title.
  - **One canonical path for a community's webhooks: `social.community(id).webhooks.*`.** `social.communities.webhooks.*(communityId, …)` reached the same endpoints through a second route; its methods and `Social.CommunityWebhook…Params` types are now `@deprecated` with a pointer, kept for all of 1.x.
  - **A malformed path id names the parameter.** `posts.retrieve("not-a-uuid")` throws `BadRequestError` with `code: "VALIDATION_ERROR"` and `errors: [{ param: "post_id", code: "isUuid", … }]` (it was `BAD_REQUEST` with no `errors`).
  - **The reference chains `.as(actorId)` only where it fills `actor_id`.** `actors.create`, `posts.delete` and the other calls that take no actor no longer show it.
  - `withResponse().rateLimit` is set on Social (the named `-short`/`-long` windows, parsed since `@productcraft/core` 1.2.0); the live smoke checks it.

## 1.4.0

### Minor Changes

- a689df7: From the app-waitlist review, in the generator:
  - **`signWebhook()` in `/testing`.** Every product with webhooks exports `signWebhook({ payload, secret })` from `@productcraft/<product>/testing`. It signs a test event the way ProductCraft signs deliveries, for a webhook handler test that has no client (the same as `webhooks.sign()`).
  - **Enum path arguments are typed.** A positional argument whose path parameter is an enum takes that union instead of `string`, so `auth.consumer(slug).auth.signinWithProvider("facebook", ...)` no longer compiles. A `string` variable needs narrowing to the union first.

## 1.3.0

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

## 1.2.0

### Minor Changes

- 5084e47: `webhooks.sign({ payload })` signs a test event the way ProductCraft signs deliveries, for testing a handler with `webhooks.unwrap`. Reference examples use the spec's parameter examples, and type hovers no longer show the internal `Open<…>` wrapper.

### Patch Changes

- Updated dependencies [5084e47]
  - @productcraft/core@1.1.0

## 1.1.2

### Patch Changes

- 99207cc: Types now resolve for CommonJS consumers on `moduleResolution: node16`/`nodenext`: each `exports` entry points `require` at the CommonJS declarations (`dist/*.d.cts`) instead of the ESM `.d.ts`, which TypeScript rejected with TS1479. `@productcraft/<product>/testing` now resolves under `moduleResolution: node10` too (a `typesVersions` fallback). `@productcraft/auth` no longer imports jose's ESM-only types in its public declarations; `AuthClaims`, `AuthGetKeyFn` and the JWKS key types are structurally identical and still work with `jose.jwtVerify`. No runtime change.
- Updated dependencies [99207cc]
  - @productcraft/core@1.0.1

## 1.1.1

### Patch Changes

- Updated dependencies [ac1db59]
- Updated dependencies [9facfd6]
- Updated dependencies [6aa992e]
  - @productcraft/core@1.0.0

## 1.1.0

### Minor Changes

- e064f46: **@productcraft/social 1.1: generated resource methods with a community scope.** Every operation is now a method generated from the Social OpenAPI spec over the shared `@productcraft/core` runtime. Additive: `social.client` is unchanged and typed by the same `paths`.
  - `social.community(communityId)` binds the community for every `/v1/communities/{community_id}/…` route: `actors` (with `feed`, `notifications`, `mutedTerms`, `hashtagFollows`, `followers`, …), `posts` (with `comments`, `reactions`, `tags`, `votes`, …), `follows`, `blocks`, `mutes`, `lists`, `collections`, `conversations` (with `messages`), `hashtags`, `search`, `flags`, `assets` and community `webhooks`.
  - `.as(actorId)` on that scope fills `actor_id` in every body or query that declares it, unless the call passes one: `social.community(id).as(actorId).posts.create({ body: "Hello" })`.
  - Workspace-level routes stay on the root: `social.communities.*` (with `moderation`, `analytics` and per-community webhooks), `social.webhooks.*`, `social.stats`. The client fills `workspace_id` (`workspaceId` option, `PRODUCTCRAFT_WORKSPACE_ID`, or one lookup for a workspace key).
  - Auto-pagination (`for await`), automatic `Idempotency-Key` on writes that declare it, retries with backoff honouring `Retry-After`, per-attempt timeouts, typed error classes carrying `requestId` and `docUrl`, `lastResponse` and `.withResponse()`, and `webhooks.unwrap()` for typed Social webhook events.
  - `@productcraft/social/testing` exports `createMockFetch()`; the package ships `api.md` and `manifest.json`.

  New constructor options: `apiKey`, `workspaceId`, `maxRetries`, `timeout`, `defaultHeaders`, `logLevel`, `logger`, `dangerouslyAllowBrowser`. A client constructed with a key in a browser now throws `ConfigurationError` unless you pass `dangerouslyAllowBrowser: true` (Social is server-side; this stops a workspace key shipping to browsers). Guide with the resource method for every raw call our docs use: https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/social-1.1.0.md

## 1.0.4

### Patch Changes

- c2a85b1: Refresh social OpenAPI types from production (monorepo social-api/045). `.client` types now carry the SDK names (`x-pc-sdk`), typed webhook events, `format: uuid` / `date-time` on ids and timestamps, named enums, and the acting actor as `actor_id` everywhere: the old role-named fields (`caller_actor_id`, `owner_actor_id`, `owner_id`, `approver_actor_id`, `reporter_actor_id`, `viewer_actor_id`) are still accepted and typed, marked deprecated. Member adds take `actor_id` + `member_actor_id`. Two type corrections: the `limit` query of the muted-terms list is an integer, and DELETE routes that only rejected a removed body field no longer declare a (necessarily empty) request body.

## 1.0.3

### Patch Changes

- 32e342a: Refresh social OpenAPI types from production.

## 1.0.2

### Patch Changes

- 4a00e63: Refresh social OpenAPI types from production.
- Updated dependencies [1a6edbb]
  - @productcraft/core@0.4.0

## 1.0.1

### Patch Changes

- 534e23d: Refresh social OpenAPI types from production.

## 1.0.0

### Major Changes

- 911beab: Path parameters are snake_case, like every other ProductCraft API: `"/v1/communities/{community_id}/posts/{post_id}"` with `params: { path: { community_id, post_id } }` replaces `{communityId}` / `{postId}`. Where a target actor sat next to the acting `actor_id`, the target now has its own name: `tags/{tagged_actor_id}`, `actors/{tagged_actor_id}/tagged`, `actors/{owner_actor_id}/highlights`, `members/{member_actor_id}`. Request URLs are unchanged, so this is a TypeScript-only break: rename the path keys and the `params.path` names (see "Migrating from 0.x to 1.0" in the README). Old path keys are not kept as deprecated aliases: openapi-fetch infers params from the exact path-key string, so an alias would need a second hand-maintained copy of all ~200 path types. Post `attributes` now come back with your keys exactly as stored (`imageUrl` stays `imageUrl`), and the moderation, post and connection routes are typed as authenticated.

## 0.8.0

### Minor Changes

- ed8300f: Credentials from the environment. Server-side, omit `auth` and every client reads your `pcft_` workspace key from `PRODUCTCRAFT_API_KEY`; an explicit `auth` still wins. `auth.consumer()` now takes an optional slug that defaults to `PRODUCTCRAFT_AUTH_APP`, and consumer routes never read a credential from the environment (pass `auth` explicitly for PAK-only consumer routes). Hosts are never read from the environment: override them in code with `baseUrl`. No fallback happens where there is no `process` global (browsers).

### Patch Changes

- Updated dependencies [ed8300f]
  - @productcraft/core@0.3.0

## 0.7.1

### Patch Changes

- f696df6: Refresh social OpenAPI types from production.
- 5adf146: Refresh social OpenAPI types from production.
- bee8f96: Package metadata: homepage now points at the product docs on productcraft.co, an issue tracker link is listed, and README links work on npmjs.com.
- Updated dependencies [bee8f96]
  - @productcraft/core@0.2.1

## 0.7.0

### Minor Changes

- bee9c6c: Social spec refresh — deprecated alias removal (task 029, breaking):
  the legacy actor parameter names (`requester_id`, `viewer_actor_id`,
  `src_actor_id`, `sender_id`, DELETE-body actor forms), `POST
/posts/views`, `PATCH /conversations/:id/name`, and the
  conversation-level `muted`/`muted_until`/`pinned` fields are gone from
  the surface. Requests using them fail with 400/404 — use `actor_id`,
  `/posts/impressions`, conversation-level `name`, and the
  `/members/:actorId` route.

## 0.6.0

### Minor Changes

- 380f329: Social spec refresh — video assets (task 028): POST
  `/communities/:id/assets` accepts `kind: "video"` with declared
  `content_type`/`byte_size` and returns presigned-PUT `upload`
  instructions; new POST `/assets/:assetId/complete` finalizes the
  upload and enqueues transcoding. Assets carry `kind`, `duration_s`,
  `failure_reason`, and an `uploading` status; renditions gain
  `video`/`poster` rungs with nullable `width`/`height`.

## 0.5.0

### Minor Changes

- 25494aa: Social spec refresh — image assets, phase 1 (task 019): new
  `social-assets` surface (upload / get / delete / list-by-actor at
  `/v1/communities/{communityId}/assets` + `.../actors/{actorId}/assets`)
  plus ordered `assets` attachments (asset_id + alt_text) on post,
  comment, and DM create/response shapes.
- a1b912e: Social spec refresh — named collections (task 020): new
  `social-collections` surface (CRUD + items + reorder at
  `/v1/communities/{communityId}/collections`) for bookmark folders and
  profile-public highlight reels, plus an optional `collection_ids` on
  the flat bookmark create.
- 01edb35: Social spec refresh — insights slice (task 021): new
  `social-insights` surface (`GET /posts/{postId}/insights` +
  `GET /actors/{actorId}/insights`) and an optional `viewer_actor_id` on
  the batch impression endpoint for unique-reach tracking.
- e20766a: Social spec refresh — DM inbox management (task 024): conversations
  carry `unread_count`; participant rows carry `pinned` + `muted_until`
  (settable on the conversation PATCH); new
  `GET /conversations/{conversationId}/messages/{messageId}`.
- 4688927: Social spec refresh — conversation route consolidation (task 025):
  `PATCH /conversations/:id/members/:actorId` is now the canonical home
  for member state — admins set `role`, the caller sets their own
  `muted` / `muted_until` / `pinned` (`UpdateMemberRoleDto` is renamed
  `UpdateMemberDto`, with `role` now optional). Conversation-level
  `PATCH /conversations/:id` gains `name` for group renames (admin-only,
  409 on non-group) and its participant fields plus the old rename route
  are marked deprecated — removal tracked for the next minor.
- 1d817c7: Add hidden-words moderation and negative-feedback primitives. Admin `/moderation/blocked-terms` (community lexicon), a muted-term `action` field, plus `/hides` (not-interested) and `/dismissed-suggestions` edges with their list endpoints.
- 4afe599: Add pinned comments and post archive state. Comments gain `pinned`/`pinned_at` and `POST`/`DELETE /posts/{postId}/comments/{commentId}/pin`. Posts gain the `archived` status and `GET /actors/{actorId}/archived`. Community settings gain `max_pinned_comments`.
- 1a255d6: Add poll completion and post tagging endpoints. Polls: read/retract a vote (`GET`/`DELETE /posts/{postId}/votes/{actorId}`), author voter breakdown (`GET /posts/{postId}/voters`), and enforced `closes_at`. Tagging: `tags` on post create/PATCH, `approve`/`remove` verb routes, `GET /actors/{actorId}/tagged`, plus the `PostTag`, `PollVote`, and `PollVoter` types and the `tag.created` webhook event.
- 86e54d2: Add per-post interaction settings to the Post schema: `settings` object with `comments` policy (everyone/followers/mentioned/off), `hide_reaction_counts`, `allow_repost`, and `allow_quote`. Settable on post create and PATCH via `PostSettingsInputDto`.
- eceee41: Add private accounts and follow requests. Actors gain `is_private`; `POST /follows` against a private actor returns `{ status: "pending" }` and creates a follow request. New routes: approve/decline (`/follow-requests/{dst}/{src}`) and list incoming (`/actors/{actorId}/follow-requests`). The relationships lookup gains `follow_pending`, plus `edge.follow.requested` / `edge.follow.request_approved` webhook events.

### Patch Changes

- 4688927: Refresh social OpenAPI types from production.
- 23adb6c: Social spec refresh — moderation enforcement completeness (task 017):
  `GET /v1/communities/{communityId}/flags` (reporter-scoped listing),
  `POST /v1/workspaces/{workspaceId}/communities/{communityId}/moderation/actions`
  (direct admin-lane action), and `actor` + `direct_message` added to the
  flag `target_kind` enum.
- e7711bb: Social spec refresh — GDPR export enumeration (task 018): two new
  admin-lane per-actor listings,
  `GET /v1/workspaces/{workspaceId}/communities/{communityId}/actors/{actorId}/comments`
  (all statuses) and `.../actors/{actorId}/reactions` (post + comment
  reactions unified), for assembling Art. 15/20 data-subject exports.
- 9c0ce88: Social spec refresh — search cursor pagination (task 022): both search
  verticals now return a real `{ next_cursor, has_more }` and accept a
  `cursor` query param; the hashtag autocomplete route joins the
  `social-search` tag.
- 590cfaa: Social spec refresh — trending hashtags + ranked tag feeds (task 023):
  `order=trending`/`window=` on the hashtag directory (adds
  `window_post_count`), `order=ranked` on the tag-posts feed, and an
  optional `kind` filter on the discover feed.

## 0.4.0

### Minor Changes

- be3a774: Regenerate from the Social API wire-consistency release (breaking-change batch B7): the acting actor is `actor_id` everywhere (query on reads, body on writes; old names deprecated), DELETEs take `?actor_id=` instead of a request body, every list surfaces the `{ data, pagination }` envelope, and the batch view endpoint is now `POST /posts/impressions` (gated on `social.view`; `/posts/views` kept as a deprecated alias). Update calls to the new parameter names before the next major.

## 0.3.0

### Minor Changes

- d761107: Sync with the Social API tranche-1 release: Idempotency-Key support on non-idempotent writes (replays return the original response), batched relationship lookup (`GET /actors/{id}/relationships?with=`), viewer post-state hydration (`POST /actors/{id}/post-state`), post reactor list (`GET /posts/{id}/reactions`), bulk actor/follow imports with partial-success envelopes, `?expand=` actor expansion on edge lists, and durable multi-subscriber webhooks (event-type discovery at `GET /v1/webhook-event-types`, per-delivery audit + retries).

## 0.2.0

### Minor Changes

- ee0f176: Spec-truth reconciliation (monorepo task 002): generated types now match the wire exactly.
  - `shadow_banned_at/until/reason` removed from customer-lane actor responses (they were moderator-only data leaking cross-scope; the server no longer emits them). The moderation shadow-ban endpoints keep them via the new `ModerationActorResponseDto`.
  - Post responses gain `view_count` and `scheduled_for`; status enum now includes `draft` and `scheduled`.
  - Comment responses gain `reaction_counts` and the `pending_approval` status; DM responses gain `reaction_counts`.
  - Flag create is typed as its real envelope `{ flag, created, auto_hidden }`; act-on-flag as `{ flag, moderation_action }`.
  - Notification `kind` enum covers all 12 live kinds (was 5); `target_kind` gains `direct_message`; emitted `suppressed` field typed.
  - Error statuses now declared truthfully across posts/edges/flags/moderation (422s, 409s); edge GET lists 404 unknown actors; punitive re-actions on closed flags 409 (`FLAG_ALREADY_CLOSED`).
  - Duplicate component schemas resolved (`ErrorResponse`, `CursorPagination`, `FlagResponseDto`, `EdgeResponseDto`, …) — some generated type names changed as a result.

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

## 0.0.11

### Patch Changes

- ffab086: Regenerate all surfaces from the post-rebrand-scrub API specs: every
  operation/property description now uses the new product names (Auth,
  Mail, Social, Waitlist); stale permission strings in descriptions
  corrected to the live catalog (auth._/mail._/social._/waitlist._).
  The Waitlist workspace-settings endpoint is now documented at its
  canonical path `/v1/workspaces/{workspace_id}/waitlist/settings`
  (the old `/rally/settings` path still works on the wire for existing
  clients). No request/response shape, auth, or scope changes.

## 0.0.10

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

## 0.0.9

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

## 0.0.8

### Patch Changes

- Updated dependencies [734798c]
  - @productcraft/core@0.0.5

## 0.0.7

### Patch Changes

- Updated dependencies [d18aa84]
  - @productcraft/core@0.0.4

## 0.0.6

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

## 0.0.5

### Patch Changes

- 3cbd97b: Full README audit against the live API: documents both caller contexts (PlatformUser admin on `/v1/workspaces/{workspaceId}/...` vs customer-backend on `/v1/communities/{communityId}/...` with the `X-Acting-As` header), expands the quick-start with a "post on behalf of an EndUser" example, and adds a Common-Operations section covering posts + feeds, stories, social graph, notifications, direct conversations, and moderation. Notes that Agora's wire is snake_case both at the DTO level and in TS types (no name translation layer for this surface).

## 0.0.4

### Patch Changes

- ce35855: Fix the package description + README framing — Agora is social infrastructure (communities, posts, feeds, stories, moderation), not "landing pages / marketing sites / content blocks" as the v0.0.3 README mistakenly claimed.

## 0.0.3

### Patch Changes

- 52b6058: Refresh agora OpenAPI types from production.
- 52b6058: Add READMEs so npmjs.com renders documentation for each package instead of "This package does not have a README." No functional changes.
- Updated dependencies [52b6058]
  - @productcraft/core@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [47e7e8c]
  - @productcraft/core@0.0.2
