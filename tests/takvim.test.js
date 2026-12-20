import test from 'node:test';
import assert from 'node:assert/strict';
import { yeniTakip, yeniKonu, takvimUret, takipOku, dersler, planMetni } from '../docs/lib/takvim.js';
import { analizEt } from '../docs/lib/analiz.js';
import { disaAktar } from '../docs/lib/yks.js';
import { yerelTarih } from '../docs/lib/plan.js';
import { istemUret } from '../docs/lib/claude.js';

const bugun = '2027-01-01';
function ornek() {
  return { alan: 'EA', saat: 1, sinav: '2027-02-12', konular: [
    yeniKonu('TYT Türkçe', 'Ses bilgisi'), yeniKonu('TYT Türkçe', 'Paragraf'),
    yeniKonu('AYT Fizik', 'Modern fizik'),
  ] };
}

test('Alan ve sıklık sıralaması, sınavdan önceki tam 28 gün ve kısmi hafta', () => {
  const { haftalar } = takvimUret(ornek(), [], '2026-12-31');
  assert.equal(haftalar.length, 7);
  assert.match(haftalar[0].konular[0], /Paragraf/);
  assert.equal(haftalar[2].dakika, 8);
  assert.equal(haftalar[3].bas, '2027-01-15');
  assert.equal(haftalar.at(-1).son, '2027-02-11');
  assert.ok(haftalar.slice(-4).every(h => h.tekrar && h.konular.includes('Genel tekrar + deneme')));
  assert.doesNotMatch(JSON.stringify(haftalar), /Fizik/);
  assert.ok(dersler('DİL').includes('YDT'));
  assert.ok(dersler('SÖZ').includes('AYT Tarih-2'));
});

test('Gecikmede bitmeyenler yeniden dağıtılır, en düşük öncelik tekrara taşınır', () => {
  const veri = ornek();
  const gec = takvimUret(veri, [], '2027-01-08');
  assert.match(gec.uyari, /1 saat eksik.*1 konu/);
  assert.match(gec.haftalar[0].konular[0], /Paragraf/);
  assert.match(gec.haftalar[1].konular[0], /Ses bilgisi/);
  veri.konular[1].durum = 'Bitti';
  const yeni = takvimUret(veri, [], '2027-01-08');
  assert.equal(yeni.uyari, '');
  assert.match(yeni.haftalar[0].konular[0], /Ses bilgisi/);
  assert.doesNotMatch(JSON.stringify(yeni.haftalar), /Paragraf/);
});

test('Sıfır bütçe, geçmiş tarih ve İstanbul gün sınırı', () => {
  assert.equal(yerelTarih(new Date('2026-12-31T21:00:00Z')), bugun);
  assert.throws(() => takvimUret(ornek(), [], ornek().sinav));
  const plan = takvimUret({ ...ornek(), saat: 0 }, [], bugun);
  assert.equal(plan.disarida.length, 2);
  assert.ok(plan.haftalar.every(h => !h.dakika));
});

test('Hata puanı önceliği değiştirir, öneri farklı denemeleri sayar ve durumu değiştirmez', () => {
  const veri = ornek();
  const hata = { ...veri.konular[0], neden: 'bilgi eksiği', adet: 2 };
  const kayit = { tarih: bugun, testler: {}, hatalar: [hata, hata] };
  assert.equal(analizEt([kayit]).konuOzeti[0].denemeSayisi, 1);
  const { konuOzeti } = analizEt([kayit, kayit]);
  assert.equal(konuOzeti[0].denemeSayisi, 2);
  const { ozet } = takvimUret(veri, konuOzeti, bugun);
  assert.match(ozet.ilkHafta[0], /Ses bilgisi/);
  assert.equal(ozet.durumlar.Başlanmadı, 2);
  assert.match(istemUret([], null, ozet), /"durumlar".*"ilkHafta"/);
});

test('Eski JSON takibi değiştirmez, yeni yedek özel konuyu ve güveni korur', () => {
  assert.deepEqual(takipOku(disaAktar([])), { denemeler: [] });
  const takip = yeniTakip();
  takip.konular.pop();
  takip.konular.push({ ...yeniKonu('YDT', 'Özel'), guven: 3, durum: 'Çalışılıyor' });
  assert.deepEqual(takipOku(disaAktar([], takip)).takip, takip);
  takip.konular[0].guven = 4;
  assert.throws(() => takipOku(disaAktar([], takip)));
});

test('Markdown ve CSV özel konu adını tablo yapısını bozmadan taşır', () => {
  const veri = ornek();
  veri.konular[0].konu = 'A | "B"';
  const plan = takvimUret(veri, [], bugun);
  assert.ok(planMetni(plan, false).includes('A \\|'));
  assert.ok(planMetni(plan, true).includes('""B""'));
});

test('Normal dönemin son 30 dakikası tekrardaki 30 dakika ile birleştirilir', () => {
  const veri = { ...ornek(), saat: 0.5 };
  const plan = takvimUret(veri, [], '2027-01-08');
  assert.deepEqual(plan.disarida, ['TYT Türkçe · Ses bilgisi']);
  assert.match(plan.uyari, /1 konu kısmen.*1 konu plana sığmadı/);
  assert.equal(plan.haftalar.flatMap(h => h.konular)
    .reduce((n, k) => n + Number(k.match(/Paragraf \((\d+) dk\)/)?.[1] ?? 0), 0), 60);
  assert.doesNotMatch(takvimUret({ ...veri, saat: 0 }, [], bugun).uyari, /kaydırıldı/);
});

test('Ayrışık Türkçe yedekler ve farklı harf büyüklüğünde sıklık korunur', () => {
  const veri = { ...ornek(), alan: 'SÖZ' };
  veri.konular[1].konu = 'PARAGRAF';
  veri.konular[1].durum = 'Çalışılıyor';
  const sonuc = takipOku(disaAktar([], veri).normalize('NFD')).takip;
  assert.deepEqual(sonuc, veri);
  assert.match(takvimUret(sonuc, [], bugun).ozet.ilkHafta[0], /PARAGRAF/);
  for (const konu of ['\u200b', '\ud800', 'A\u2028B', '\u0344'.repeat(60), 'paragraf']) {
    veri.konular[0].konu = konu;
    assert.throws(() => takipOku(disaAktar([], veri)));
  }
});

test('500 konu ve uzun takvimde haftalık süre ve tekrar payı aşılmaz', () => {
  const konular = Array.from({ length: 500 }, (_, i) => yeniKonu('TYT Fen', String(i)));
  const veri = { ...ornek(), konular, sinav: '2036-12-31', saat: 1.1 };
  const plan = takvimUret(veri, [], bugun);
  let toplam = 0;
  for (const h of plan.haftalar) {
    const dakika = h.konular.reduce((n, k) => n + Number(k.match(/\((\d+) dk\)/)?.[1] ?? 0), 0);
    assert.ok(dakika <= h.dakika / (h.tekrar ? 2 : 1));
    toplam += dakika;
  }
  assert.equal(toplam, 500 * 60);
  konular.push(yeniKonu('TYT Fen', 'fazla'));
  assert.throws(() => takipOku(disaAktar([], veri)));
});

test('Ondalıklı haftalık saat tam dakikaya denk geliyorsa süre eksilmez', () => {
  const plan = takvimUret({ ...ornek(), saat: 4.1 }, [], bugun);
  assert.equal(plan.haftalar[0].dakika, 246);
});
