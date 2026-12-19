const CACHE_NAME = 'rsa-mobilise-v11-midnight-countdown';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './share.js',
  './manifest.webmanifest',
  './assets/rsa-logo.webp',
  './assets/rsa-icon-192.png',
  './assets/rsa-icon-512.png',
  './assets/rsa-agm-share-card.jpg',
  './assets/agm-countdown/day-5-students-graduates.webp',
  './assets/agm-countdown/day-4-community-meeting.webp',
  './assets/agm-countdown/day-3-inspiration.webp',
  './assets/agm-countdown/day-2-discussion.webp',
  './assets/agm-countdown/day-1-voices.webp',
  './assets/agm-countdown/community-flag.webp',
  './assets/agm-countdown/community-learning.webp',
  './assets/agm-countdown/agm-day-amiim.webp',
  './assets/previous-agms/fk2.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Always try the network first for page navigation so users do not get
  // trapped on a stale cached index page after a deployment.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('./index.html', response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cached = await caches.match('./index.html');
        if (cached) return cached;
        return new Response('RSA Mobilise is temporarily unavailable offline. Please reconnect and try again.', {
          status: 503,
          headers: {'Content-Type': 'text/plain; charset=utf-8'}
        });
      }
    })());
    return;
  }

  // Cache-first for same-origin static assets, then update from network.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  })());
});
