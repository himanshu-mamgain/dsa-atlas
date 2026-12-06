import { beforeEach, describe, expect, it, vi } from "vitest";
import { handlePush, runReminders, type Message, type Send, type Store, type StoredRegistration } from "./push.ts";

// An in-memory stand-in for the push_records table, and a fake sender.
const rows = new Map<string, StoredRegistration>();
const store: Store = {
  get: async (k) => (rows.has(k) ? structuredClone(rows.get(k)!) : null),
  setJSON: async (k, v) => void rows.set(k, structuredClone(v)),
  delete: async (k) => void rows.delete(k),
  async *all() {
    for (const [key, record] of [...rows]) yield { key, record };
  },
};

const sent: { endpoint: string; payload: Message }[] = [];
let failWith: number | null = null;
const send: Send = async (reg, msg) => {
  if (failWith === 404 || failWith === 410) return "gone";
  if (failWith) return "failed";
  sent.push({ endpoint: reg.subscription.endpoint, payload: msg });
  return "sent";
};

let publicKey: string | null = "pub";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const push = (r: Request) => handlePush(r, { store, send, publicKey, json });
const daily = () => runReminders({ store, send });

const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
const subscription = { endpoint, keys: { p256dh: "p", auth: "a" } };
const req = (method: string, body?: unknown, path = "/dsa-atlas-push") =>
  new Request(`https://example.supabase.co/functions/v1${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });

describe("push functions", () => {
  beforeEach(() => {
    rows.clear();
    sent.length = 0;
    failWith = null;
    publicKey = "pub";
    vi.useRealTimers();
  });

  it("returns 503 without VAPID keys", async () => {
    publicKey = null;
    expect((await push(req("GET"))).status).toBe(503);
  });

  it("serves the public key, saves, tests and deletes a subscription", async () => {
    expect(await (await push(req("GET"))).json()).toEqual({ publicKey: "pub" });

    const bad = await push(req("PUT", { subscription, timeZone: "Asia/Kolkata", hour: 99, items: [] }));
    expect(bad.status).toBe(400);

    const ok = await push(req("PUT", { subscription, timeZone: "Asia/Kolkata", hour: 9, items: [{ id: "two-sum", title: "Two Sum", nextDue: 0 }] }));
    expect(ok.status).toBe(200);
    expect(rows.size).toBe(1);
    expect([...rows.keys()][0]).not.toContain("fcm"); // keys are hashes, not endpoints

    const test = await push(req("POST", { endpoint }, "/dsa-atlas-push/test"));
    expect(test.status).toBe(200);
    expect(sent[0].payload.title).toMatch(/reminders are on/i);

    expect((await push(req("DELETE", { endpoint }))).status).toBe(200);
    expect(rows.size).toBe(0);
    expect((await push(req("POST", { endpoint }, "/dsa-atlas-push/test"))).status).toBe(404);
  });

  it("sends the daily reminder once, at the local hour, and drops dead subscriptions", async () => {
    // 2026-11-08 03:30 UTC = 09:00 in Kolkata.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 10, 8, 3, 30));
    const items = [
      { id: "two-sum", title: "Two Sum", nextDue: Date.UTC(2026, 10, 7) },
      { id: "lru", title: "LRU Cache", nextDue: Date.UTC(2026, 10, 20) },
    ];
    await push(req("PUT", { subscription, timeZone: "Asia/Kolkata", hour: 9, items }));

    await daily();
    expect(sent).toHaveLength(1);
    expect(sent[0].payload).toEqual({ title: "1 problem to revise today", body: "Two Sum", url: "/?problem=two-sum" });

    await daily(); // same hour, same day: nothing more
    expect(sent).toHaveLength(1);

    vi.setSystemTime(Date.UTC(2026, 10, 9, 3, 30)); // next day, browser has dropped the subscription
    failWith = 410;
    await daily();
    expect(rows.size).toBe(0);
  });
});
