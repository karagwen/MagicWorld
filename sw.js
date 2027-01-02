// Keeps the whole game on the phone, so it opens with no signal at all. Each version is saved as one complete set: the game is always opened from a finished set, and a new version takes over only once every piece of it has arrived.
const V = '202701021932', NAME = 'tiny-ink-' + V, LATER = ['moth.js', 'chess.js', 'loop-tap.js']; // LATER: files that the page fetches by itself after opening
self.addEventListener('install', e => e.waitUntil((async () => {
  const page = await (await fetch('index.html?sw=' + V, { cache: 'no-store' })).text(); if (!page.includes(`data-build="${V}"`)) throw new Error('not the right page yet');
  const c = await caches.open(NAME), files = [...[...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), ...LATER.map(f => f + '?v=' + V)];
  await Promise.all(files.map(async f => { if (!await c.match(f)) await c.add(f); })); // a broken download carries on from where it stopped
  await c.put('index.html', new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('tiny-ink-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), here = new URL(self.registration.scope); if (e.request.method !== 'GET' || u.origin !== here.origin || !u.pathname.startsWith(here.pathname)) return; const f = u.pathname.slice(here.pathname.length);
  if (f === 'saved-build') return e.respondWith(new Response(V)); if (u.searchParams.has('t') || f === 'sw.js') return; // these ask what is new online
  e.respondWith((async () => {
    const c = await caches.open(NAME); if (e.request.mode === 'navigate' && (f === '' || f === 'index.html')) return await c.match('index.html') || fetch(e.request);
    return await c.match(e.request) || fetch(e.request).catch(async x => { const near = await c.match(e.request, { ignoreSearch: true }); if (near) return near; throw x; });
  })());
});
