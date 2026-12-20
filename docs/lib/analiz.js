import { net, NEDENLER, TESTLER, TURLER } from './yks.js';

export function tariheGore(denemeler) {
  return [...denemeler].sort((a, b) => a.tarih.localeCompare(b.tarih));
}

function ortalama(seriler) {
  return seriler.length ? seriler.reduce((toplam, satir) => toplam + satir.net, 0) / seriler.length : null;
}

function trendOzeti(seri) {
  const son = ortalama(seri.slice(-3));
  const onceki = ortalama(seri.slice(0, -3));
  return { seri, son, onceki, fark: onceki === null ? null : son - onceki };
}

export function analizEt(denemeler) {
  const sirali = tariheGore(denemeler);
  const trendler = {};
  for (const test of Object.keys(TESTLER)) {
    const seri = sirali.filter(kayit => kayit.testler[test]).map(kayit => ({
      tarih: kayit.tarih, ad: kayit.ad, net: net(kayit.testler[test]),
    }));
    if (!seri.length) continue;
    trendler[test] = trendOzeti(seri);
  }

  // Öğrencinin takip ettiği asıl sayı: aynı türdeki denemede girilen testlerin net toplamı.
  const toplamlar = {};
  for (const tur of TURLER) {
    const seri = sirali.filter(kayit => kayit.tur === tur && Object.keys(kayit.testler).length).map(kayit => ({
      tarih: kayit.tarih, ad: kayit.ad,
      net: Object.values(kayit.testler).reduce((toplam, puan) => toplam + net(puan), 0),
    }));
    if (seri.length) toplamlar[`${tur} toplam`] = trendOzeti(seri);
  }

  const dagilim = Object.fromEntries(Object.keys(NEDENLER).map(neden => [neden, 0]));
  const konular = new Map();
  sirali.reverse().forEach((kayit, sira) => {
    const gorulen = new Set();
    const yakinlik = sira < 3 ? [1.5, 1.3, 1.1][sira] : 1;
    for (const { test, konu, neden, adet } of kayit.hatalar) {
      const anahtar = JSON.stringify([test, konu]);
      const ozet = konular.get(anahtar) ?? { test, konu, toplam: 0, sonUc: 0, puan: 0, nedenler: {} };
      if (!gorulen.has(anahtar)) ozet.denemeSayisi = (ozet.denemeSayisi ?? 0) + 1;
      gorulen.add(anahtar);
      dagilim[neden] += adet;
      ozet.toplam += adet;
      if (sira < 3) ozet.sonUc += adet;
      ozet.puan += adet * NEDENLER[neden].agirlik * yakinlik;
      ozet.nedenler[neden] = (ozet.nedenler[neden] ?? 0) + adet;
      konular.set(anahtar, ozet);
    }
  });
  const konuOzeti = [...konular.values()].map(ozet => {
    const [neden, adet] = Object.keys(NEDENLER).map(neden => [neden, ozet.nedenler[neden] ?? 0])
      .reduce((enSik, aday) => aday[1] > enSik[1] ? aday : enSik);
    const aciklama = `Son 3 denemede ${ozet.sonUc} hata, toplam ${ozet.toplam}. En sık neden ${neden} (${adet}). ${NEDENLER[neden].etkinlik}.`;
    return { ...ozet, puan: Math.round(ozet.puan * 100) / 100, neden, aciklama };
  }).sort((a, b) => b.puan - a.puan || b.sonUc - a.sonUc || a.konu.localeCompare(b.konu, 'tr') || a.test.localeCompare(b.test, 'tr'));

  return { trendler, toplamlar, dagilim, konuOzeti, oncelikler: konuOzeti.slice(0, 8) };
}

export function grafikEksenleri(seri) {
  const netler = seri.map(oge => oge.net);
  const alt = Math.min(0, ...netler);
  const enYuksek = Math.max(...netler);
  const ust = Math.max(0, enYuksek) || (alt === 0 ? 1 : 0);
  const orta = (ust >= -alt ? ust : alt) / 2;
  const x = sira => seri.length === 1 ? 285 : 54 + 462 * sira / (seri.length - 1);
  const y = net => 154 - 128 * (net - alt) / (ust - alt);
  const tarihEtiketleri = [0];
  for (let adet = Math.min(6, seri.length); adet > 1; adet--) {
    const siralar = Array.from({ length: adet }, (_, i) => Math.round(i * (seri.length - 1) / (adet - 1)));
    if (siralar.some((sira, i) => i > 0 && x(sira) - x(siralar[i - 1]) < 66)) continue;
    tarihEtiketleri.splice(0, 1, ...siralar);
    break;
  }
  const netEtiketleri = [...new Set([alt, 0, orta, enYuksek < 0 ? enYuksek : ust])];
  return { x, y, netEtiketleri, tarihEtiketleri };
}
