"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EnablePushNotifications } from "@/components/EnablePushNotifications";

const TONE_OPTIONS = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "brief", label: "Brief" },
  { value: "playful", label: "Playful" },
];

const TIMEZONES = [
  "America/Los_Angeles",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "Europe/London",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
];

type Initial = {
  timezone: string;
  quiet_hours_start: string;
  quiet_hours_end: string;
  tone_preference: string;
};

export function SettingsForm({ initial }: { initial: Initial }) {
  const [timezone, setTimezone] = useState(initial.timezone);
  const [quietStart, setQuietStart] = useState(initial.quiet_hours_start);
  const [quietEnd, setQuietEnd] = useState(initial.quiet_hours_end);
  const [tone, setTone] = useState(initial.tone_preference);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/users/me/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timezone,
          quiet_hours_start: quietStart,
          quiet_hours_end: quietEnd,
          tone_preference: tone,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to save");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch("/api/users/me/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `buddy-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Permanently delete all your data and sign out? This cannot be undone.")) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/users/me/delete", { method: "POST" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Delete failed");
      }
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="bg-white/95 rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Preferences</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-white"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quiet hours start</label>
            <input
              type="time"
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quiet hours end</label>
            <input
              type="time"
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-white"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tone</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-white"
          >
            {TONE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 rounded-xl bg-[var(--buddy-forest)] text-white font-medium hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save preferences"}
        </button>
      </form>

      <div className="bg-white/95 rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Notifications</h2>
        <p className="text-sm text-gray-600">Get browser notifications when a reminder is due (works even when the tab is in the background).</p>
        <EnablePushNotifications />
      </div>

      <div className="bg-white/95 rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Data</h2>
        <p className="text-sm text-gray-600">Export all your reminders and data as JSON.</p>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="px-6 py-2 rounded-xl border border-[var(--buddy-forest)] text-[var(--buddy-forest)] font-medium hover:bg-[var(--buddy-forest)]/10 disabled:opacity-50"
        >
          {exporting ? "Exporting…" : "Export my data"}
        </button>
      </div>

      <div className="bg-white/95 rounded-2xl border border-red-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-red-800">Danger zone</h2>
        <p className="text-sm text-gray-600">Permanently delete your account and all data. You will be signed out.</p>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="px-6 py-2 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
        >
          {deleting ? "Deleting…" : "Delete my account"}
        </button>
      </div>

      <p>
        <Link href="/dashboard" className="text-[var(--buddy-forest)] font-medium hover:underline">← Back to dashboard</Link>
      </p>
    </div>
  );
}
