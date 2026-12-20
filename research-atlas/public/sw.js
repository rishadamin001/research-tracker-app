const appRoot = new URL(self.registration.scope);
const cachePrefix = `research-atlas:${appRoot.pathname}:`;
const cacheName = `${cachePrefix}shell-1`;
const readerCacheName = `${cachePrefix}reader-1`;
const entryPath = new URL('index.html', appRoot).pathname;
const assetPrefix = new URL('assets/', appRoot).pathname;
let warmQueue = Promise.resolve();

function isBuildAsset(url) {
  return url.origin === appRoot.origin && !url.search && url.pathname.startsWith(assetPrefix)
    && /^[\w.-]+-[\w-]{8,}\.(?:js|css)$/.test(url.pathname.slice(assetPrefix.length));
}

function shellAssets(html) {
  const files = [
    ...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi),
    ...html.matchAll(/<meta name="atlas-offline" content="([^"]+)"/g),
  ];
  return [...new Set(files.map(match => {
    try { return new URL(match[1], appRoot); } catch { return null; }
  }).filter(url => url && isBuildAsset(url)).map(url => url.href))];
}

function warmShell(response) {
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) {
    return Promise.reject(new Error('App shell unavailable'));
  }
  // Store the HTML only once all of its build assets are available. Keep the
  // prior bundle for tabs still running it when a new version is published.
  warmQueue = warmQueue.catch(() => {}).then(async () => {
    const assets = shellAssets(await response.clone().text());
    if (!assets.some(url => url.endsWith('.js'))) throw Error('App bundle unavailable');
    const cache = await caches.open(cacheName);
    const previous = await cache.match(appRoot.href);
    const previousAssets = previous ? shellAssets(await previous.text()) : [];
    const retained = new Set([appRoot.href, ...assets, ...previousAssets]);
    await Promise.all(assets.map(async url => {
      if (await cache.match(url)) return;
      const asset = await fetch(url, { redirect: 'error' });
      const type = asset.headers.get('Content-Type') ?? '';
      if (!asset.ok || !(url.endsWith('.css') ? type.includes('text/css') : /javascript|ecmascript/.test(type))) {
        throw Error('App asset unavailable');
      }
      await cache.put(url, asset);
    }));
    await cache.put(appRoot.href, response);
    const keys = await cache.keys();
    await Promise.all(keys.filter(key => !retained.has(key.url)).map(key => cache.delete(key)));
  });
  return warmQueue;
}

async function cachedResponse(url) {
  try { return await (await caches.open(cacheName)).match(url); } catch { return undefined; }
}

// Cache bounded copies of optional feature code after first use. Private documents stay in IndexedDB.
async function optionalAsset(request, group) {
  const cache = await caches.open(readerCacheName).catch(() => undefined);
  const cached = await cache?.match(request).catch(() => undefined);
  if (cached) return cached;
  const response = await fetch(request);
  const type = response.headers.get('Content-Type') ?? '';
  if (cache && response.ok && !response.redirected && /javascript|ecmascript|text\/css/.test(type)) {
    try {
      await cache.put(request, response.clone());
      const copies = (await cache.keys()).filter(key => optionalAssetGroup(new URL(key.url)) === group);
      await Promise.all(copies.slice(0, -2).map(key => cache.delete(key)));
    } catch { /* A cache quota error must not prevent reading online. */ }
  }
  return response;
}

function optionalAssetGroup(url) {
  const match = /^(AtlasPdfPage|pdf\.worker\.min|ManuscriptEntry|ManuscriptEditor|WritingStudio)-[\w-]{8,}\.(js|css)$/.exec(url.pathname.slice(assetPrefix.length));
  return match && match[1] + '.' + match[2];
}

self.addEventListener('install', event => {
  // Keep the current worker active if a replacement cannot cache the full shell.
  event.waitUntil(fetch(appRoot.href, { cache: 'no-cache' }).then(warmShell));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName && key !== readerCacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== appRoot.origin || url.search) return;

  if (request.mode === 'navigate' && (url.pathname === appRoot.pathname || url.pathname === entryPath)) {
    const online = fetch(request, { cache: 'no-cache' });
    event.waitUntil(online.then(response => warmShell(response.clone())).catch(() => {}));
    event.respondWith(online.catch(async () => (await cachedResponse(appRoot.href)) ?? new Response(
      'Research Atlas is offline. Connect to the internet to open your workspace.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    )));
  } else if (isBuildAsset(url)) {
    const group = optionalAssetGroup(url);
    event.respondWith(group ? optionalAsset(request, group) : cachedResponse(request).then(cached => cached ?? fetch(request)));
  }
});
