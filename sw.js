/* sw.js – Service Worker von Wave Checker (02.12.2026, Lenny). NUR für Push-Mitteilungen und das Öffnen beim Antippen.
   Bewusst ohne fetch-Handler und ohne Zwischenspeicher: Die App kommt immer frisch vom Server, nach einem Update sieht niemand
   eine alte Version. Mitteilungen schickt die Edge Function push-senden (supabase/functions/), Inhalt {title, body, tag, url}.
   Übersicht: docs/community.md, Abschnitt „Push-Mitteilungen“. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const url = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/?community=1';
  // Jede Mitteilung wird angezeigt (Browser verlangen das); gleiche tag ersetzt die vorige (z. B. „3 neue Nachrichten von …“)
  e.waitUntil(self.registration.showNotification(d.title || 'Wave Checker', {
    body: d.body || '', tag: d.tag || 'wc', renotify: !!d.tag, data: { url },
    icon: '/icons/icon-192.png', badge: '/icons/badge-96.png', lang: 'de'
  }));
});

// Antippen: offenes Fenster der App nach vorn holen und dort genau den Chat bzw. Beitrag öffnen, sonst ein neues Fenster
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/?community=1', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = all.find(x => new URL(x.url).origin === self.location.origin);
    if (c) {
      c.postMessage({ wc: 'open', url });
      try { await c.focus(); } catch (_) { /* manche Browser erlauben focus nur direkt nach dem Tipp */ }
      return;
    }
    await self.clients.openWindow(url);
  })());
});
