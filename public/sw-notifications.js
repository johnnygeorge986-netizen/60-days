// Lightweight notification handler imported into Workbox SW
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.goalId
    ? '/?tab=planning&goalId=' + encodeURIComponent(data.goalId)
    : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ('focus' in client) {
          client.postMessage({
            type: 'OPEN_GOAL',
            goalId: data.goalId || null,
            slotId: data.slotId || null,
            dateKey: data.dateKey || null,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener('push', function (event) {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: '60 DAYS', body: event.data.text() };
  }
  const title = payload.title || '60 DAYS – Rappel';
  const options = {
    body: payload.body || 'Restez discipliné. Chaque effort compte.',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || 'sixty-days-reminder',
    data: {
      goalId: payload.goalId || null,
      slotId: payload.slotId || null,
      dateKey: payload.dateKey || null,
    },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
