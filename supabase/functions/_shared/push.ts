/**
 * DSA Atlas's push functions, kept free of Supabase and web-push so they can be tested with an
 * in-memory store and a fake sender (push.test.ts). The Edge Functions (dsa-atlas-push,
 * dsa-atlas-reminders) only plug in the real store and sender.
 *
 * Only titles and due dates arrive here, never notes or code.
 */
import { dueItems, localDate, reminderMessage, shouldSend, validateRegistration } from "./reminder.ts";
import type { PushRegistration } from "@dsa-atlas/shared";

export interface StoredRegistration extends PushRegistration {
  /** Local date ("YYYY-MM-DD") the last daily reminder went out. */
  lastSentDate: string | null;
  updatedAt: number;
}

export interface Store {
  get(key: string): Promise<StoredRegistration | null>;
  setJSON(key: string, record: StoredRegistration): Promise<void>;
  delete(key: string): Promise<void>;
  all(): AsyncIterable<{ key: string; record: StoredRegistration }>;
}

export interface Message {
  title: string;
  body: string;
  url: string;
}

/** "gone" means the browser dropped the subscription: delete it. */
export type SendResult = "sent" | "gone" | "failed";
export type Send = (reg: PushRegistration, msg: Message) => Promise<SendResult>;

/** Storage key for a subscription: a hash, so endpoints don't appear in the table. */
export async function keyFor(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const MAX_BODY = 100_000;

/**
 * The dsa-atlas-push function:
 *   GET           → { publicKey } for PushManager.subscribe
 *   PUT           → save or update this device's subscription, reminder time and due dates
 *   DELETE        → { endpoint } remove this device
 *   POST …/test   → { endpoint } send a test notification to this device now
 */
export async function handlePush(
  req: Request,
  deps: { store: Store; send: Send; publicKey: string | null; json: (body: unknown, status?: number) => Response },
): Promise<Response> {
  const { store, send, json } = deps;
  if (!deps.publicKey) return json({ error: "Push isn't configured on the server (missing VAPID keys)." }, 503);

  const isTest = new URL(req.url).pathname.endsWith("/test");
  if (req.method === "GET" && !isTest) return json({ publicKey: deps.publicKey });

  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: "Body too large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  if (req.method === "PUT" && !isTest) {
    const error = validateRegistration(body);
    if (error) return json({ error }, 400);
    const reg = body as PushRegistration;
    const key = await keyFor(reg.subscription.endpoint);
    const existing = await store.get(key);
    await store.setJSON(key, {
      subscription: reg.subscription,
      timeZone: reg.timeZone,
      hour: reg.hour,
      items: reg.items,
      lastSentDate: existing?.lastSentDate ?? null,
      updatedAt: Date.now(),
    });
    return json({ ok: true, items: reg.items.length });
  }

  const endpoint = (body as { endpoint?: unknown })?.endpoint;
  if (typeof endpoint !== "string") return json({ error: "endpoint required" }, 400);
  const key = await keyFor(endpoint);

  if (req.method === "DELETE" && !isTest) {
    await store.delete(key);
    return json({ ok: true });
  }

  if (req.method === "POST" && isTest) {
    const reg = await store.get(key);
    if (!reg) return json({ error: "This device isn't subscribed" }, 404);
    const result = await send(reg, {
      title: "DSA Atlas reminders are on",
      body: `You'll get a daily nudge at ${String(reg.hour).padStart(2, "0")}:00 when problems are due.`,
      url: "/",
    });
    if (result === "gone") await store.delete(key);
    return json({ result }, result === "sent" ? 200 : 502);
  }

  return json({ error: "Method not allowed" }, 405);
}

/**
 * The dsa-atlas-reminders function, every hour: for each device whose chosen local hour is now, and
 * which hasn't been reminded today, sends "N problems to revise today" if any are due.
 */
export async function runReminders(deps: { store: Store; send: Send }, now = Date.now()) {
  let count = 0;
  let sent = 0;
  let removed = 0;
  for await (const { key, record: reg } of deps.store.all()) {
    count++;
    if (!shouldSend(reg, reg.lastSentDate, now)) continue;
    const msg = reminderMessage(dueItems(reg.items, now, reg.timeZone));
    if (msg) {
      const result = await deps.send(reg, msg);
      if (result === "gone") {
        await deps.store.delete(key);
        removed++;
        continue;
      }
      if (result === "failed") continue; // the next chance is tomorrow at the same hour
      sent++;
    }
    // Mark the day done even when nothing was due, so it isn't re-checked every hour.
    await deps.store.setJSON(key, { ...reg, lastSentDate: localDate(now, reg.timeZone) });
  }
  return { count, sent, removed };
}
