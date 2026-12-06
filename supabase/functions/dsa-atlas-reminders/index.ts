import { runReminders, type StoredRegistration } from "../_shared/push.ts";
import { send, vapid } from "../_shared/send.ts";
import { fromTimer } from "../_shared/http.ts";
import { records } from "../_shared/store.ts";

// Every hour (a pg_cron timer, see the studia repo's migration): each device gets
// "N problems to revise today" at its chosen local hour. What it does: _shared/push.ts, runReminders.

Deno.serve(async (req) => {
  if (!fromTimer(req)) return new Response("Not allowed", { status: 401 });
  if (!vapid()) return new Response("Push is not set up", { status: 503 });
  const { count, sent, removed } = await runReminders({ store: records<StoredRegistration>("dsa-atlas"), send });
  const summary = `dsa-atlas-reminders: ${count} devices, ${sent} sent, ${removed} removed`;
  console.log(summary);
  return new Response(summary);
});
