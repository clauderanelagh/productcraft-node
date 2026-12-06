---
"@productcraft/core": patch
---

A `ReadableStream` request body is sent with `duplex: "half"` (Node's fetch refuses a stream body without it) and is never retried, since a stream can be read only once.
