"use client";

import { useState } from "react";

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) output[i] = rawData.charCodeAt(i);
  return output;
}

export function EnablePushNotifications() {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "denied" | "unsupported" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  async function handleEnable() {
    if (!VAPID_PUBLIC) {
      setStatus("error");
      setMessage("Web push is not configured for this app.");
      return;
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setStatus("unsupported");
      setMessage("This browser doesn't support web push.");
      return;
    }

    setStatus("loading");
    setMessage(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        setMessage("Notifications were denied.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await reg.update();
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC) as BufferSource,
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to save subscription");
      }

      setStatus("ok");
      setMessage("Web notifications are on. You'll get a browser notification when a reminder is due.");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (!VAPID_PUBLIC) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm text-amber-800">
          Web push is not configured. Add <code className="bg-amber-100 px-1 rounded">NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> and <code className="bg-amber-100 px-1 rounded">VAPID_PRIVATE_KEY</code> to enable.
        </p>
      </div>
    );
  }

  async function handleTest() {
    setTesting(true);
    setMessage(null);
    const testBody = "If you see this, push notifications are working.";
    try {
      // Show a local notification immediately so user always sees something
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification("Buddy", { body: testBody, tag: "buddy-test-local" });
        } catch (_) {
          // ignore
        }
      }
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || "Failed to send test.");
        return;
      }
      setMessage("Test sent. You should see a notification. If not, check your OS/browser notification settings for this site.");
    } catch {
      setMessage("Failed to send test.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={handleEnable}
          disabled={status === "loading"}
          className="px-4 py-2 rounded-xl bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 disabled:opacity-50"
        >
          {status === "loading" ? "Enabling…" : "Enable web notifications"}
        </button>
        {status === "ok" && (
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-100 disabled:opacity-50"
          >
            {testing ? "Sending…" : "Send test notification"}
          </button>
        )}
      </div>
      {message && (
        <p className={`text-sm ${status === "ok" && !testing ? "text-emerald-700" : status === "denied" || status === "unsupported" ? "text-amber-700" : "text-red-600"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
