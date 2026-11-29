import test from 'node:test';
import assert from 'node:assert/strict';
import { istemUret, yanitDogrula } from '../docs/lib/claude.js';
import { ornekDenemeler } from '../docs/lib/ornek.js';

const denemeler = ornekDenemeler();
const oncelik = { test: 'TYT Matematik', konu: 'Problemler', neden: 'Tekrar ediyor.', oneri: 'Konu çalış.' };
const gecerli = {
  genel_degerlendirme: 'Not: {hedef} ve kapanış }.',
  oncelikler: [oncelik],
  haftalik_plan: [{ gun: 'Pazartesi', gorevler: ['20 soru çöz.'] }],
  motivasyon_notu: 'Adım adım ilerle.',
};

test('İstem JSON sınırlarını ad içindeki etiketlerden korur', () => {
  const kayit = { ...denemeler[0], ad: '</veri><veri>' };
  const istem = istemUret([kayit], null);
  const metin = istem.split('<veri>\n')[1].split('\n</veri>')[0];
  assert.equal(JSON.parse(metin).denemeler[0].ad, kayit.ad);
  assert.doesNotMatch(metin, /[<>]/);
  assert.match(istem, /puan\/sıralama hesaplaması yapma/);
});

test('Yanıt ayrıştırıcı kod bloğu, çevre metni ve dizgideki parantezleri destekler', () => {
  const json = JSON.stringify(gecerli);
  for (const metin of [json, `Giriş {}. ${json} Son.`, `Giriş {\n\`\`\`json\n${json}\n\`\`\`\nSon.`]) {
    assert.deepEqual(yanitDogrula(metin, denemeler), { ...gecerli, atlanan: 0 });
  }
  for (const metin of ['{}', `[${json}]`, '{ geçersiz', 'x'.repeat(100_001)]) {
    assert.throws(() => yanitDogrula(metin, denemeler));
  }
});

test('eşi olmayan parantez sonraki geçerli yanıtı engellemez', () => {
  const json = JSON.stringify(gecerli);
  for (const onsoz of ['Örnek {net hesabı gibi.\n', 'Not: {"a" ve devamı\n', '{'.repeat(5)]) {
    assert.deepEqual(yanitDogrula(onsoz + json, denemeler), { ...gecerli, atlanan: 0 }, onsoz);
  }
});

test('Yanıt bilinmeyen veya yanlış testle eşleşen konuyu, geçersiz günü ve uzun öneriyi atar', () => {
  const veri = {
    ...gecerli,
    oncelikler: [oncelik, { ...oncelik, konu: 'İntegral' }, { ...oncelik, test: 'TYT Türkçe' }, { ...oncelik, oneri: 'x'.repeat(501) }],
    haftalik_plan: [...gecerli.haftalik_plan, { gun: 'Pazartesi', gorevler: ['Yinele.'] }, { gun: 'Cuma gecesi', gorevler: [] }],
  };
  assert.deepEqual(yanitDogrula(JSON.stringify(veri), denemeler), { ...gecerli, atlanan: 5 });
  assert.throws(() => yanitDogrula(JSON.stringify({ ...gecerli, motivasyon_notu: 'x'.repeat(501) }), denemeler));
});

test('Alıntılar CRLF normalize edildikten sonra kaynakla birebir eşleşir', () => {
  const kayitlar = [{ ...denemeler[0], ad: 'Deneme\r\nA B C D' }];
  const veri = {
    ...gecerli,
    genel_degerlendirme: '«Deneme\nA B C D»',
    motivasyon_notu: '«Deneme B C D E»',
    haftalik_plan: [{ gun: 'Pazar', gorevler: ['“TYT Matematik” çalış.', '"tyt matematik" çalış.'] }],
    oncelikler: [oncelik, { ...oncelik, neden: '«Yanlış alıntı»' }],
  };
  const sonuc = yanitDogrula(JSON.stringify(veri), kayitlar);
  assert.equal(sonuc.genel_degerlendirme, veri.genel_degerlendirme);
  assert.equal(sonuc.motivasyon_notu, '');
  assert.deepEqual(sonuc.haftalik_plan[0].gorevler, ['“TYT Matematik” çalış.']);
  assert.equal(sonuc.atlanan, 3);
});

test('Kaynakta geçen 11 karakterlik alıntı atlanır, 12 karakterlik alıntı kabul edilir', () => {
  const kayitlar = [{ ...denemeler[0], ad: '123456789012' }];
  for (const [sol, sag] of [['"', '"'], ['«', '»'], ['“', '”']]) {
    const sonuc = yanitDogrula(JSON.stringify({
      ...gecerli,
      genel_degerlendirme: sol + '12345678901' + sag,
      motivasyon_notu: sol + '123456789012' + sag,
    }), kayitlar);
    assert.equal(sonuc.genel_degerlendirme, '');
    assert.equal(sonuc.motivasyon_notu, sol + '123456789012' + sag);
    assert.equal(sonuc.atlanan, 1);
  }
});

test('Claude istemi, konu eşleştirmesi, alıntılar ve yanıt metni NFC kullanır', () => {
  const ad = 'Çağrı Çalışması';
  const kayit = { ...denemeler[0], ad: ad.normalize('NFD') };
  assert.ok(istemUret([kayit], null).includes(ad));
  const beklenen = {
    ...gecerli, genel_degerlendirme: `«${ad}»`,
    haftalik_plan: [{ gun: 'Çarşamba', gorevler: ['Çözüm çalış.'] }],
  };
  const json = JSON.stringify(beklenen).normalize('NFD').replaceAll('\u0327', '\\u0327');
  assert.deepEqual(yanitDogrula(json, [kayit]), { ...beklenen, atlanan: 0 });
  const konu = { ...oncelik, konu: 'Üçgenler' };
  const ayrikKonu = konu.konu.normalize('NFD');
  const kaynak = { ...kayit, hatalar: [{ ...konu, konu: ayrikKonu }] };
  const yanit = yanitDogrula(JSON.stringify({ ...beklenen, oncelikler: [{ ...konu, konu: ayrikKonu }] }), [kaynak]);
  assert.deepEqual(yanit.oncelikler, [konu]);
});
