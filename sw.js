const CACHE_NAME = 'physics-fuel-offline-v2';

const CORE_FILES = [
  './',
  './index.html',
  './manifest.json',
  './resistance_factors_3d.html',
  './permanent_magnets_3d.html',
  './oersted_3d.html',
  './magnetic_fields_lab_3d.html',
  './magnetic_force_3d.html',
  './torque_3d.html',
  './galvanometer_3d.html',
  './ammeter_3d.html',
  './voltmeter_3d.html',
  './ohmmeter_lab.html',
  './dynamo_3d.html',
  './dc_motor_3d.html',
  './hot_wire_ammeter_3d.html',
  './blackbody_3d.html'
];

const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(
      CORE_FILES.map(async (url) => {
        try {
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (res && res.ok) await cache.put(url, res);
        } catch (_) {}
      })
    );

    await Promise.allSettled(
      CDN_ASSETS.map(async (url) => {
        try {
          const res = await fetch(new Request(url, { mode: 'no-cors' }));
          if (res && (res.ok || res.type === 'opaque')) {
            await cache.put(url, res);
          }
        } catch (_) {}
      })
    );
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const fresh = await fetch(req);
      if (fresh && (fresh.ok || fresh.type === 'opaque')) {
        cache.put(req, fresh.clone()).catch(() => {});
      }
      return fresh;
    } catch (_) {
      const cached =
        (await cache.match(req)) ||
        (await cache.match(req, { ignoreSearch: true }));
      if (cached) return cached;
      if (req.mode === 'navigate') {
        return (await cache.match('./index.html')) || (await cache.match('./'));
      }
      return Response.error();
    }
  })());
});
