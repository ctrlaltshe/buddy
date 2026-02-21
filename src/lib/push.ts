/**
 * Send a web push notification. Requires VAPID keys in env.
 */
import webpush from "web-push";

const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivate = process.env.VAPID_PRIVATE_KEY;

export function isPushConfigured(): boolean {
  return Boolean(vapidPublic && vapidPrivate);
}

export interface PushSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  expirationTime?: number | null;
}

export async function sendWebPush(
  subscriptionJson: string,
  payload: { title: string; body: string; tag?: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!vapidPublic || !vapidPrivate) {
    return { ok: false, error: "VAPID keys not configured" };
  }
  try {
    webpush.setVapidDetails(
      "mailto:support@example.com",
      vapidPublic,
      vapidPrivate
    );
    const subscription = JSON.parse(subscriptionJson) as PushSubscription;
    if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
      return { ok: false, error: "Invalid subscription (missing endpoint or keys)" };
    }
    await webpush.sendNotification(
      subscription,
      JSON.stringify(payload),
      { TTL: 60 }
    );
    return { ok: true };
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : typeof (err as { statusCode?: number })?.statusCode === "number"
          ? `Push service returned ${(err as { statusCode: number }).statusCode}`
          : String(err);
    if (msg.includes("410") || msg.includes("Gone")) {
      return { ok: false, error: "Subscription expired. Please enable notifications again in Settings." };
    }
    if (msg.includes("404") || msg.includes("Not Found")) {
      return { ok: false, error: "Invalid subscription. Please enable notifications again." };
    }
    return { ok: false, error: msg || "Push send failed" };
  }
}
