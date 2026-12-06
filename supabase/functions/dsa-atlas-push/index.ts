import { handlePush, type StoredRegistration } from "../_shared/push.ts";
import { send, vapid } from "../_shared/send.ts";
import { json, preflight } from "../_shared/http.ts";
import { records } from "../_shared/store.ts";

// DSA Atlas's push function (was /api/push on Netlify); called by apps/web/src/push/push.ts at
// VITE_PUSH_URL, and VITE_PUSH_URL/test. What it does: _shared/push.ts, handlePush.

Deno.serve((req) =>
  preflight(req) ??
  handlePush(req, {
    store: records<StoredRegistration>("dsa-atlas"),
    send,
    publicKey: vapid()?.publicKey ?? null,
    json: (body, status) => json(req, body, status),
  }),
);
