const CACHE_PREFIX = 'helma-pwa-';
const CACHE_VERSION = '196adb8dfa83af4be0eb9718db6ae9527cd5aba0';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const manifestUrl = new URL(
      'precache-manifest.json',
      self.registration.scope
    );

    const response = await fetch(manifestUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error('Could not load PWA precache manifest.');
    }

    const manifest = await response.json();
    const files = manifest.files ?? [];

    if (files.length === 0) {
      throw new Error('PWA precache manifest is empty.');
    }

    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(files);

   
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();

    await Promise.all(
      cacheNames
        .filter(
          (name) =>
            name.startsWith(CACHE_PREFIX) &&
            name !== CACHE_NAME
        )
        .map((name) => caches.delete(name))
    );

   
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // فقط درخواست‌های مربوط به دامنه خود اپ
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // اولویت با نسخه ذخیره‌شده
    const cached = await cache.match(request);

    if (cached) return cached;

    // برای مسیرهای GoRouter، فایل اصلی اپ را برگردان
    if (request.mode === 'navigate') {
      const appShell =
        await cache.match(self.registration.scope) ??
        await cache.match(
          new URL('index.html', self.registration.scope).href
        );

      if (appShell) return appShell;
    }

    // فایل‌های جدید را در صورت امکان از اینترنت بگیر و ذخیره کن
    try {
        return await fetch(request);
      } catch (_) {
        return Response.error();
      }
  })());
});