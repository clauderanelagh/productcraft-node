---
"@productcraft/mail": major
---

Refresh mail OpenAPI types from production.

**Breaking:** `mail.integrations.github.connect()` and its types `ConnectGitHub` / `IntegrationGithubConnectParams` are removed (Mail connects GitHub through its GitHub App now): use `mail.integrations.github.installGitHubApp({ return_to })` and redirect to `install_url`. The schema type `RenderTemplateDto` is renamed `RenderTemplateVersionDto` (adds optional `template_version`); `mail.templates.render()` is unchanged. See the [2.0 migration guide](https://github.com/clauderanelagh/productcraft-node/blob/main/docs/migrations/mail-2.0.0.md).
