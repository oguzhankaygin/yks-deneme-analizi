import { KONULAR } from './konular.js';

export const TESTLER = Object.freeze({
  'TYT Türkçe': 40, 'TYT Sosyal': 20, 'TYT Matematik': 40, 'TYT Fen': 20,
  'AYT Matematik': 40, 'AYT Fizik': 14, 'AYT Kimya': 13, 'AYT Biyoloji': 13,
  'AYT Edebiyat': 24, 'AYT Tarih-1': 10, 'AYT Coğrafya-1': 6,
  'AYT Tarih-2': 11, 'AYT Coğrafya-2': 11, 'AYT Felsefe grubu': 12, 'AYT Din': 6,
});
const TUR_TESTLERI = {
  TYT: ['TYT Türkçe', 'TYT Sosyal', 'TYT Matematik', 'TYT Fen'],
  'AYT-SAY': ['AYT Matematik', 'AYT Fizik', 'AYT Kimya', 'AYT Biyoloji'],
  'AYT-EA': ['AYT Matematik', 'AYT Edebiyat', 'AYT Tarih-1', 'AYT Coğrafya-1'],
  'AYT-SÖZ': ['AYT Edebiyat', 'AYT Tarih-1', 'AYT Coğrafya-1', 'AYT Tarih-2', 'AYT Coğrafya-2', 'AYT Felsefe grubu', 'AYT Din'],
};
export const TURLER = Object.keys(TUR_TESTLERI);
export const metniNormalizeEt = deger => typeof deger === 'string' ? deger.normalize('NFC') : deger;
export const NEDENLER = {
  'bilgi eksiği': { agirlik: 1, dakika: 60, etkinlik: 'Konu anlatımı + 20 soru' },
  'işlem/dikkat hatası': { agirlik: 0.6, dakika: 40, etkinlik: '30 dk süreli karışık soru + kontrol listesi' },
  'süre yetmedi': { agirlik: 0.4, dakika: 30, etkinlik: 'Süreli mini deneme' },
  'soruyu yanlış okuma': { agirlik: 0.6, dakika: 20, etkinlik: 'Soru kökü işaretleme alıştırması' },
  'tahmin': { agirlik: 0.5, dakika: 25, etkinlik: 'Seçenek eleme ve cevap gerekçelendirme' },
};
export const AZAMI_DENEME = 200;
export const AZAMI_JSON = 10_000_000;
export const ADET_ALANLARI = ['dogru', 'yanlis', 'bos'];

export const net = ({ dogru, yanlis }) => dogru - yanlis / 4;

export function tarihGecerli(tarih) {
  return typeof tarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tarih)
    && !Number.isNaN(Date.parse(tarih)) && new Date(tarih).toISOString().slice(0, 10) === tarih;
}

export function turTestleri(tur) {
  const ad = metniNormalizeEt(tur);
  return Object.hasOwn(TUR_TESTLERI, ad) ? [...TUR_TESTLERI[ad]] : [];
}

function nesne(deger) {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger);
}

export function denemeDogrula(kayit) {
  const tur = metniNormalizeEt(kayit?.tur);
  const ad = metniNormalizeEt(kayit?.ad);
  if (tur === 'AYT-DİL') throw new Error('Eski AYT-DİL kaydı içe aktarılamaz. 80 soruluk YDT bu uygulamanın kapsamı dışındadır.');
  if (!nesne(kayit) || !tarihGecerli(kayit.tarih) || !TURLER.includes(tur)
      || typeof ad !== 'string' || !ad.trim() || ad.length > 120
      || !nesne(kayit.testler)) throw new Error('Deneme tarihi, adı, türü veya test alanı geçersiz.');
  const testler = Object.entries(kayit.testler);
  const izinli = turTestleri(tur);
  if (!testler.length) throw new Error('En az bir test sonucu girin.');
  const sonuc = {};
  for (const [hamTest, puan] of testler) {
    const test = metniNormalizeEt(hamTest);
    if (!izinli.includes(test) || !nesne(puan) || Object.hasOwn(sonuc, test)) throw new Error('Deneme türüyle uyumsuz test sonucu.');
    const adetler = ADET_ALANLARI.map(alan => puan[alan]);
    if (adetler.some(adet => !Number.isSafeInteger(adet) || adet < 0)) {
      throw new Error(`${test}: Doğru, yanlış ve boş için negatif olmayan tam sayı girin.`);
    }
    const [dogru, yanlis, bos] = adetler;
    if (dogru + yanlis + bos > TESTLER[test]) throw new Error(`${test}: Toplam ${TESTLER[test]} soruyu aşamaz.`);
    sonuc[test] = { dogru, yanlis, bos };
  }
  if (!Array.isArray(kayit.hatalar) || kayit.hatalar.length > 160) throw new Error('Konu hata listesi geçersiz.');
  const testHatalari = {};
  const hatalar = kayit.hatalar.map(hata => {
    const test = metniNormalizeEt(hata?.test);
    const konu = metniNormalizeEt(hata?.konu);
    const neden = metniNormalizeEt(hata?.neden);
    if (!nesne(hata) || typeof test !== 'string' || !Object.hasOwn(sonuc, test)
        || !KONULAR[test].includes(konu) || typeof neden !== 'string'
        || !Object.hasOwn(NEDENLER, neden) || !Number.isSafeInteger(hata.adet) || hata.adet < 1) {
      throw new Error('Konu, hata nedeni veya hata adedi geçersiz.');
    }
    const { adet } = hata;
    testHatalari[test] = (testHatalari[test] ?? 0) + adet;
    if (testHatalari[test] > sonuc[test].yanlis + sonuc[test].bos) {
      throw new Error(`${test}: Konu hataları yanlış ve boş toplamını aşamaz.`);
    }
    return { test, konu, neden, adet };
  });
  return { tarih: kayit.tarih, ad: ad.trim(), tur, testler: sonuc, hatalar };
}

export function yedekOku(metin) {
  if (typeof metin !== 'string' || metin.length > AZAMI_JSON) throw new Error('JSON dosyası çok büyük.');
  let veri;
  try { veri = JSON.parse(metin); } catch { throw new Error('Dosya geçerli JSON içermiyor.'); }
  if (veri?.surum !== 1 || !Array.isArray(veri.denemeler) || veri.denemeler.length > AZAMI_DENEME) {
    throw new Error('Sürüm 1 biçiminde en fazla 200 deneme içeren bir dosya seçin.');
  }
  return { denemeler: veri.denemeler.map(denemeDogrula), takip: veri.takip };
}

export function iceAktar(metin) {
  return yedekOku(metin).denemeler;
}

export function disaAktar(denemeler, takip) {
  return JSON.stringify({ surum: 1, denemeler, takip }, null, 2);
}
