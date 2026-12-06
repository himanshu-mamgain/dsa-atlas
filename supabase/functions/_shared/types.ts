// The types the reminder code (reminder.ts, a copy of packages/review/src/reminder.ts) needs from
// @dsa-atlas/shared. deno.json maps that name here, so the copy stays identical to the original.

/** What a device sends the push function: only titles and due dates, never notes or code. */
export interface ReminderItem {
  id: string;
  title: string;
  nextDue: number;
}

export interface ReminderSettings {
  /** IANA timezone, e.g. "Asia/Kolkata". */
  timeZone: string;
  /** Local hour (0–23) to send the daily reminder. */
  hour: number;
}

export interface PushSubscriptionJSONStrict {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
}

export interface PushRegistration extends ReminderSettings {
  subscription: PushSubscriptionJSONStrict;
  items: ReminderItem[];
}
