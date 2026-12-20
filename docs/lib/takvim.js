import { TAKIP_KONULARI, SIKLIK } from './konular.js';
import { turTestleri, tarihGecerli, yedekOku } from './yks.js';
import { SINAV_TARIHI, butceDakikasi } from './plan.js';

export const ALANLAR = ['SAY', 'EA', 'SÖZ', 'DİL'];
export const DURUMLAR = ['Başlanmadı', 'Çalışılıyor', 'Bitti', 'Tekrar gerekli'];
export const dersler = alan => [...turTestleri('TYT'), ...(alan === 'DİL' ? ['YDT'] : turTestleri('AYT-' + alan))];
const ad = konu => konu.normalize().toLocaleLowerCase('tr');
const siklik = new Map([...SIKLIK].map(([konu, deger]) => [ad(konu), deger]));
export const anahtar = ({ test, konu }) => JSON.stringify([test, ad(konu)]);
export const konuGecerli = konu => typeof konu === 'string' && konu.length <= 100
  && /[^\s\p{Cf}]/u.test(konu) && !/[\p{Cc}\p{Cs}\u2028\u2029]/u.test(konu);
export const yeniKonu = (test, konu) => ({ test, konu, durum: DURUMLAR[0], guven: null });

export function yeniTakip() {
  return {
    alan: 'SAY', sinav: SINAV_TARIHI, saat: 6,
    konular: Object.entries(TAKIP_KONULARI).flatMap(([test, liste]) => liste.map(konu => yeniKonu(test, konu))),
  };
}

function ayarlarGecerli({ alan, sinav, saat }) {
  return ALANLAR.includes(alan) && tarihGecerli(sinav) && Number.isFinite(saat) && saat >= 0 && saat <= 168;
}

export function takipOku(metin) {
  const { denemeler, takip } = yedekOku(metin);
  if (typeof takip?.alan === 'string') takip.alan = takip.alan.normalize();
  if (takip === undefined) return { denemeler };
  if (!takip || !ayarlarGecerli(takip) || !Array.isArray(takip.konular) || takip.konular.length > 500) {
    throw new Error('Konu takibi ayarları geçersiz.');
  }
  const gorulen = new Set();
  const konular = takip.konular.map(k => {
    if (typeof k?.test === 'string') k.test = k.test.normalize();
    if (typeof k?.durum === 'string') k.durum = k.durum.normalize();
    if (typeof k?.konu === 'string') k.konu = k.konu.normalize();
    if (!k || typeof k.test !== 'string' || !Object.hasOwn(TAKIP_KONULARI, k.test)
        || !konuGecerli(k.konu)
        || !DURUMLAR.includes(k.durum) || ![null, 1, 2, 3].includes(k.guven)) throw new Error('Konu kaydı geçersiz.');
    const satir = { ...yeniKonu(k.test, k.konu.trim()), durum: k.durum, guven: k.guven };
    if (gorulen.has(anahtar(satir))) throw new Error('Aynı konu iki kez eklenmiş.');
    gorulen.add(anahtar(satir));
    return satir;
  });
  const { alan, sinav, saat } = takip;
  return { denemeler, takip: { alan, sinav, saat, konular } };
}

const GUN = 86400000;
const tarih = ms => new Date(ms).toISOString().slice(0, 10);
export const saatYaz = dakika => Number((dakika / 60).toFixed(2));

export function takvimUret(takip, konuOzeti, bugun) {
  if (!ayarlarGecerli(takip) || !tarihGecerli(bugun)) throw new Error('Alan, tarih ve saat bütçesini kontrol edin.');
  const son = Date.parse(takip.sinav);
  const bas = Date.parse(bugun);
  if (son <= bas || son - bas > 3660 * GUN) throw new Error('Önümüzdeki 10 yıl içinde bir sınav tarihi seçin.');
  const testler = dersler(takip.alan);
  const hatalar = new Map(konuOzeti.map(k => [anahtar(k), k]));
  const liste = takip.konular.filter(k => testler.includes(k.test));
  const puan = k => (siklik.get(ad(k.konu)) ?? 1) * (1 + (hatalar.get(anahtar(k))?.puan ?? 0));
  const kalan = liste.filter(k => k.durum !== 'Bitti').sort((a, b) => puan(b) - puan(a));
  const haftalar = [];
  const tekrarBas = son - 28 * GUN;
  for (let t = bas; t < son;) {
    const tekrar = t >= tekrarBas;
    const bitis = Math.min(t + 7 * GUN, tekrar ? son : tekrarBas);
    const dakika = butceDakikasi(takip.saat, (bitis - t) / GUN);
    haftalar.push({ bas: tarih(t), son: tarih(bitis - GUN), tekrar, dakika, konular: [] });
    t = bitis;
  }
  // Bir konu için 60 dakika. Kısa haftalarda çalışma iki haftaya bölünebilir.
  const normal = haftalar.filter(h => !h.tekrar);
  const kapasite = normal.reduce((n, h) => n + h.dakika, 0);
  const eksik = Math.max(0, kalan.length * 60 - kapasite);
  const kaydirilan = Math.ceil(eksik / 60);
  let islenen = 0;
  function dagit(grup, hedef) {
    const paylar = grup.map(h => h.tekrar ? Math.floor(h.dakika / 2) : h.dakika);
    const toplam = paylar.reduce((a, b) => a + b, 0);
    const tamBlok = islenen % 60 === 0 && hedef % 60 === 0;
    const tamSaat = paylar.reduce((n, p) => n + Math.floor(p / 60), 0);
    let biriken = 0;
    let ayrilan = 0;
    for (const [j, h] of grup.entries()) {
      biriken += tamBlok && tamSaat * 60 >= hedef ? Math.floor(paylar[j] / 60) : paylar[j];
      const limit = !hedef ? 0 : tamBlok && tamSaat * 60 >= hedef
        ? 60 * Math.ceil(hedef / 60 * biriken / tamSaat) : Math.round(hedef * biriken / toplam);
      while (ayrilan < limit) {
        const dk = Math.min(limit - ayrilan, 60 - islenen % 60);
        const k = kalan[Math.floor(islenen / 60)];
        h.konular.push(`${k.test} · ${k.konu} (${dk} dk)`);
        ayrilan += dk;
        islenen += dk;
      }
      if (!h.dakika) h.konular.push('Bütçe yok');
      else if (h.tekrar || !h.konular.length) h.konular.push('Genel tekrar + deneme');
    }
  }
  const tekrar = haftalar.filter(h => h.tekrar);
  const ekSure = tekrar.reduce((n, h) => n + Math.floor(h.dakika / 2), 0);
  // Yalnızca tamamlanabilecek konulara başla, yarım konuyu tekrar döneminde sürdür.
  const adet = Math.min(kalan.length, Math.floor((kapasite + ekSure) / 60));
  dagit(normal, Math.min(kapasite, adet * 60));
  dagit(tekrar, adet * 60 - islenen);
  const disarida = kalan.slice(adet).map(k => k.test + ' · ' + k.konu);
  const tasinan = kaydirilan - disarida.length;
  const uyari = eksik ? [
    `Bütçe ${saatYaz(eksik)} saat eksik.`,
    tasinan ? `Plana sığan en düşük öncelikli ${tasinan} konu kısmen veya tamamen tekrar haftalarına kaydırıldı.` : '',
    disarida.length ? `${disarida.length} konu plana sığmadı.` : '',
  ].filter(Boolean).join(' ') : '';
  const durumlar = Object.fromEntries(DURUMLAR.map(d => [d, liste.filter(k => k.durum === d).length]));
  const ozet = { alan: takip.alan, sinav: takip.sinav, saat: takip.saat, durumlar, hafta: haftalar.length, ilkHafta: haftalar[0].konular.slice(0, 5), uyari };
  return { haftalar, disarida, uyari, ozet };
}

export function planMetni({ haftalar, uyari, disarida, ozet }, csv) {
  const satirlar = [['Hafta', 'Tarih aralığı', 'Konular (temsilî)', 'Saat']];
  haftalar.forEach((h, i) => satirlar.push([i + 1, h.bas + ' – ' + h.son, h.konular.join(' / '), saatYaz(h.dakika)]));
  if (uyari) satirlar.push(['Uyarı', '', uyari + ' ' + disarida.join(', '), '']);
  if (csv) return '\uFEFF' + satirlar.map(s => s.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
  satirlar.splice(1, 0, ['---', '---', '---', '---']);
  return '# ' + ozet.alan + ' çalışma planı\n\n' + satirlar.map(s => '| ' + s.map(v =>
    String(v).replace(/[\\|`*_<>[\]!]/g, '\\$&')).join(' | ') + ' |').join('\n');
}
