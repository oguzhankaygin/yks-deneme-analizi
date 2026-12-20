import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const kok = new URL('../docs/', import.meta.url);
const beklenenPNG = ['ikon-192.png', 'ikon-512.png'];

function calistir({ depo, fetch, sil = async () => {} } = {}) {
  const olaylar = new Map();
  runInNewContext(readFileSync(new URL('sw.js', kok), 'utf8'), {
    URL, Response, fetch,
    caches: {
      open: async ad => {
        assert.equal(ad, 'yks-deneme-analizi-v6');
        return depo;
      },
      keys: async () => ['yks-deneme-analizi-v0', 'yks-deneme-analizi-v1', 'yks-deneme-analizi-v2', 'yks-deneme-analizi-v3', 'yks-deneme-analizi-v4', 'yks-deneme-analizi-v5', 'yks-deneme-analizi-v6', 'diger-v1'],
      delete: sil,
    },
    self: {
      location: { origin: 'https://ornek.test' },
      addEventListener: (ad, islem) => olaylar.set(ad, islem),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  });
  return olaylar;
}

test('Service worker bütün site yollarını listeler ve mevcutsa PNG dosyalarını önbelleğe alır', async () => {
  const zorunlu = [];
  const png = [];
  const olaylar = calistir({
    depo: {
      addAll: async yollar => zorunlu.push(...yollar),
      add: async yol => {
        png.push(yol.slice(2));
        if (!existsSync(new URL(yol, kok))) throw new Error('Dosya henüz üretilmedi.');
      },
    },
  });
  await new Promise(coz => olaylar.get('install')({ waitUntil: coz }));
  assert.ok(zorunlu.includes('./'));
  const dosyalar = readdirSync(kok, { recursive: true, withFileTypes: true })
    .filter(girdi => girdi.isFile() && girdi.name !== '.nojekyll' && !beklenenPNG.includes(girdi.name))
    .map(girdi => girdi.parentPath.endsWith('/lib') ? `lib/${girdi.name}` : girdi.name);
  assert.deepEqual(zorunlu.filter(yol => yol !== './').map(yol => yol.slice(2)).sort(), dosyalar.sort());
  for (const yol of zorunlu) assert.ok(existsSync(new URL(yol, kok)), yol);
  assert.deepEqual(png.sort(), beklenenPNG);
  for (const ad of png) {
    const dosya = new URL(ad, kok);
    if (existsSync(dosya)) {
      const veri = readFileSync(dosya);
      const boyut = Number(ad.match(/\d+/)[0]);
      assert.equal(veri.toString('ascii', 12, 16), 'IHDR');
      assert.equal(veri.readUInt32BE(16), boyut);
      assert.equal(veri.readUInt32BE(20), boyut);
    }
  }
});

test('Service worker ağ önceliğini, sorgu yok sayan önbelleği ve istek sınırlarını uygular', async () => {
  let agVar = true;
  const olaylar = calistir({
    fetch: async () => {
      if (!agVar) throw new Error('Çevrimdışı');
      return new Response('ağ');
    },
    depo: {
      put: async (istek, yanit) => assert.equal(await yanit.text(), 'ağ'),
      match: async (istek, secenek) => {
        assert.equal(secenek.ignoreSearch, true);
        return new Response('önbellek');
      },
    },
  });
  const sorgula = (url, method) => {
    let sonuc;
    olaylar.get('fetch')({ request: { url, method }, respondWith: yanit => { sonuc = yanit; } });
    return sonuc;
  };
  assert.equal(await (await sorgula('https://ornek.test/sayfa?x=1', 'GET')).text(), 'ağ');
  agVar = false;
  assert.equal(await (await sorgula('https://ornek.test/sayfa?x=1', 'GET')).text(), 'önbellek');
  assert.equal(sorgula('https://ornek.test/sayfa', 'POST'), undefined);
  assert.equal(sorgula('https://baska.test/sayfa', 'GET'), undefined);
});

test('Service worker yalnız eski proje önbelleğini temizler', async () => {
  const silinen = [];
  const olaylar = calistir({ sil: async ad => silinen.push(ad) });
  await new Promise(coz => olaylar.get('activate')({ waitUntil: coz }));
  assert.deepEqual(silinen, ['yks-deneme-analizi-v0', 'yks-deneme-analizi-v1', 'yks-deneme-analizi-v2', 'yks-deneme-analizi-v3', 'yks-deneme-analizi-v4', 'yks-deneme-analizi-v5']);
});
