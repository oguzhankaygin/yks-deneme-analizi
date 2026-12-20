import test from 'node:test';
import assert from 'node:assert/strict';
import { disaAktar } from '../docs/lib/yks.js';
import { yeniTakip } from '../docs/lib/takvim.js';
import { ornekDenemeler } from '../docs/lib/ornek.js';

// Uygulamanın olaylarını gerçek zamanlayıcı veya tarayıcı olmadan çalıştır.
class Oge {
  value = '';
  dataset = {};
  classList = { toggle() {} };
  olaylar = {};
  children = [];
  get valueAsNumber() { return Number(this.value); }
  get childElementCount() { return this.children.length; }
  addEventListener(ad, fn) { this.olaylar[ad] = fn; }
  setAttribute(ad, v) { this[ad] = v; }
  append(...ogeler) { this.children.push(...ogeler); }
  replaceChildren(...ogeler) {
    this.children = ogeler;
    if (ogeler[0]?.etiket === 'option') this.value = ogeler[0].value;
  }
  createTHead() { return new Oge(); }
  createTBody() { return new Oge(); }
  insertRow() { return new Oge(); }
  querySelectorAll(secici) {
    return this.children.flatMap(k => [...(k.etiket === secici ? [k] : []), ...k.querySelectorAll(secici)]);
  }
}

test('Gecikmiş okuma ve pano sonucu yeni seçimi veya silmeyi geçersiz kılamaz', async t => {
  const ogeler = new Map();
  const bul = id => {
    if (!ogeler.has(id)) ogeler.set(id, new Oge());
    return ogeler.get(id);
  };
  let kayit = 'bozuk';
  let acilan = 0;
  const pano = Promise.withResolvers();
  const ortam = {
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : ['2027-01-01T21:00:00Z'])); }
    },
    Node: Oge,
    document: { getElementById: bul, createElement: etiket => Object.assign(new Oge(), { etiket }), createElementNS: () => new Oge() },
    localStorage: { getItem: () => kayit, setItem: (_, v) => { kayit = v; }, removeItem: () => { kayit = null; } },
    window: { confirm: () => true, open: () => acilan++ },
    navigator: { clipboard: { writeText: () => pano.promise } },
  };
  for (const [ad, value] of Object.entries(ortam)) {
    const eski = Object.getOwnPropertyDescriptor(globalThis, ad);
    Object.defineProperty(globalThis, ad, { value, configurable: true });
    t.after(() => eski ? Object.defineProperty(globalThis, ad, eski) : delete globalThis[ad]);
  }
  bul('saat').value = '6';
  await import('../docs/app.js');
  const oku = text => {
    bul('ice').files = [{ size: 1, text }];
    return bul('ice').olaylar.change();
  };
  const eski = Promise.withResolvers();
  const ilk = oku(() => eski.promise);
  const takip = yeniTakip();
  takip.alan = 'DİL';
  takip.sinav = '2027-01-03';
  takip.konular.find(k => k.konu === 'Problemler').durum = 'Bitti';
  await oku(async () => disaAktar(ornekDenemeler(), takip));
  eski.resolve(disaAktar([], yeniTakip()));
  await ilk;
  assert.equal(bul('alan').value, 'DİL');
  assert.equal(kayit, 'bozuk');
  assert.match(bul('plan-durum').textContent, /Bütçe 51 dk/);
  bul('ara').value = 'C\u0327EVİRİ';
  bul('ara').olaylar.input();
  assert.equal(bul('arama-durum').textContent, '1 konu bulundu.');
  const kopya = bul('claude-ac').olaylar.click();
  const veri = JSON.parse(bul('istem').value.split('<veri>\n')[1].split('</veri>')[0]);
  assert.doesNotMatch(JSON.stringify(veri.plan), /Problemler/);
  assert.equal(veri.uyarlanir.alan, 'DİL');
  const son = oku(async () => disaAktar(ornekDenemeler()));
  bul('sil').olaylar.click();
  pano.resolve();
  await Promise.all([son, kopya]);
  assert.equal(kayit, null);
  assert.equal(acilan, 0);
  assert.equal(bul('kopya-durum').textContent, '');
  assert.equal(bul('gecmis-baslik').textContent, 'Kayıtlı denemeler (0)');
});
