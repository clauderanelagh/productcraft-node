---
"@productcraft/cli": minor
---

Add `productcraft login`: get a workspace API key without copying one from the console. It prints a link and a code; a person signs in, checks the code, picks a workspace and approves, and the key is printed in the terminal once with an `export PRODUCTCRAFT_API_KEY=…` line. `--preset` asks for less (the approver can narrow it, never widen it), and `--save` stores the key in `~/.config/productcraft/credentials.json` (mode 0600), which the other commands then use. Nothing is written to disk without `--save`.
