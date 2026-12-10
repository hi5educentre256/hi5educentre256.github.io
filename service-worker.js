const CACHE_NAME = 'hi5-shell-v5';
const APP_SHELL = ['/', '/manifest.webmanifest', '/images/logo.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  // Route direct PDF page navigations through the branded Hi5 reader.
  // Download links (request.mode !== navigate) are left untouched.
  if (request.mode === 'navigate' && /\\.pdf$/i.test(requestUrl.pathname)) {
    const path = decodeURIComponent(requestUrl.pathname).toLowerCase();
    const tertiary = path.includes('/tertiary/');
    const textbook = /(^|\\/)textbooks?(\\/|$)/i.test(path) ||
      /all[- ](?:p\\d|senior[- ]?\\d+)[- ]textbooks?/i.test(path) ||
      /textbook|text book|\\bbook\\b/i.test(path);
    const reader = new URL('/viewer/', self.location.origin);
    reader.searchParams.set('file', request.url);
    reader.searchParams.set('name', decodeURIComponent(requestUrl.pathname.split('/').pop() || 'Learning material'));
    reader.searchParams.set('mode', (tertiary || textbook) ? 'full' : 'first');
    reader.searchParams.set('download', textbook ? 'no' : 'yes');
    event.respondWith(Response.redirect(reader.toString(), 302));
    return;
  }

  event.respondWith(fetch(request).then(response => {
    if (response && response.ok && (request.mode === 'navigate' || APP_SHELL.includes(requestUrl.pathname))) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || (request.mode === 'navigate' ? caches.match('/') : undefined))));
});