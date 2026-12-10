const CACHE_NAME = 'hi5-shell-v9';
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

  // Direct PDF navigation always opens the Hi5 reader, never a browser download.
  if (request.mode === 'navigate' && /\\.pdf$/i.test(requestUrl.pathname)) {
    const path = decodeURIComponent(requestUrl.pathname).toLowerCase();
    const tertiary = path.includes('/tertiary/');
    const textbook = !tertiary && path.split('/').some(part => part.includes('textbook') || part.includes('text book'));
    const reader = new URL('/viewer/', self.location.origin);
    reader.searchParams.set('file', request.url);
    reader.searchParams.set('name', decodeURIComponent(requestUrl.pathname.split('/').pop() || 'Learning material'));
    reader.searchParams.set('mode', (tertiary || textbook) ? 'full' : 'first');
    reader.searchParams.set('download', textbook ? 'no' : 'yes');
    event.respondWith(Response.redirect(reader.toString(), 302));
    return;
  }

  event.respondWith(fetch(request).then(async response => {
    if (!response || !response.ok) return response;

    // Inject the shared PDF click handler into every learning-level page.
    // This covers dynamically generated View PDF links on P2 and other classes.
    const learningPage = request.mode === 'navigate' &&
      /^\\/(nursery|primary|secondary|tertiary)\\//i.test(requestUrl.pathname);
    const contentType = response.headers.get('content-type') || '';
    if (learningPage && contentType.includes('text/html')) {
      let html = await response.clone().text();
      if (!html.includes('/assets/hi5-pdf-access.js')) {
        html = html.replace(/<\\/body\\s*>/i, '<script src="/assets/hi5-pdf-access.js" defer></script></body>');
      }
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      const updated = new Response(html, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
      caches.open(CACHE_NAME).then(cache => cache.put(request, updated.clone()));
      return updated;
    }

    if (request.mode === 'navigate' || APP_SHELL.includes(requestUrl.pathname)) {
      caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || (request.mode === 'navigate' ? caches.match('/') : undefined))));
});
