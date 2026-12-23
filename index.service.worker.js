// Sudoku Hero web build: network-first service worker (from Combo Fighter).
// Godot's own worker served the cached game first, so phones kept running an
// old version after a release. tools/release.ps1 copies this file over it on
// every release. It always asks the server for the newest files (cheap when
// nothing changed) and only uses the cache when offline. When it replaces an
// older worker of this game it deletes that cache and reloads open pages once.
// Combo Fighter is on the same web address (jiewh1.github.io), so both games
// see each other's caches: only touch caches named after this game.
const CACHE = 'sudoku-hero-net-first';
const OURS = ['sudoku-hero-', 'Sudoku Hero-'];  // our names, and Godot's own (from config/name)

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
	event.waitUntil((async () => {
		let hadOld = false;
		for (const key of await caches.keys()) {
			if (key !== CACHE && OURS.some((name) => key.startsWith(name))) {
				hadOld = true;
				await caches.delete(key);
			}
		}
		await self.clients.claim();
		if (hadOld) {  // the page on screen came from the old cache: load it fresh once
			for (const client of await self.clients.matchAll({ type: 'window' })) {
				client.navigate(client.url);
			}
		}
	})());
});

self.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) {
		return;
	}
	event.respondWith((async () => {
		const cache = await caches.open(CACHE);
		try {
			const res = await fetch(req, { cache: 'no-cache' });
			if (res.ok) {
				cache.put(req, res.clone());
			}
			return res;
		} catch (e) {
			const cached = await cache.match(req, { ignoreSearch: true });
			if (cached) {
				return cached;
			}
			throw e;
		}
	})());
});
