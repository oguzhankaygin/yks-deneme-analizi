const ONBELLEK = 'yks-deneme-analizi-v6';
const ON_EK = 'yks-deneme-analizi-';
const DOSYALAR = [
  './', './index.html', './style.css', './app.js', './sw.js',
  './manifest.webmanifest', './ikon.svg',
  './lib/yks.js', './lib/konular.js', './lib/analiz.js', './lib/plan.js', './lib/takvim.js',
  './lib/claude.js', './lib/ornek.js',
];
const PNG_DOSYALARI = ['./ikon-192.png', './ikon-512.png'];

self.addEventListener('install', olay => {
  olay.waitUntil((async () => {
    const depo = await caches.open(ONBELLEK);
    await depo.addAll(DOSYALAR);
    // PNG'ler üretildiğinde önbelleğe alınır. Eksik ikonlar kurulumu engellemez.
    await Promise.allSettled(PNG_DOSYALARI.map(dosya => depo.add(dosya)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', olay => {
  olay.waitUntil((async () => {
    const adlar = await caches.keys();
    await Promise.all(adlar.filter(ad => ad.startsWith(ON_EK) && ad !== ONBELLEK).map(ad => caches.delete(ad)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', olay => {
  const { request } = olay;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  olay.respondWith((async () => {
    const depo = await caches.open(ONBELLEK);
    try {
      const yanit = await fetch(request);
      if (!yanit.ok) throw new Error('Ağ yanıtı başarısız.');
      try { await depo.put(request, yanit.clone()); } catch { /* Ağ yanıtı kullanılabilir. */ }
      return yanit;
    } catch {
      return await depo.match(request, { ignoreSearch: true }) ?? Response.error();
    }
  })());
});
