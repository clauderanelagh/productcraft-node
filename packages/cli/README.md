# @productcraft/cli

The `productcraft` command line for **ProductCraft Mail**: send an email, check its delivery, verify a sending domain, replay a webhook event and push templates from files, from your terminal or CI. Every command goes through [`@productcraft/mail`](https://www.npmjs.com/package/@productcraft/mail), so retries, idempotency keys and error codes behave exactly as in the SDK.

Docs: [productcraft.co/docs/sdks/cli](https://productcraft.co/docs/sdks/cli)

## Install

```sh
npm install -g @productcraft/cli    # then: productcraft --help
npx @productcraft/cli --help        # or run it without installing
```

Node 20.3 or later.

## Credentials

The quickest way, no copy and paste:

```sh
productcraft login
# Open this link to approve, and check the code matches:
#   https://console.productcraft.co/agent-access?code=WDJB-MJHT
# ...
#   export PRODUCTCRAFT_API_KEY=pcft_live_...
```

It prints a link and a code. Open the link, sign in (or sign up), check the code, pick a workspace and approve; the key is printed in the terminal once, with an `export` line. `--preset mail-send` asks for less (the person approving can narrow it, never widen it); no key from `login` can create keys, manage members, roles, policies or billing, or delete the workspace. Coding agents can run the same flow over plain HTTP: [productcraft.co/docs/ai/api-key](https://productcraft.co/docs/ai/api-key).

Nothing is written to disk unless you pass `--save`, which stores the key in `$XDG_CONFIG_HOME/productcraft/credentials.json` (default `~/.config/productcraft/credentials.json`, mode 0600); commands use it when `PRODUCTCRAFT_API_KEY` is not set.

Or create a workspace API key in the console and put it in the environment:

```sh
export PRODUCTCRAFT_API_KEY=pcft_live_...
```

`--api-key <key>` works too, but a flag ends up in your shell history. The workspace is the key's own; pass `--workspace <uuid-or-slug>` or set `PRODUCTCRAFT_WORKSPACE_ID` to skip the one lookup request.

## Commands

| Command | What it does |
|---|---|
| `productcraft login` | Get a workspace API key by approving this terminal in the browser (`--preset`, `--save`). |
| `productcraft mail send` | Send HTML, text or a saved template (`--template welcome --data '{"first_name":"Ada"}'`), with cc/bcc, reply-to, tags, headers, attachments and `--scheduled-at`. |
| `productcraft mail domains list` | Every domain with its status, DNS health, send/receive and region. |
| `productcraft mail domains verify <id or name>` | Check the DNS records now and print each record's state. Exits 1 until the domain is active. |
| `productcraft mail emails get <id> [--wait]` | The email and each recipient's delivery status; `--wait` polls until nothing is queued, sent or deferred. |
| `productcraft mail webhooks events list` | Recent webhook events (30 days), filtered by `--type` or `--email`. |
| `productcraft mail webhooks events replay <event-id>` | Send a logged event to your endpoints again (`--endpoint` for one). Exits 1 if an endpoint fails. |
| `productcraft mail templates push [folder]` | Create or update templates, layouts and partials from files (below). |

Run `productcraft <command> --help` for every option.

```sh
productcraft mail send \
  --from "Acme <hello@mail.acme.com>" \
  --to success@simulator.amazonses.com \
  --subject "Welcome" --html "<p>Thanks for signing up.</p>"
# Sent email 0b1c2d3e-...
productcraft mail emails get 0b1c2d3e-... --wait
```

### Templates from files

`templates push` reads the same layout as Mail's GitHub sync, so one folder works for both:

```text
emails/
  templates/welcome.hbs           HTML body (Handlebars)
  templates/welcome.subject.txt   subject line (required for templates)
  templates/welcome.text.txt      plain-text body (optional)
  templates/welcome.vars.json     JSON Schema for the data (optional)
  layouts/base.hbs
  partials/footer.hbs
```

```sh
productcraft mail templates push ./emails --dry-run
productcraft mail templates push ./emails --note "Release 42"
```

Every file is checked before anything is sent; partials and layouts go first. A push that changes a template publishes it as the next version.

## Output and exit codes

Human-readable tables by default; `--json` prints the API response (errors go to stderr as `{ "error": { status, code, message, request_id } }`).

| Exit code | Meaning |
|---|---|
| 0 | Success |
| 1 | The API returned an error (its code and `request_id` are printed), or the command failed: a domain still pending, a replay an endpoint refused, a template that did not push, `--wait` timing out |
| 2 | Invalid usage: unknown command or option, missing flag, no API key |

## License

MIT
