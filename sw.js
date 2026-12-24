const C = 'ow-v4', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(F)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        const cp = r.clone();
        caches.open(C).then(c => c.put(e.request, cp));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});

self.addEventListener('push', e => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { body: e.data ? e.data.text() : '' };
  }

  const isCall = d.type === 'call' || !!d.sticky;
  const title = d.title || (isCall ? 'مكالمة واردة 📞' : 'Our World');
  const url = d.url || (isCall ? 'call.html?role=callee' : 'chat.html');

  e.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || (isCall ? 'حد بيرن عليك…' : 'رسالة جديدة'),
      icon: d.icon || 'icon-192.png',
      badge: 'icon-192.png',
      tag: d.tag || (isCall ? 'ow-call' : 'ow-msg'),
      renotify: true,
      requireInteraction: isCall,
      vibrate: isCall ? [400, 200, 400, 200, 400] : [200, 100, 200],
      data: { url, type: d.type || 'message' },
      actions: isCall
        ? [
            { action: 'answer', title: 'رد' },
            { action: 'dismiss', title: 'رفض' }
          ]
        : []
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;

  const rawUrl = (e.notification.data && e.notification.data.url) || 'chat.html';
  const url = new URL(rawUrl, self.registration.scope).href;

  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) {
        if ('focus' in c) {
          if (c.navigate) return c.navigate(url).then(() => c.focus());
          return c.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
