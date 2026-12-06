self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil((async () => {
    // avisa abas abertas para atualizarem badges na hora
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    list.forEach(c => c.postMessage({ type: 'push-received' }));

    const opts = {
      body:  data.body || '',
      icon:  data.icon || '/icons/apple-touch-icon.png',   // avatar de quem agiu; senão o logo do app
      badge: '/icons/badge-96.png',            // ícone pequeno monocromático da barra de status
      vibrate: [80, 40, 80],
      timestamp: Date.now(),
      tag:   data.tag || undefined,
      renotify: !!data.tag,
      data:  { url: data.url || '/' }
    };
    if (data.image) opts.image = data.image;  // foto do post (Android/Chrome)

    // sempre mostra a notificação (exigido por userVisibleOnly; iOS revoga a inscrição se não mostrar)
    await self.registration.showNotification(data.title || 'Pokégram', opts);
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (c.url.startsWith(self.location.origin) && 'focus' in c) {
        await c.focus();
        c.postMessage({ type: 'push-open', url });
        return;
      }
    }
    return clients.openWindow(url);
  })());
});
