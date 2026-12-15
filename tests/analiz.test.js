import test from 'node:test';
import assert from 'node:assert/strict';
import { analizEt, grafikEksenleri } from '../docs/lib/analiz.js';
import { planUret } from '../docs/lib/plan.js';
import { ornekDenemeler } from '../docs/lib/ornek.js';

test('Trend tarih sıralı, test bazında ve önceki gözlemler eksikken tanımsızdır', () => {
  const denemeler = ornekDenemeler();
  const { trendler } = analizEt([...denemeler].reverse());
  assert.deepEqual(trendler['TYT Matematik'].seri.map(oge => oge.net), [14.75, 17, 19.25, 21.5]);
  assert.equal(trendler['TYT Matematik'].son, 19.25);
  assert.equal(trendler['TYT Matematik'].onceki, 14.75);
  assert.equal(trendler['TYT Matematik'].fark, 4.5);
  assert.equal(trendler['AYT Matematik'], undefined);
  assert.equal(analizEt(denemeler.slice(0, 3)).trendler['TYT Matematik'].fark, null);
  const kisitli = denemeler.map((kayit, i) => i === 1 ? { ...kayit, testler: {} } : kayit);
  assert.equal(analizEt(kisitli).trendler['TYT Matematik'].onceki, null);
});

test('Konu puanı adet, neden ve yakınlıkla sıralanır, toplam ve tekrarlar ayrı tutulur', () => {
  const { oncelikler, dagilim } = analizEt(ornekDenemeler());
  assert.equal(oncelikler[0].konu, 'Problemler');
  assert.equal(oncelikler[0].toplam, 7);
  assert.equal(oncelikler[0].sonUc, 5);
  assert.equal(oncelikler[0].puan, 8.3);
  assert.equal(oncelikler[1].konu, 'Paragraf');
  assert.equal(dagilim['süre yetmedi'], 8);
  assert.deepEqual(analizEt([]).oncelikler, []);
});

test('Plan bütçeyi geçmez, günlere yayılır ve sınav gününü dışarıda bırakır', () => {
  const { oncelikler } = analizEt(ornekDenemeler());
  const plan = planUret(oncelikler, 1.5, '2027-06-19', '2027-06-16');
  assert.equal(plan.butce, 90);
  assert.equal(plan.toplam, 90);
  assert.equal(plan.atlanan, 1);
  assert.deepEqual(plan.gunler.map(gun => gun.gun), ['Çarşamba', 'Perşembe', 'Cuma']);
  assert.equal(plan.gunler.flatMap(gun => gun.gorevler).reduce((toplam, gorev) => toplam + gorev.dakika, 0), plan.toplam);
  assert.equal(planUret(oncelikler, 6, '2027-06-19', '2027-06-19').toplam, 0);
  assert.equal(planUret(oncelikler, 0, '2027-06-19', '2027-06-16').toplam, 0);
  assert.throws(() => planUret(oncelikler, -1, '2027-06-19', '2027-06-16'));
  assert.throws(() => planUret(oncelikler, 6, '2027-06-31', '2027-06-16'));
});

test('Yedi günlük plan birden fazla güne görev dağıtır', () => {
  const { oncelikler } = analizEt(ornekDenemeler());
  const plan = planUret(oncelikler, 4, '2027-06-19', '2027-06-01');
  assert.equal(plan.gunler.length, 7);
  assert.ok(plan.gunler.filter(gun => gun.gorevler.length > 0).length > 1);
  assert.equal(plan.atlanan, 0);
});

test('Altı saatlik bütçe beş konuyla yedi güne dengeli ve ağırlıklı yayılır', () => {
  const { oncelikler } = analizEt(ornekDenemeler());
  assert.equal(oncelikler.length, 5);
  const plan = planUret(oncelikler, 6, '2027-06-19', '2027-06-07');
  assert.equal(plan.gunler.length, 7);
  assert.ok(plan.toplam >= 324 && plan.toplam <= 360);
  const tekrarlar = new Map();
  for (const gun of plan.gunler) {
    assert.ok(gun.dakika >= 50 && gun.dakika <= 55);
    const konular = gun.gorevler.map(({ test, konu }) => JSON.stringify([test, konu]));
    assert.equal(new Set(konular).size, konular.length);
    for (const konu of konular) tekrarlar.set(konu, (tekrarlar.get(konu) ?? 0) + 1);
  }
  const [ilk, ...digerleri] = oncelikler.map(({ test, konu }) => tekrarlar.get(JSON.stringify([test, konu])));
  assert.ok(digerleri.every(tekrar => ilk > tekrar));
});

test('Bilinmeyen neden bilgi eksiği etkinliğini kullanır ve tek konu bütçeyi doldurur', () => {
  for (const neden of ['Claude önerisi', 'toString']) {
    const plan = planUret([{ test: 'TYT Matematik', konu: 'Problemler', neden }], 6, '2027-06-19', '2027-06-07');
    assert.equal(plan.toplam, 360);
    for (const gun of plan.gunler) {
      assert.equal(gun.gorevler.length, 1);
      assert.equal(gun.gorevler[0].etkinlik, 'Konu anlatımı + 20 soru');
    }
  }
});

test('En sık neden eşitliğinde tanım sırası kullanılır', () => {
  const [kayit] = ornekDenemeler();
  const [hata] = kayit.hatalar;
  const hatalar = ['tahmin', 'işlem/dikkat hatası', 'bilgi eksiği'].map(neden => ({ ...hata, neden, adet: 1 }));
  assert.equal(analizEt([{ ...kayit, hatalar }]).oncelikler[0].neden, 'bilgi eksiği');
});

test('Grafik sıfır, orta ve en yüksek neti ve aralıklı en fazla altı tarihi etiketler', () => {
  const { x, y, netEtiketleri, tarihEtiketleri } = grafikEksenleri(
    Array.from({ length: 20 }, (_, sira) => ({ net: sira + 0.5 }))
  );
  assert.deepEqual(netEtiketleri, [0, 9.75, 19.5]);
  assert.ok(y(0) > y(9.75) && y(9.75) > y(19.5));
  assert.equal(tarihEtiketleri.length, 6);
  assert.equal(tarihEtiketleri[0], 0);
  assert.equal(tarihEtiketleri.at(-1), 19);
  assert.ok(tarihEtiketleri.slice(1).every((sira, i) => x(sira) - x(tarihEtiketleri[i]) >= 66));
  assert.deepEqual(grafikEksenleri([{ net: -4 }, { net: -1 }]).netEtiketleri, [-4, 0, -2, -1]);
  assert.deepEqual(grafikEksenleri([{ net: 0 }]).tarihEtiketleri, [0]);
});

test('Toplam net, aynı türdeki denemelerde girilen testlerin net toplamıdır', () => {
  const denemeler = ornekDenemeler();
  const { toplamlar, trendler } = analizEt(denemeler);
  const ilk = denemeler.map(kayit => kayit).sort((a, b) => a.tarih.localeCompare(b.tarih))[0];
  const beklenen = Object.keys(ilk.testler).reduce((toplam, ad) => toplam + trendler[ad].seri[0].net, 0);
  assert.equal(toplamlar['TYT toplam'].seri[0].net, beklenen);
  assert.equal(toplamlar['TYT toplam'].seri.length, denemeler.filter(kayit => kayit.tur === 'TYT').length);
  assert.equal(toplamlar['AYT-SAY toplam'], undefined);
  const ayt = { tarih: '2026-12-01', ad: 'AYT 1', tur: 'AYT-SAY', hatalar: [],
    testler: { 'AYT Matematik': { dogru: 20, yanlis: 8, bos: 12 }, 'AYT Fizik': { dogru: 6, yanlis: 4, bos: 4 } } };
  assert.equal(analizEt([...denemeler, ayt]).toplamlar['AYT-SAY toplam'].seri[0].net, 18 + 5);
  assert.deepEqual(analizEt([{ ...ayt, testler: {} }]).toplamlar, {});
});
