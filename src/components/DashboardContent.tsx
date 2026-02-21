"use client";

import { useState, useCallback } from "react";
import { Greeting } from "@/components/Greeting";
import { InAppNotifications } from "@/components/InAppNotifications";
import { CreateReminderForm } from "@/components/CreateReminderForm";
import { ReminderList } from "@/components/ReminderList";
import { Summary } from "@/components/Summary";
import { useProcessDueReminders } from "@/hooks/useProcessDueReminders";

export function DashboardContent() {
  const [listKey, setListKey] = useState(0);

  const onReminderCreated = useCallback(() => {
    setListKey((k) => k + 1);
    // Run process-due so "now" / "in 1 min" reminders show in the green banner without waiting for the 60s interval or a refresh
    fetch("/api/reminders/process-due", { method: "POST", cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.processed > 0) setListKey((k) => k + 1);
      })
      .catch(() => {});
  }, []);

  useProcessDueReminders(true, () => setListKey((k) => k + 1));

  return (
    <div className="space-y-10 md:space-y-12">
      <Greeting />
      <InAppNotifications refreshTrigger={listKey} />
      <CreateReminderForm onSuccess={onReminderCreated} />
      <Summary refreshTrigger={listKey} />
      <ReminderList refreshTrigger={listKey} />
    </div>
  );
}
