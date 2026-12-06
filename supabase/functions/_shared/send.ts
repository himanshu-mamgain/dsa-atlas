import webpush from "npm:web-push@3.6.7";
import type { PushRegistration } from "@dsa-atlas/shared";
import type { Message, SendResult } from "./push.ts";

/**
 * The VAPID keys (the key pair that signs every push), from the project's Edge Function secrets
 * VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT: one pair for every app, as they all live
 * on one address. Without them, push is off.
 */
export function vapid() {
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  // Push services contact this address if the site's pushes misbehave.
  // Push services want a mailto: or https: address; a bare email gets mailto: in front.
  const raw = Deno.env.get("VAPID_SUBJECT")?.trim() || "noreply@himanshu-mamgain.github.io";
  const subject = /^(mailto:|https:)/.test(raw) ? raw : `mailto:${raw}`;
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

/** Sends one notification. "gone" means the browser dropped the subscription. */
export async function send(reg: PushRegistration, msg: Message): Promise<SendResult> {
  const keys = vapid();
  if (!keys) return "failed";
  try {
    await webpush.sendNotification(reg.subscription, JSON.stringify(msg), {
      TTL: 6 * 60 * 60,
      urgency: "normal",
      vapidDetails: { subject: keys.subject, publicKey: keys.publicKey, privateKey: keys.privateKey },
    });
    return "sent";
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("push failed", status, (err as Error).message);
    return "failed";
  }
}
