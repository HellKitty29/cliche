/* Built by scripts/build-pwa.mjs. Cache only this demo's known static assets. */
const VERSION = '85fe1ce95244';
const ASSETS = ["./_headers","./art.svg","./assets/index-77GY7VZP.js","./assets/index-B6ybQbS4.css","./fish.png","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon.svg","./icons/maskable-512.png","./index.html","./manifest.webmanifest","./pixels/grow.png","./pixels/lin.png","./pixels/me.png","./pixels/messages.png","./pixels/saury.jpg","./pixels/yu.png"];
const ROOT = new URL('./', self.location.href);
const PREFIX = 'cyber-tank-pwa-' + ROOT.pathname + '-';
const CACHE = PREFIX + VERSION;
const urls = ASSETS.map(asset => new URL(asset, ROOT).href);
const allowed = new Set(urls);
const shellURL = new URL('index.html', ROOT).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(urls.map(async url => {
        const response = await fetch(new Request(url, { cache: 'reload', credentials: 'same-origin' }));
        // An authentication page or error is never a valid offline app asset.
        if (!response.ok || response.redirected || response.type === 'opaque') throw new Error('Invalid asset response');
        const type = response.headers.get('content-type') || '';
        if (url.endsWith('.js') && !/javascript/.test(type)) throw new Error('Invalid script content');
        if (url.endsWith('.css') && !/text\/css/.test(type)) throw new Error('Invalid stylesheet content');
        if (url.endsWith('index.html') && !/text\/html/.test(type)) throw new Error('Invalid shell content');
        await cache.put(url, response);
      }));
    } catch (error) { await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin) return;
  // Hash navigation leaves the pathname unchanged. Never intercept auth/API routes.
  if (request.mode === 'navigate' && !url.search && [ROOT.pathname, new URL('index.html', ROOT).pathname].includes(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok || response.status < 500) return response;
      } catch { /* offline: use the app shell only */ }
      return (await (await caches.open(CACHE)).match(shellURL)) || new Response('暂时离线，请联网后再打开。', { status:503,headers:{'Content-Type':'text/plain; charset=utf-8'} });
    })());
  } else if (allowed.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(request)) || fetch(request))());
  }
});
