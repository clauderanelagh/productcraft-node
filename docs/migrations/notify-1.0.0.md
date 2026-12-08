# Migrating to @productcraft/notify 1.0

1.0 makes fields required that the Notify API already required. A 0.x call that left them out compiled but was refused with 400 `VALIDATION_ERROR`; 1.0 catches it at compile time. Nothing was removed, and everything else in 1.0 is additive.

<!-- snippet-preamble: import { Notify } from "@productcraft/notify"; const notify = new Notify(); -->

## Required fields on create and replace

- `notify.categories.create()`: `name` is required (next to `key`).
- `notify.notificationTypes.create()`: `category_key`, `name` and `routing` are required (next to `key`).
- `notify.notificationTypes.replaceByKey()`: `category_key`, `name` and `routing` are required (next to `templates`).

`update()` (PATCH) is unchanged: every field there stays optional.

```ts before
await notify.categories.create({ key: "billing" });
await notify.notificationTypes.create({ key: "invoice.paid" });
```

```ts
await notify.categories.create({ key: "billing", name: "Billing" });
await notify.notificationTypes.create({
  key: "invoice.paid",
  category_key: "billing",
  name: "Invoice paid",
  routing: { always: ["inbox"], fallback: [] },
});
```

The types are `Notify.CategoryCreateParams`, `Notify.NotificationTypeCreateParams` and `Notify.NotificationTypeReplaceByKeyParams`.
