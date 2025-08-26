const CACHE_VERSION = 'v1';
const CACHE_NAME = `pronunciation-coach-cache-${CACHE_VERSION}`;

// The install event is fired when the service worker is first installed.
// We open a cache and add the core app shell files to it.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Service Worker: Caching App Shell');
      return cache.addAll([
        '/',
        '/index.html'
        // Other assets like JS and CSS will be cached on the fly by the fetch handler
      ]);
    })
  );
});

// The activate event is fired when the service worker is activated.
// This is a good place to clean up old caches.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // If a cache's name is one of ours but not the current one, delete it.
          if (cacheName.startsWith('pronunciation-coach-cache-') && cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // This command ensures that the newly activated service worker takes control of the page immediately.
  return self.clients.claim();
});

// The fetch event is fired for every network request.
// We intercept the request and apply a caching strategy.
self.addEventListener('fetch', event => {
  // We only want to cache GET requests. We also ignore API calls to the Gemini API.
  if (event.request.method !== 'GET' || event.request.url.includes('generativelanguage.googleapis.com')) {
    // Let the browser handle the request as it normally would.
    return;
  }

  // We'll use a "cache-first" strategy.
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      // Check if the request is already in the cache.
      return cache.match(event.request).then(response => {
        // If we have a cached response, return it.
        // Otherwise, fetch the request from the network.
        const fetchPromise = fetch(event.request).then(networkResponse => {
          // If the fetch is successful, cache the response for future use.
          if (networkResponse && networkResponse.ok) {
              cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        });

        // Return the cached response if it exists, otherwise, wait for the network fetch to complete.
        return response || fetchPromise;
      });
    })
  );
});
