const CACHE_NAME = 'physics-fuel-offline-v1';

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
        const res = await fetch(url, { cache: 'reload' });
        if (res.ok) await cache.put(url, res);
      })
    );
    await Promise.allSettled(
      CDN_ASSETS.map(async (url) => {
        const res = await fetch(new Request(url, { mode: 'no-cors' }));
        if (res && (res.ok || res.type === 'opaque')) {
          await cache.put(url, res);
        }
      })
    );
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        })
      )
  );
});
