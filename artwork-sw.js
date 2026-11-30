/* Only public build resources are cached. API, sessions and uploaded S3 files stay online. */
const CACHE = "artwork-pages-ae47c6a984dd";
const BASE = "/cultural-influence-frontend/";
const RESOURCES = [
  "/cultural-influence-frontend/assets/index-Bu8JGLE3.js",
  "/cultural-influence-frontend/assets/index-Dcce7cw7.css",
  "/cultural-influence-frontend/icons/artwork-192.png",
  "/cultural-influence-frontend/icons/artwork-512.png",
  "/cultural-influence-frontend/icons/artwork-icon.svg",
  "/cultural-influence-frontend/icons/artwork-maskable.png",
  "/cultural-influence-frontend/index.html",
  "/cultural-influence-frontend/manifest.webmanifest",
  "/cultural-influence-frontend/media/alice-in-wonderland.jpg",
  "/cultural-influence-frontend/media/alice-in-wonderland.mp4",
  "/cultural-influence-frontend/media/crime-and-punishment.jpg",
  "/cultural-influence-frontend/media/crime-and-punishment.mp4",
  "/cultural-influence-frontend/media/default-artwork.svg",
  "/cultural-influence-frontend/media/default-artwork.webm",
  "/cultural-influence-frontend/media/divine-comedy.jpg",
  "/cultural-influence-frontend/media/divine-comedy.mp4",
  "/cultural-influence-frontend/media/hamlet.mp4",
  "/cultural-influence-frontend/media/war-and-peace.jpg",
  "/cultural-influence-frontend/media/war-and-peace.mp4",
  "/cultural-influence-frontend/"
];
const PUBLIC_PATHS = new Set(RESOURCES);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(RESOURCES)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const prefix = BASE === '/' ? 'artwork-local-' : 'artwork-pages-';
    await Promise.all((await caches.keys()).filter((name) => name.startsWith(prefix) && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// Chrome requests video fragments; cached full public video must return a valid 206.
async function cachedResource(request) {
  const url = new URL(request.url);
  const cached = await (await caches.open(CACHE)).match(url.pathname);
  if (!cached) return fetch(request);
  const range = request.headers.get('Range');
  if (!range) return cached;
  const bytes = await cached.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.byteLength}` } });
  const start = match[1] ? Number(match[1]) : Math.max(0, bytes.byteLength - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
  if (start > end || start >= bytes.byteLength) return new Response(null, {
    status: 416, headers: { 'Content-Range': `bytes */${bytes.byteLength}` },
  });
  const headers = new Headers(cached.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${bytes.byteLength}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/s3/')) return;
  if (event.request.mode === 'navigate' && url.pathname.startsWith(BASE)) {
    event.respondWith(fetch(event.request).catch(async () => {
      const cached = await caches.match(`${BASE}index.html`);
      return cached ?? new Response('Приложение ещё не сохранено для работы без сети.', { status: 503 });
    }));
  } else if (PUBLIC_PATHS.has(url.pathname)) event.respondWith(cachedResource(event.request));
});
