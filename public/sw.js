// Офлайн-режим: сторінка — спершу з мережі, решта (збірка, шрифти, модель OCR з CDN) — з кешу.
const CACHE = 'lad-v1';
const CDN = ['cdn.jsdelivr.net', 'tessdata.projectnaptha.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const own = url.origin === self.location.origin;
  if (!own && !CDN.includes(url.hostname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(res => put(request, res)).catch(() => caches.match(request, { ignoreVary: true }).then(r => r || caches.match('./', { ignoreVary: true }))));
    return;
  }
  event.respondWith(caches.match(request, { ignoreVary: true }).then(hit => hit || fetch(request).then(res => put(request, res))));
});

// Сторінка після першого запуску передає список уже завантажених файлів — кешуємо їх, щоб офлайн працював одразу.
self.addEventListener('message', event => {
  const urls = (event.data?.urls ?? []).filter(u => { const h = new URL(u).hostname; return h === self.location.hostname || CDN.includes(h); });
  event.waitUntil(caches.open(CACHE).then(c => Promise.all(urls.map(u => c.match(u, { ignoreVary: true }).then(hit => hit || c.add(u)).catch(() => {})))));
});

function put(request, response) {
  if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(request, copy)); }
  return response;
}
