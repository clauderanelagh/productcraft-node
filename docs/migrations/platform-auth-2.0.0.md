# Migrating to @productcraft/platform-auth 2.0

Trawl (AI web extraction) was discontinued on 2026-12-30. The Platform API no longer accepts or returns it, so 2.0 removes it from the generated types. Nothing else changed.

- `trawl` is gone from every product union: `ApiKeyProduct`, `McpProduct`, OAuth grant `products` / `requested_products`, workspace `enabled_products`, service and stats `product` fields.
- The `trawl-jobs` key preset is gone from `ApiKeyPresetKey` and the `preset` field when creating API keys and MCP connections.

<!-- snippet-preamble: import { PlatformAuth } from "@productcraft/platform-auth"; const platform = new PlatformAuth({ apiKey: process.env.PRODUCTCRAFT_API_KEY }); -->

```ts before
await platform.workspaces.apiKeys.create("acme", { name: "extractor", preset: "trawl-jobs" });
```

```ts
// Pick another preset (or pass policy_ids); `trawl-jobs` no longer exists.
await platform.workspaces.apiKeys.create("acme", { name: "mailer", preset: "mail-send" });
```

If your code switches over a product union, delete the `"trawl"` case. Keys and grants that used to include Trawl keep working for their other products.
