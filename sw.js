/* FEYStruc — trabajo sin conexión (app instalable).
   Con internet: siempre se pide la versión más nueva al servidor y se guarda una copia.
   Sin internet: se usa la última copia guardada. Solo actúa dentro de esta carpeta (/estructuras/). */
const CACHE = 'feystruc-est';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // la página y todo lo que carga (scripts y estilos con su ?v=), más el manifiesto y los íconos
    const res = await fetch('./', { cache: 'no-cache' });
    const html = await res.clone().text();
    await c.put('./', res);
    const files = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(u => !u.startsWith('data'));
    files.push('icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png');
    await Promise.all([...new Set(files)].map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // la calculadora (la raíz de la carpeta) se guarda siempre como './'; otras páginas (p. ej. instalar/) con su propia dirección
  const path = new URL(req.url).pathname, root = new URL(self.registration.scope).pathname;
  const key = req.mode === 'navigate' && (path === root || path === root + 'index.html') ? './' : req;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) c.put(key, res.clone());
      return res;
    } catch (err) {
      const hit = (await c.match(key)) || (await c.match(req, { ignoreSearch: true }));
      if (hit) return hit;
      throw err;
    }
  })());
});
