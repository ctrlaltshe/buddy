/* Service worker for web push. Register from the app. */
self.addEventListener("push", function (event) {
  if (!event.data) return;
  let payload = { title: "Buddy", body: "Reminder" };
  try {
    const data = event.data.json();
    if (data.title) payload.title = data.title;
    if (data.body) payload.body = data.body;
  } catch (_) {
    payload.body = event.data.text();
  }
  const options = {
    body: payload.body,
    tag: payload.tag || "buddy-reminder",
    renotify: true,
  };
  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
      const url = "/dashboard";
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
