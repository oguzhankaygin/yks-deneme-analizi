import test from 'node:test';
import assert from 'node:assert/strict';
import { net, TESTLER, TURLER, AZAMI_JSON, turTestleri, denemeDogrula, iceAktar, disaAktar } from '../docs/lib/yks.js';
import { KONULAR } from '../docs/lib/konular.js';
import { ornekDenemeler } from '../docs/lib/ornek.js';

test('Net hesabı dörtte bir kesintiyi, küsuratı ve negatif sınırı korur', () => {
  assert.equal(net({ dogru: 20, yanlis: 3 }), 19.25);
  assert.equal(net({ dogru: 40, yanlis: 0 }), 40);
  assert.equal(net({ dogru: 0, yanlis: 40 }), -10);
  assert.equal(net({ dogru: 0, yanlis: 0 }), 0);
});

test('Her testin konu listesi vardır ve tür oturum sınırlarını korur', () => {
  assert.deepEqual(Object.keys(KONULAR), Object.keys(TESTLER));
  assert.equal(turTestleri('TYT').length, 4);
  assert.deepEqual(TURLER, ['TYT', 'AYT-SAY', 'AYT-EA', 'AYT-SÖZ']);
  const alanlar = {
    'AYT-SAY': ['Matematik', 'Fizik', 'Kimya', 'Biyoloji'],
    'AYT-EA': ['Matematik', 'Edebiyat', 'Tarih-1', 'Coğrafya-1'],
    'AYT-SÖZ': ['Edebiyat', 'Tarih-1', 'Coğrafya-1', 'Tarih-2', 'Coğrafya-2', 'Felsefe grubu', 'Din'],
  };
  const [kayit] = ornekDenemeler();
  const puan = { dogru: 1, yanlis: 0, bos: 0 };
  for (const [tur, alan] of Object.entries(alanlar)) {
    const beklenen = alan.map(test => 'AYT ' + test);
    assert.deepEqual(turTestleri(tur), beklenen);
    for (const test of Object.keys(TESTLER)) {
      const aday = { ...kayit, tur, testler: { [test]: puan }, hatalar: [] };
      if (beklenen.includes(test)) assert.deepEqual(denemeDogrula(aday), aday);
      else assert.throws(() => denemeDogrula(aday), /uyumsuz/);
    }
  }
  assert.deepEqual(turTestleri('AYT-DİL'), []);
  assert.throws(() => iceAktar(disaAktar([{ ...kayit, tur: 'AYT-DİL' }])), /AYT-DİL.*80 soruluk YDT/);
});

test('Deneme doğrulama tam, kısmi ve sıfır kayıtları kabul eder, taşmayı reddeder', () => {
  const [kayit] = ornekDenemeler();
  const olustur = (dogru, yanlis, bos) => ({
    ...kayit, hatalar: [], testler: { 'TYT Türkçe': { dogru, yanlis, bos } },
  });
  for (const degerler of [[40, 0, 0], [2, 3, 4], [0, 0, 0]]) {
    const gecerli = olustur(...degerler);
    assert.deepEqual(denemeDogrula(gecerli), gecerli);
  }
  for (const degerler of [[40, 1, 0], [-1, 1, 0], [1.5, 1, 0], ['1', 1, 0]]) {
    assert.throws(() => denemeDogrula(olustur(...degerler)));
  }
  assert.throws(() => denemeDogrula({ ...kayit, tarih: '2026-02-30' }), /tarihi/);
  assert.throws(() => denemeDogrula({ ...kayit, tur: 'AYT-SAY' }), /uyumsuz/);
});

test('Konu adetleri birikimli doğrulanır ve testle uyumlu olmalıdır', () => {
  const [kayit] = ornekDenemeler();
  const [hata] = kayit.hatalar;
  assert.deepEqual(denemeDogrula(kayit), kayit);
  for (const alan of ['test', 'neden']) {
    assert.throws(() => denemeDogrula({ ...kayit, hatalar: [{ ...hata, [alan]: [hata[alan]] }] }), /geçersiz/);
  }
  assert.throws(() => denemeDogrula({ ...kayit, hatalar: [{ ...hata, konu: 'İntegral' }] }), /geçersiz/);
  assert.throws(() => denemeDogrula({ ...kayit, hatalar: [{ ...hata, neden: 'toString' }] }), /geçersiz/);
  assert.throws(() => denemeDogrula({ ...kayit, hatalar: [{ ...hata, adet: 12 }, { ...hata, adet: 12 }] }), /aşamaz/);
});

test('JSON içe aktarma geçerli yedeği kabul eder, biçim, şema ve adet hatalarını reddeder', () => {
  const kayitlar = ornekDenemeler();
  assert.deepEqual(iceAktar(disaAktar(kayitlar)), kayitlar);
  assert.deepEqual(iceAktar(disaAktar(Array(200).fill(kayitlar[0]))).length, 200);
  for (const metin of ['{', '[]', 'null', '{"surum":2,"denemeler":[]}', '{"surum":1,"denemeler":[null]}',
    disaAktar(Array(201).fill(kayitlar[0])), ' '.repeat(AZAMI_JSON + 1)]) {
    assert.throws(() => iceAktar(metin));
  }
});

test('Form ve JSON içe aktarma ayrık Türkçe karakterleri NFC olarak doğrular ve saklar', () => {
  const kayit = {
    tarih: '2027-06-01', ad: 'Çağrı', tur: 'AYT-SÖZ',
    testler: { 'AYT Coğrafya-2': { dogru: 0, yanlis: 1, bos: 0 } },
    hatalar: [{ test: 'AYT Coğrafya-2', konu: KONULAR['AYT Coğrafya-2'][0], neden: 'bilgi eksiği', adet: 1 }],
  };
  const json = disaAktar([kayit]).normalize('NFD');
  assert.deepEqual(denemeDogrula(JSON.parse(json).denemeler[0]), kayit);
  assert.deepEqual(iceAktar(json), [kayit]);
  assert.deepEqual(iceAktar(json.replaceAll('\u0306', '\\u0306')), [kayit]);
});
