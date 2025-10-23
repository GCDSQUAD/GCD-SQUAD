// A simple service worker for caching the app shell

const CACHE_NAME = 'gcdsquad-ai-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
];

// Install event: cache the app shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching App Shell');
        return cache.addAll(urlsToCache);
      })
  );
});

// Activate event: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Clearing Old Cache');
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event: serve app assets from cache first, then fall back to network.
// All other requests (like API calls) go directly to the network.
self.addEventListener('fetch', event => {
  // Let the browser do its default thing for non-GET requests.
  if (event.request.method !== 'GET') {
    return;
  }

  // Handle the request by trying the cache first.
  event.respondWith(async function() {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(event.request);

    if (cachedResponse) {
      // If we found a match in the cache, return it.
      return cachedResponse;
    }

    // If we didn't find a match, try the network.
    // This is crucial for API requests.
    return fetch(event.request);
  }());
});