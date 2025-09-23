// Auto-bump version using timestamp (safe for both dev & prod)
const VERSION = Date.now(); // or use process.env.BUILD_ID if using a bundler
const CACHE_NAME = `varanasi-ghats-${VERSION}`;
const AUDIO_CACHE_NAME = `varanasi-audio-${VERSION}`;
const API_CACHE_NAME = `varanasi-api-${VERSION}`;


// Detect dev environment
const isDevelopment =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  self.location.hostname === '0.0.0.0';

// Static assets to cache
const STATIC_ASSETS = isDevelopment
  ? [
      '/', // only keep manifest & fonts in dev
      '/manifest.json',
        '/src/main.tsx',
      '/src/index.css',
      'https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap',
    ]
  : [
      '/', // in prod, also cache app files
      '/manifest.json',
      '/src/main.tsx',
      '/src/index.css',
      'https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap',
    ];

// API endpoints to cache
const API_ENDPOINTS = ['/api/ghats', '/api/feedback/recent'];

// Audio patterns
const AUDIO_PATTERNS = [/\/api\/audio\/\d+\/\w+/, /\.mp3$/, /\.wav$/, /\.ogg$/];

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');

  // In dev, don’t cache app code
  if (isDevelopment) {
    console.log('⚡ Dev mode detected — skipping static asset caching');
    return self.skipWaiting();
  }

  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      }),
      caches.open(API_CACHE_NAME).then((cache) => {
        console.log('Caching API endpoints');
        return Promise.all(
          API_ENDPOINTS.map((url) =>
            fetch(url)
              .then((response) => {
                if (response.ok) {
                  return cache.put(url, response);
                }
              })
              .catch((err) => console.log('Failed to cache:', url, err))
          )
        );
      }),
    ]).then(() => {
      console.log('Service Worker installed successfully');
      return self.skipWaiting();
    })
  );
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (
            cacheName !== CACHE_NAME &&
            cacheName !== AUDIO_CACHE_NAME &&
            cacheName !== API_CACHE_NAME
          ) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker activated');
      return self.clients.claim();
    })
  );
});

// Fetch event
self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (isDevelopment && request.destination !== 'document') {
    // ⚡ In dev, bypass cache except for page navigation
    return;
  }

  if (isAudioRequest(request)) {
    event.respondWith(handleAudioRequest(request));
  } else if (isAPIRequest(request)) {
    event.respondWith(handleAPIRequest(request));
  } else if (isStaticAsset(request)) {
    event.respondWith(handleStaticAssetRequest(request));
  } else {
    event.respondWith(
      caches.match(request).then((response) => response || fetch(request))
    );
  }
});

// Helpers
function isAudioRequest(request) {
  return (
    AUDIO_PATTERNS.some((pattern) => pattern.test(request.url)) ||
    request.url.includes('/api/audio/')
  );
}
function isAPIRequest(request) {
  return request.url.includes('/api/');
}
function isStaticAsset(request) {
  return (
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'document' ||
    request.destination === 'font'
  );
}

// Handle static assets (network-first for app code)
async function handleStaticAssetRequest(request) {
  const url = new URL(request.url);
  try {
    // In prod: try network first for app code, fallback to cache
    if (
      url.pathname === '/src/main.tsx' ||
      url.pathname === '/src/index.css'
    ) {
      try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, networkResponse.clone());
          return networkResponse;
        }
      } catch (err) {
        console.log('Network failed, using cache:', request.url);
      }
    }

    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;

    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    const cache = await caches.open(CACHE_NAME);
    const fallback = await cache.match(request);
    if (fallback) return fallback;
    if (request.destination === 'document') return cache.match('/');
    return new Response('Resource unavailable offline', { status: 503 });
  }
}

// (your audio, API, sync, and message handlers remain unchanged below…)
