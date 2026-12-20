/* RSA Mobilise service worker — v15 automatic updates + offline support */
const CACHE_NAME = 'rsa-mobilise-v15-auto-update-20261220';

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
  './assets/rsa-community-vibes.webp'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.addAll(APP_SHELL);
    } catch (error) {
      // Keep installation possible if an optional shell image is unavailable.
      console.warn('RSA app-shell precache was partial:', error);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith('rsa-mobilise-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  const isNavigation = request.mode === 'navigate';
  const isFreshCode =
    /\.(?:html|css|js|webmanifest)$/i.test(url.pathname);

  // Always check the network first for pages and code.
  // This prevents old HTML/CSS/JS from hiding a new deployment.
  if (isNavigation || isFreshCode) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });

        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          const key = isNavigation ? './index.html' : request;
          cache.put(key, response.clone()).catch(() => {});
        }

        return response;
      } catch (error) {
        const cached = await caches.match(
          isNavigation ? './index.html' : request
        );

        if (cached) return cached;

        if (isNavigation) {
          return new Response(
            'RSA Mobilise is temporarily unavailable offline. Please reconnect and try again.',
            {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }
          );
        }

        return new Response('This resource is unavailable offline.', {
          status: 503
        });
      }
    })());

    return;
  }

  // Cache-first for images and other static media, with network fallback.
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
