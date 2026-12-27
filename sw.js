/* Önce internet, olmazsa son kopya: güncellemeler hemen gelir, internetsiz de açılır. */
const C = 'kup-1';
const FILES = ['./', 'style.css', 'js/three.min.js', 'js/firebase-app-compat.js', 'js/firebase-auth-compat.js', 'js/firebase-firestore-compat.js', 'js/ayar.js', 'js/world.js', 'js/store.js', 'js/app.js', 'manifest.webmanifest', 'ikon-192.png',
  'fonts/pixel-latin.woff2', 'fonts/pixel-latin-ext.woff2', 'fonts/nunito-latin-400.woff2', 'fonts/nunito-latin-700.woff2', 'fonts/nunito-latin-ext-400.woff2', 'fonts/nunito-latin-ext-700.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(r).then(a => { if (a.ok) { const k = a.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return a; }).catch(() => caches.match(r, { ignoreSearch: true }).then(a => a || Response.error())));
});
