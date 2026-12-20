import { NEDENLER, metniNormalizeEt, tarihGecerli } from './yks.js';

export const SINAV_TARIHI = '2027-06-19'; // Temsilî, ÖSYM duyurusuyla güncellenmeli.
export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const GUN_MS = 86_400_000;

export function yerelTarih(an = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(an);
}

// 4,1 saat gibi değerlerin kayan nokta hatasıyla bir dakika eksilmesini önle.
export function butceDakikasi(saat, gun = 7) {
  const dakika = saat * 60 * gun / 7;
  return Math.floor(dakika + dakika * Number.EPSILON * 3);
}

export function planUret(oncelikler, saat, sinav, baslangic, ilkHafta) {
  if (!Number.isFinite(saat) || saat < 0 || saat > 168 || !tarihGecerli(sinav) || !tarihGecerli(baslangic)) {
    throw new Error('0–168 arası haftalık saat ve geçerli sınav tarihi girin.');
  }
  const bas = Date.parse(baslangic);
  const kalanGun = Math.max(0, (Date.parse(sinav) - bas) / GUN_MS);
  const gunSayisi = Math.min(7, kalanGun, ilkHafta ? (Date.parse(ilkHafta.son) - bas) / GUN_MS + 1 : 7);
  const butce = Math.min(gunSayisi * 1440, butceDakikasi(saat), ilkHafta?.dakika ?? Infinity);
  const gunler = Array.from({ length: gunSayisi }, (_, sira) => {
    const tarih = new Date(bas + sira * GUN_MS);
    return { tarih: tarih.toISOString().slice(0, 10), gun: GUNLER[(tarih.getUTCDay() + 6) % 7], dakika: 0, gorevler: [] };
  });
  const konular = new Map();
  for (const oncelik of oncelikler) {
    const test = metniNormalizeEt(oncelik.test);
    const konu = metniNormalizeEt(oncelik.konu);
    const neden = metniNormalizeEt(oncelik.neden);
    const anahtar = JSON.stringify([test, konu]);
    if (konular.has(anahtar)) continue;
    const kural = Object.hasOwn(NEDENLER, neden) ? NEDENLER[neden] : NEDENLER['bilgi eksiği'];
    konular.set(anahtar, { test, konu, ...kural, puan: 0, planlandi: false });
  }
  const sirali = [...konular.values()];
  const agirliklar = sirali.map((_, index) => sirali.length - index + Number(index === 0));
  const agirlikToplami = agirliklar.reduce((toplam, agirlik) => toplam + agirlik, 0);
  const beslikler = Math.floor(butce / 5);
  let toplam = 0;
  for (const [sira, gun] of gunler.entries()) {
    if (!sirali.length) break;
    const hedef = beslikler >= gunSayisi
      ? 5 * (Math.floor(beslikler / gunSayisi) + Number(sira < beslikler % gunSayisi))
        + (sira === beslikler % gunSayisi ? butce % 5 : 0)
      : Math.floor(butce / gunSayisi) + Number(sira < butce % gunSayisi);
    const adaylar = [...sirali];
    while (gun.dakika < hedef) {
      sirali.forEach((aday, index) => { aday.puan += agirliklar[index]; });
      const secilen = adaylar.reduce((enIyi, aday) => aday.puan > enIyi.puan ? aday : enIyi);
      adaylar.splice(adaylar.indexOf(secilen), 1);
      secilen.puan -= agirlikToplami;
      secilen.planlandi = true;
      const kalan = hedef - gun.dakika;
      const ayrilan = !gun.gorevler.length && adaylar.length && kalan >= 10 ? 5 : 0;
      const dakika = adaylar.length ? Math.min(secilen.dakika, kalan - ayrilan) : kalan;
      gun.gorevler.push({ test: secilen.test, konu: secilen.konu, etkinlik: secilen.etkinlik, dakika });
      gun.dakika += dakika;
    }
    toplam += gun.dakika;
  }
  return { gunler, butce, toplam, kalanGun, atlanan: sirali.filter(konu => !konu.planlandi).length };
}
