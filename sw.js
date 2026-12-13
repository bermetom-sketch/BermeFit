const CACHE_NAME = 'bermefit-v13';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/data.js',
  './js/animations.js',
  './js/gamification.js',
  './js/ble-devices.js',
  './js/importers.js',
  './js/cloud-sync.js',
  './js/charts.js',
  './js/app.js',
  './assets/exercises/ab_crunch_1.webp',
  './assets/exercises/ab_crunch_2.webp',
  './assets/exercises/biceps_curl_1.webp',
  './assets/exercises/biceps_curl_2.webp',
  './assets/exercises/bird_dog_1.webp',
  './assets/exercises/bird_dog_2.webp',
  './assets/exercises/chest_press_1.webp',
  './assets/exercises/chest_press_2.webp',
  './assets/exercises/elliptical_1.webp',
  './assets/exercises/elliptical_2.webp',
  './assets/exercises/farmers_walk_1.webp',
  './assets/exercises/farmers_walk_2.webp',
  './assets/exercises/glute_bridge_1.webp',
  './assets/exercises/glute_bridge_2.webp',
  './assets/exercises/goblet_box_squat_1.webp',
  './assets/exercises/goblet_box_squat_2.webp',
  './assets/exercises/hip_abduction_1.webp',
  './assets/exercises/hip_abduction_2.webp',
  './assets/exercises/lat_pulldown_1.webp',
  './assets/exercises/lat_pulldown_2.webp',
  './assets/exercises/leg_extension_1.webp',
  './assets/exercises/leg_extension_2.webp',
  './assets/exercises/leg_press_1.webp',
  './assets/exercises/leg_press_2.webp',
  './assets/exercises/pec_fly_1.webp',
  './assets/exercises/pec_fly_2.webp',
  './assets/exercises/rear_delt_1.webp',
  './assets/exercises/rear_delt_2.webp',
  './assets/exercises/seated_leg_curl_1.webp',
  './assets/exercises/seated_leg_curl_2.webp',
  './assets/exercises/seated_row_1.webp',
  './assets/exercises/seated_row_2.webp',
  './assets/exercises/shoulder_press_1.webp',
  './assets/exercises/shoulder_press_2.webp',
  './assets/exercises/triceps_press_1.webp',
  './assets/exercises/triceps_press_2.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(url)))
    )
  );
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
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Imágenes WebP: cache-first para carga instantánea en el gimnasio
  if (url.pathname.endsWith('.webp')) {
    event.respondWith(
      caches.match(event.request).then((cached) =>
        cached || fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
      )
    );
    return;
  }

  // HTML/JS/CSS: network-first con respaldo offline para que siempre cargue la última versión
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
