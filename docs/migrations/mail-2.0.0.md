# Migrating to @productcraft/mail 2.0

2.0 removes three type names and one method. The Mail API itself already behaves this way, so 1.x code that used the removed method gets an error from the server today; 2.0 makes the types match. Everything else in 2.0 is additive.

<!-- snippet-preamble: import { Mail } from "@productcraft/mail"; const mail = new Mail(); -->

## Connecting GitHub: `integrations.github.connect()` is gone

Mail now connects GitHub through the ProductCraft Mail GitHub App, not the older OAuth App. `mail.integrations.github.connect()` and its types `Mail.ConnectGitHub` and `Mail.IntegrationGithubConnectParams` are removed. Use `installGitHubApp()` (params `Mail.IntegrationGithubInstallGitHubAppParams`, response `Mail.GitHubAppInstall`) and send the browser to `install_url`. A workspace connected through the OAuth App is migrated when it installs the App (`status=migrated` on the return URL), and its repo settings are kept.

```ts before
const { authorize_url } = await mail.integrations.github.connect({ return_to: "https://example.com/settings" });
```

```ts
const { install_url } = await mail.integrations.github.installGitHubApp({ return_to: "https://example.com/settings" });
```

`retrieveGitHubApp()` tells you whether the App is available before you show the button.

## Rendering templates: `RenderTemplateDto` is now `RenderTemplateVersionDto`

The schema type `components["schemas"]["RenderTemplateDto"]` was renamed to `RenderTemplateVersionDto`, which adds an optional `template_version` (a version number or `"draft"`). `mail.templates.render()` is unchanged; only code that names the schema type directly needs the new name. Prefer the method's params type `Mail.TemplateRenderParams`.

```ts before
import type { components } from "@productcraft/mail";
type Body = components["schemas"]["RenderTemplateDto"];
```

```ts
const rendered = await mail.templates.render("welcome", { data: { name: "Alice" }, template_version: "draft" });
```
