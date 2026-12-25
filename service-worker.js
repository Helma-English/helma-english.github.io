// ==========================================
// HELMA ENGLISH - PWA SERVICE WORKER
// ==========================================

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const appUrl = self.registration.scope;

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(appUrl)) {
          return client.focus();
        }
      }

      return self.clients.openWindow(appUrl);
    })
  );
});


// ==========================================
// FIREBASE MESSAGING
// ==========================================

importScripts(
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js'
);

importScripts(
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js'
);

firebase.initializeApp({
  apiKey: 'AIzaSyBxnAk1IeN2u5kUjr1TzvBimBZmicNnHU',
  appId: '1:864000209450:web:0e024d8ac5ff3c78324953',
  messagingSenderId: '864000209450',
  projectId: 'helma-english',
  authDomain: 'helma-english.firebaseapp.com',
  storageBucket: 'helma-english.firebasestorage.app',
});

const messaging = firebase.messaging();


// ==========================================
// CACHE CONFIGURATION
// ==========================================

const CACHE_PREFIX = 'helma-pwa-';

// GitHub Actions replaces this with the commit SHA.
const CACHE_VERSION = '1c35e75157997635f3f5ecf5ccc000ab1f970870';

const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const MANIFEST_FILE = 'precache-manifest.json';


// ==========================================
// INSTALL
// ==========================================

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {

    console.log('Helma PWA: Starting installation...');

    // 1. Download the precache manifest.
    const manifestUrl = new URL(
      MANIFEST_FILE,
      self.registration.scope
    );

    const response = await fetch(manifestUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(
        `Precache manifest failed: ${response.status}`
      );
    }

    // 2. Read manifest.
    const manifest = await response.json();

    if (!Array.isArray(manifest.files) ||
        manifest.files.length === 0) {
      throw new Error('Invalid Helma precache manifest.');
    }

    // 3. Validate URLs and remove duplicates.
    const scopeUrl = new URL(self.registration.scope);

    const files = [
      ...new Set(
        manifest.files.map((file) => {

          const url = new URL(file, scopeUrl);

          if (url.origin !== scopeUrl.origin ||
              !url.pathname.startsWith(scopeUrl.pathname)) {
            throw new Error(
              `Invalid precache URL: ${url.href}`
            );
          }

          return url.href;
        })
      )
    ];

    console.log(
      `Helma PWA: Caching ${files.length} files...`
    );

    // 4. Cache essential Flutter resources and assets.
    const cache = await caches.open(CACHE_NAME);

    await cache.addAll(files);

    console.log('Helma PWA: All files cached successfully.');

    // 5. Activate only after successful precaching.
    await self.skipWaiting();

  })().catch((error) => {

    console.error(
      'Helma PWA installation failed:',
      error
    );

    // Reject installation instead of activating
    // an incomplete offline version.
    throw error;

  }));
});


// ==========================================
// ACTIVATE
// ==========================================

self.addEventListener('activate', (event) => {

  event.waitUntil((async () => {

    console.log('Helma PWA: Activating...');

    const cacheNames = await caches.keys();

    // Remove older Helma caches only after
    // the new worker has installed successfully.
    await Promise.all(
      cacheNames
        .filter((name) =>
          name.startsWith(CACHE_PREFIX) &&
          name !== CACHE_NAME
        )
        .map((name) => caches.delete(name))
    );

    await self.clients.claim();

    console.log('Helma PWA: Activated successfully.');

  })());

});


// ==========================================
// FETCH
// ==========================================

self.addEventListener('fetch', (event) => {

  const request = event.request;

  // Only handle GET requests.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Only handle Helma's own domain.
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {

    const cache = await caches.open(CACHE_NAME);

    // 1. Cache first.
    const cached = await cache.match(request);

    if (cached) {
      return cached;
    }

    // 2. Flutter navigation fallback.
    if (request.mode === 'navigate') {

      const appShell = await cache.match(
        new URL('index.html', self.registration.scope).href
      );

      if (appShell) {
        return appShell;
      }
    }

    // 3. Try the network.
    try {

      const networkResponse = await fetch(request);

      // 4. Save successful same-origin responses.
      if (
        networkResponse.ok &&
        networkResponse.type === 'basic'
      ) {

        try {
          await cache.put(
            request,
            networkResponse.clone()
          );
        } catch (cacheError) {

          console.warn(
            'Helma runtime caching failed:',
            cacheError
          );

        }
      }

      return networkResponse;

    } catch (error) {

      console.warn(
        'Helma request unavailable offline:',
        request.url
      );

      // 5. Return application shell for navigation.
      if (request.mode === 'navigate') {

        const appShell = await cache.match(
          new URL('index.html', self.registration.scope).href
        );

        if (appShell) return appShell;
      }

      return new Response(
        'Helma English: این فایل هنوز برای استفاده آفلاین ذخیره نشده است.',
        {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
          },
        }
      );

    }

  })());

});