import { TESTLER, TURLER, NEDENLER, AZAMI_DENEME, AZAMI_JSON, ADET_ALANLARI, denemeDogrula, turTestleri, iceAktar, disaAktar } from './lib/yks.js';
import { KONULAR } from './lib/konular.js';
import { analizEt, grafikEksenleri } from './lib/analiz.js';
import { SINAV_TARIHI, yerelTarih, planUret } from './lib/plan.js';
import { istemUret, yanitDogrula } from './lib/claude.js';
import { ornekDenemeler } from './lib/ornek.js';

const $ = id => document.getElementById(id);
const sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const format = deger => deger === null ? '—' : sayi.format(deger);
const depoAnahtari = 'yks-deneme-analizi-v1';
let denemeler = [];
let hatalar = [];
let duzenlenen = null;
let sonuc;
let plan;
const puanAlanlari = new Map();

function eleman(etiket, metin) {
  const oge = document.createElement(etiket);
  if (metin !== undefined) oge.textContent = metin;
  return oge;
}

function durum(id, metin, hata = false) {
  $(id).textContent = metin;
  $(id).classList.toggle('hata', hata);
}

function secenekler(secim, degerler) {
  const onceki = secim.value;
  secim.replaceChildren(...degerler.map(deger => {
    const secenek = eleman('option', deger);
    secenek.value = deger;
    return secenek;
  }));
  if (degerler.includes(onceki)) secim.value = onceki;
}

function dugme(metin, islem, etiket) {
  const dugme = eleman('button', metin);
  dugme.type = 'button';
  dugme.className = 'ikincil';
  if (etiket) dugme.setAttribute('aria-label', etiket);
  dugme.addEventListener('click', islem);
  return dugme;
}

function tablo(baslik, sutunlar, satirlar) {
  const kapsayici = eleman('div');
  kapsayici.className = 'tablo';
  const tablo = eleman('table');
  tablo.append(eleman('caption', baslik));
  const bas = tablo.createTHead().insertRow();
  for (const sutun of sutunlar) {
    const hucre = eleman('th', sutun);
    hucre.scope = 'col';
    bas.append(hucre);
  }
  const govde = tablo.createTBody();
  for (const satir of satirlar) {
    const satirOgesi = govde.insertRow();
    for (const [sira, deger] of satir.entries()) {
      const hucre = eleman(sira === 0 ? 'th' : 'td');
      if (sira === 0) hucre.scope = 'row';
      if (deger instanceof Node) hucre.append(deger);
      else hucre.textContent = deger;
      // Sayı ve tarihler dar ekranda ortadan bölünmesin ("56,2|5").
      if (typeof deger === 'number' || /^[-−]?\d[\d.,-]*$/.test(deger)) hucre.className = 'sayi';
      satirOgesi.append(hucre);
    }
  }
  kapsayici.append(tablo);
  return kapsayici;
}

function depoGuncelle() {
  try {
    if ($('onay').checked) localStorage.setItem(depoAnahtari, disaAktar(denemeler));
    else localStorage.removeItem(depoAnahtari);
    durum('veri-durum', $('onay').checked ? 'Kayıtlar bu tarayıcıda saklanıyor.' : 'Kayıtlar yalnızca açık oturumda tutuluyor.');
  } catch {
    durum('veri-durum', 'Tarayıcı deposu güncellenemedi. Kayıtlarınızı JSON olarak dışa aktarabilirsiniz.', true);
  }
}

function testAlanlariniGoster(kayit) {
  const testler = turTestleri($('tur').value);
  puanAlanlari.clear();
  $('testler').replaceChildren(...testler.map(test => {
    const satir = eleman('tr');
    const baslik = eleman('th', `${test} · ${TESTLER[test]}`);
    baslik.scope = 'row';
    satir.append(baslik);
    const alanlar = {};
    ADET_ALANLARI.forEach((alan, sira) => {
      const hucre = eleman('td');
      const girdi = eleman('input');
      girdi.type = 'number';
      girdi.min = 0;
      girdi.max = TESTLER[test];
      girdi.step = 1;
      girdi.inputMode = 'numeric';
      girdi.setAttribute('aria-label', `${test} ${['doğru', 'yanlış', 'boş'][sira]}`);
      girdi.value = kayit?.testler[test]?.[alan] ?? '';
      alanlar[alan] = girdi;
      hucre.append(girdi);
      satir.append(hucre);
    });
    puanAlanlari.set(test, alanlar);
    return satir;
  }));
  secenekler($('hata-test'), testler);
  konuSecenekleri();
}

function konuSecenekleri() {
  secenekler($('hata-konu'), KONULAR[$('hata-test').value]);
}

function hatalariGoster() {
  $('hatalar').replaceChildren(...hatalar.map((hata, sira) => {
    const satir = eleman('li');
    const metin = `${hata.test} · ${hata.konu} · ${hata.neden} × ${hata.adet}`;
    satir.append(eleman('span', metin), dugme('Kaldır', () => {
      hatalar.splice(sira, 1);
      hatalariGoster();
      $('hata-ekle').focus();
      durum('hata-durum', 'Konu hatası kaldırıldı.');
    }, `${metin} kaydını kaldır`));
    return satir;
  }));
}

function formuDoldur(kayit = null) {
  duzenlenen = kayit;
  $('tarih').value = kayit?.tarih ?? yerelTarih();
  $('ad').value = kayit?.ad ?? '';
  $('tur').value = kayit?.tur ?? 'TYT';
  $('adet').value = '1';
  hatalar = kayit?.hatalar.slice() ?? [];
  $('kaydet').textContent = kayit ? 'Değişiklikleri kaydet' : 'Denemeyi kaydet';
  $('iptal').hidden = !kayit;
  durum('form-durum', '');
  durum('hata-durum', '');
  testAlanlariniGoster(kayit);
  hatalariGoster();
}

function kayitlariGoster() {
  $('gecmis-baslik').textContent = `Kayıtlı denemeler (${denemeler.length})`;
  $('kayitlar').replaceChildren(...[...denemeler].reverse().sort((a, b) => b.tarih.localeCompare(a.tarih)).map(kayit => {
    const satir = eleman('li');
    const kimlik = `${kayit.ad} · ${kayit.tarih} · ${kayit.tur}`;
    const islemler = eleman('div');
    islemler.className = 'araclar';
    islemler.append(dugme('Düzenle', () => {
      formuDoldur(kayit);
      $('ad').focus();
    }, `${kimlik} kaydını düzenle`), dugme('Sil', () => {
      if (!window.confirm(`${kimlik} kaydı silinsin mi?`)) return;
      denemeler = denemeler.filter(oge => oge !== kayit);
      if (duzenlenen === kayit) formuDoldur();
      kayitDegisti();
      $('gecmis-baslik').focus();
      durum('kayit-durum', 'Deneme silindi.');
    }, `${kimlik} kaydını sil`));
    satir.append(eleman('span', kimlik), islemler);
    return satir;
  }));
}

function svgEleman(etiket, nitelikler, metin) {
  const oge = document.createElementNS('http://www.w3.org/2000/svg', etiket);
  for (const [ad, deger] of Object.entries(nitelikler)) oge.setAttribute(ad, deger);
  if (metin !== undefined) oge.textContent = metin;
  return oge;
}

function grafikGoster() {
  const test = $('grafik-test').value;
  const trend = sonuc.toplamlar[test] ?? sonuc.trendler[test];
  if (!trend) {
    $('grafik').replaceChildren();
    return;
  }
  const { seri } = trend;
  const { x, y, netEtiketleri, tarihEtiketleri } = grafikEksenleri(seri);
  const svg = svgEleman('svg', {
    viewBox: '0 0 550 184', role: 'img',
    'aria-label': `${test} net grafiği, ${seri.length} deneme. Değerler aşağıdaki tabloda.`,
  });
  for (const deger of netEtiketleri) {
    svg.append(
      svgEleman('line', { x1: 48, x2: 536, y1: y(deger), y2: y(deger), class: 'kilavuz' }),
      svgEleman('text', { x: 42, y: y(deger) + 4, 'text-anchor': 'end' }, format(deger)),
    );
  }
  svg.append(svgEleman('polyline', {
    points: seri.map((oge, sira) => `${x(sira)},${y(oge.net)}`).join(' '), class: 'cizgi',
  }));
  seri.forEach((oge, sira) => svg.append(svgEleman('circle', { cx: x(sira), cy: y(oge.net), r: 3, class: 'nokta' })));
  for (const sira of tarihEtiketleri) {
    svg.append(svgEleman('text', {
      x: x(sira), y: 176, 'font-size': 11,
      // Kenardaki tarihler kırpılmasın.
      'text-anchor': seri.length > 1 && sira === 0 ? 'start' : seri.length > 1 && sira === seri.length - 1 ? 'end' : 'middle',
    }, seri[sira].tarih));
  }
  $('grafik').replaceChildren(svg,
    tablo(`${test} net verileri`, ['Tarih', 'Deneme', 'Net'], seri.map(oge => [oge.tarih, oge.ad, format(oge.net)])));
}

function analizGoster() {
  const trendler = [...Object.entries(sonuc.toplamlar), ...Object.entries(sonuc.trendler)];
  $('trend').replaceChildren(trendler.length ? tablo('Toplam ve test bazında net ortalamaları', ['Test', 'Son 3', 'Önceki', 'Fark'],
    trendler.map(([test, trend]) => [test, format(trend.son), format(trend.onceki), format(trend.fark)]))
    : eleman('p', 'Net gelişimini görmek için deneme kaydedin.'));
  $('grafik-alan').hidden = !trendler.length;
  secenekler($('grafik-test'), trendler.map(([test]) => test));
  grafikGoster();
  const liste = eleman('ol');
  for (const oge of sonuc.oncelikler) {
    const satir = eleman('li');
    satir.append(eleman('strong', `${oge.test} · ${oge.konu} (${format(oge.puan)})`), eleman('p', oge.aciklama));
    liste.append(satir);
  }
  $('oncelikler').replaceChildren(liste.childElementCount ? liste : eleman('p', 'Öncelik belirlemek için konu hatası ekleyin.'));
  $('dagilim').replaceChildren(tablo('Hata nedeni dağılımı', ['Neden', 'Adet'], Object.entries(sonuc.dagilim)));
  $('konu-ozeti').replaceChildren(tablo('Konu bazında hata sayıları', ['Konu', 'Test', 'Toplam', 'Son 3', 'Öncelik puanı'],
    sonuc.konuOzeti.map(oge => [oge.konu, oge.test, oge.toplam, oge.sonUc, format(oge.puan)])));
}

function listeUret(metinler) {
  const liste = eleman('ul');
  liste.append(...metinler.map(metin => eleman('li', metin)));
  return liste;
}

function planGoster() {
  plan = null;
  $('plan-tablo').replaceChildren();
  try {
    plan = planUret(sonuc.oncelikler, $('saat').valueAsNumber, $('sinav').value, yerelTarih());
    let mesaj = `Planlanan ${plan.toplam} dk · Bütçe ${plan.butce} dk · Sınava ${plan.kalanGun} gün`;
    if (!plan.kalanGun) mesaj = 'Plan oluşturmak için ileri bir sınav tarihi girin.';
    else if (!sonuc.oncelikler.length) mesaj = 'Plan oluşturmak için konu hatası ekleyin.';
    else if (plan.atlanan) mesaj += ` · Bütçeye sığmayan konu ${plan.atlanan}`;
    durum('plan-durum', mesaj);
    if (plan.gunler.length) $('plan-tablo').append(tablo('Bugünden başlayan çalışma planı', ['Gün', 'Etkinlik', 'Dakika'],
      plan.gunler.map(gun => [
        `${gun.gun} · ${gun.tarih}`,
        gun.gorevler.length ? listeUret(gun.gorevler.map(gorev => `${gorev.test} · ${gorev.konu} · ${gorev.etkinlik} (${gorev.dakika} dk)`)) : '—',
        gun.dakika,
      ])));
  } catch (hata) {
    durum('plan-durum', hata.message, true);
  }
}

function kayitDegisti(sakla = true) {
  if (sakla) depoGuncelle();
  sonuc = analizEt(denemeler);
  kayitlariGoster();
  analizGoster();
  planGoster();
  $('istem-alan').hidden = true;
  $('claude-baglanti').hidden = true;
  $('istem').value = '';
  $('claude-sonuc').replaceChildren();
  durum('kopya-durum', '');
  durum('claude-durum', '');
}

$('tur').addEventListener('change', () => {
  const mevcut = new Map(puanAlanlari);
  testAlanlariniGoster();
  for (const [test, alanlar] of puanAlanlari) {
    if (!mevcut.has(test)) continue;
    for (const alan of ADET_ALANLARI) alanlar[alan].value = mevcut.get(test)[alan].value;
  }
  hatalar = hatalar.filter(oge => puanAlanlari.has(oge.test));
  hatalariGoster();
});
$('hata-test').addEventListener('change', konuSecenekleri);
$('hata-ekle').addEventListener('click', () => {
  const adet = $('adet').valueAsNumber;
  if (!Number.isInteger(adet) || adet < 1 || adet > TESTLER[$('hata-test').value]) {
    durum('hata-durum', 'Testin soru sayısını aşmayan pozitif tam sayı girin.', true);
    return;
  }
  hatalar.push({ test: $('hata-test').value, konu: $('hata-konu').value, neden: $('hata-neden').value, adet });
  hatalariGoster();
  durum('hata-durum', 'Konu hatası eklendi.');
});
$('deneme').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    if (!duzenlenen && denemeler.length >= AZAMI_DENEME) throw new Error('En fazla 200 deneme saklanabilir.');
    const testler = {};
    for (const [test, alanlar] of puanAlanlari) {
      if (Object.values(alanlar).every(girdi => girdi.value === '')) continue;
      testler[test] = Object.fromEntries(Object.entries(alanlar).map(([alan, girdi]) => [alan, Number(girdi.value)]));
    }
    const kayit = denemeDogrula({ tarih: $('tarih').value, ad: $('ad').value, tur: $('tur').value, testler, hatalar });
    if (duzenlenen) denemeler[denemeler.indexOf(duzenlenen)] = kayit;
    else denemeler.push(kayit);
    formuDoldur();
    kayitDegisti();
    durum('form-durum', 'Deneme kaydedildi.');
  } catch (hata) {
    durum('form-durum', hata.message, true);
  }
});
$('iptal').addEventListener('click', () => {
  formuDoldur();
  $('ad').focus();
});

function kayitEkle(yeni, mesaj) {
  if (denemeler.length + yeni.length > AZAMI_DENEME) throw new Error('Toplam deneme sayısı 200’ü aşamaz.');
  denemeler.push(...yeni);
  kayitDegisti();
  durum('kayit-durum', mesaj);
}

$('demo').addEventListener('click', () => {
  try { kayitEkle(ornekDenemeler(), '4 kurgusal deneme eklendi.'); }
  catch (hata) { durum('kayit-durum', hata.message, true); }
});
$('ice').addEventListener('change', async () => {
  const dosya = $('ice').files[0];
  $('ice').value = '';
  if (!dosya) return;
  try {
    if (dosya.size > AZAMI_JSON) throw new Error('JSON dosyası çok büyük.');
    const yeni = iceAktar(await dosya.text());
    kayitEkle(yeni, `${yeni.length} deneme içe aktarıldı.`);
  } catch (hata) { durum('kayit-durum', hata.message, true); }
});
$('disa').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([disaAktar(denemeler)], { type: 'application/json' }));
  const baglanti = eleman('a');
  baglanti.href = url;
  baglanti.download = 'yks-denemeler.json';
  document.body.append(baglanti);
  baglanti.click();
  baglanti.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  durum('kayit-durum', 'JSON indirmesi başlatıldı.');
});
$('onay').addEventListener('change', depoGuncelle);
$('sil').addEventListener('click', () => {
  if (!window.confirm('Tüm deneme kayıtları ve açık form verileri silinsin mi?')) return;
  denemeler = [];
  $('onay').checked = false;
  $('claude-yanit').value = '';
  formuDoldur();
  kayitDegisti();
  durum('kayit-durum', 'Deneme kayıtları silindi.');
});

$('grafik-test').addEventListener('change', grafikGoster);
$('plan-form').addEventListener('submit', olay => {
  olay.preventDefault();
  planGoster();
});
$('yazdir').addEventListener('click', () => {
  planGoster();
  if (plan?.gunler.length) window.print();
});

$('claude-ac').addEventListener('click', async () => {
  if (!denemeler.length) {
    durum('kopya-durum', 'İstem oluşturmak için en az bir deneme kaydedin.', true);
    return;
  }
  planGoster();
  const istem = istemUret(denemeler, plan);
  $('istem').value = istem;
  $('istem-alan').hidden = false;
  $('claude-baglanti').hidden = false;
  try {
    await navigator.clipboard.writeText(istem);
    durum('kopya-durum', 'İstem panoya kopyalandı. Claude sohbetine yapıştırabilirsiniz.');
  } catch {
    $('istem').focus();
    $('istem').select();
    durum('kopya-durum', 'Panoya erişilemedi. Seçili istemi elle kopyalayabilirsiniz.', true);
  }
  window.open('https://claude.ai/new', '_blank', 'noopener');
});
$('claude-form').addEventListener('submit', olay => {
  olay.preventDefault();
  $('claude-sonuc').replaceChildren();
  try {
    const yanit = yanitDogrula($('claude-yanit').value, denemeler);
    durum('claude-durum', `Yanıt işlendi. ${yanit.atlanan} öğe atlandı.`);
    if (yanit.genel_degerlendirme) $('claude-sonuc').append(eleman('h3', 'Genel değerlendirme'), eleman('p', yanit.genel_degerlendirme));
    if (yanit.oncelikler.length) $('claude-sonuc').append(tablo('Claude’un öncelikleri', ['Test', 'Konu', 'Neden', 'Öneri'],
      yanit.oncelikler.map(oge => [oge.test, oge.konu, oge.neden, oge.oneri])));
    if (yanit.haftalik_plan.length) $('claude-sonuc').append(tablo('Claude’un haftalık önerileri', ['Gün', 'Görevler'],
      yanit.haftalik_plan.map(oge => [oge.gun, listeUret(oge.gorevler)])));
    if (yanit.motivasyon_notu) $('claude-sonuc').append(eleman('h3', 'Motivasyon notu'), eleman('p', yanit.motivasyon_notu));
  } catch (hata) { durum('claude-durum', hata.message, true); }
});

secenekler($('tur'), TURLER);
secenekler($('hata-neden'), Object.keys(NEDENLER));
$('sinav').value = SINAV_TARIHI;
formuDoldur();
try {
  const saklanan = localStorage.getItem(depoAnahtari);
  if (saklanan !== null) {
    denemeler = iceAktar(saklanan);
    $('onay').checked = true;
    durum('veri-durum', 'Önceden bu tarayıcıda saklamayı seçtiğiniz kayıtlar yüklendi.');
  }
} catch {
  durum('veri-durum', 'Saklanan kayıtlar okunamadı.', true);
}
kayitDegisti(false);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    durum('veri-durum', 'Çevrimdışı site önbelleği hazırlanamadı.', true);
  });
}
