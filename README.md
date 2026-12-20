# YKS Deneme Analizi

TYT ve AYT deneme sonuçlarını bir araya getirir, net değişimini ve tekrar eden hataları gösterir, haftalık çalışma planı hazırlar. Kurulum, sunucu hesabı veya API anahtarı gerekmez.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/yks-deneme-analizi/)

## Üç kullanım yolu

1. **Çevrimdışı analiz.** Deneme sonuçlarınızı ve isterseniz konu hatalarını girin. Net grafiğine, en öncelikli sekiz konuya ve yazdırılabilir haftalık plana bakın. Dört kurgusal deneme ile aracı deneyebilirsiniz. Sayfa bir kez açılıp çevrimdışı önbellek hazırlandıktan sonra internet bağlantısı olmadan çalışır.
2. **Claude’da aç.** Son sekiz deneme, konu hataları ve güncel plan özeti bir JSON istemi olarak panoya kopyalanır. Açılan sohbete istemi kendiniz yapıştırın. Panoya erişim başarısız olursa seçilebilir istem ekranda kalır.
3. **Claude’un yanıtını yapıştır.** Yanıtı araca geri yapıştırıp doğrulayın. Araç geçersiz test-konu çiftlerini, günleri ve doğrulanamayan alıntıları eler, atlanan öğe sayısını gösterir.

## Konu takibi ve uyarlanır plan

**Konu takibi** bölümünde SAY, EA, SÖZ veya DİL seçin. TYT tüm alanlarda ortaktır. DİL için YDT konuları da görünür. Dersleri açın veya arayın. Konu ekleyip silebilir, durumunu ve isteğe bağlı güveninizi (1 düşük, 3 yüksek) işaretleyebilirsiniz. Özel konular takip listesinde kullanılır. Takipten silmek geçmiş deneme hatalarını değiştirmez.

Aynı derste aynı konu en az iki farklı denemede hata olarak kaydedilmişse **Tekrar gerekli** önerisini onaylayabilirsiniz. Bitmiş konular ancak durumunu değiştirirseniz yeniden plana girer. Diğer konuların önceliği temsilî soru sıklığı ile (1 + analizdeki hata puanı) çarpılarak bulunur. Güven puanı kişisel takip içindir.

**Uyarlanır çalışma planı** bölümünde haftalık saatinizi ve sınav tarihini girin. Plan her açılışta İstanbul tarihinden başlar. **Bu hafta geride kaldım** ile bitmeyenleri kalan haftalara yeniden dağıtın. Haftalar sınav gününü içermez. Kısa haftaların bütçesi gün sayısına göre azalır. Konu başına temsilî 1 saat ayrılır. Artan zamanı soru çözümünde kullanın. Haftalık hata çalışması ilk tarih aralığının bütçesini kullanır. Seçilen alanda takip edilen ve bitmemiş konular arasından hata puanı en yüksek sekizine kadar etkinlik önerir. Bu süreyi takvim bütçesine eklemeyin.

Son 28 gün genel tekrar ve deneme içindir. Bir konu iki döneme bölünebilir. Bütçe yetmezse en düşük öncelikli konular bu dönemin en fazla yarısına taşınır. Yine sığmayanlar ayrıca listelenir. Takvimi Markdown veya CSV olarak indirebilir ya da haftalık önerilerle birlikte yazdırabilirsiniz.

## Gizlilik

Kayıtlar varsayılan olarak açık sayfada tutulur. Saklama kutusu onaylanırsa denemeler, konu listesi, durumlar, güven ve plan ayarları tarayıcının localStorage alanına yazılır. İşareti kaldırmak tarayıcıdaki kopyayı siler ve açık sayfadaki kayıtları tutar. **Verilerimi sil** iki kopyayı da temizler. JSON dosyasıyla yedek alabilir ve dosyadaki kayıtları mevcut listeye ekleyebilirsiniz. Eski JSON dosyaları konu takibini değiştirmez. Yeni yedekteki takip ve ayarlar onayınızla mevcut takibin yerini alır. Sınır 200 deneme ve tüm alanlarda toplam 500 konudur. Claude, istemi kendi hesabınızla sohbete yapıştırdığınızda veriyi alır.

## Yerel çalıştırma

Python 3 ile depo kökünde aşağıdaki komutu çalıştırıp tarayıcıda `http://localhost:8000/` adresini açın.

```sh
python3 -m http.server -d docs
```

GitHub Pages için yayın dizini `docs/` olmalıdır.

## Testler

```sh
npm test
for dosya in docs/*.js docs/lib/*.js; do node --check "$dosya" || exit; done
```

## Sınırlamalar

- Deneme formu seçilen türün testlerini gösterir. Yalnızca çözdüğünüz testleri kaydedebilirsiniz. AYT-SÖZ formunda Felsefe grubu ve isteğe bağlı Din testi birlikte görünür. YDT için yalnızca konu takibi ve planlama desteklenir. Eski AYT-DİL kayıtları içe aktarılamaz.
- Net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Soru sayılarını kullandığınız yılın **ÖSYM kılavuzundan doğrulayın**. [ÖSYM YKS kılavuzu](https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu)
- Varsayılan 19 Haziran 2027 tarihi temsilîdir. [ÖSYM 2027 takvimi](https://www.osym.gov.tr/Sayfa/SinavTakvimi/tr-TR)
- Tablonun ve grafiğin başında her deneme türü için toplam net (ör. **TYT toplam**) yer alır. Bu değer o denemede girdiğiniz testlerin netlerinin toplamıdır; çözmediğiniz testler toplama girmez.
- Net trendi her testin son üç kaydını o testin daha eski kayıtlarıyla karşılaştırır. Konu önceliği işlenen hata adedine, nedenine ve denemenin yakınlığına dayanır. En yeni üç denemenin katsayıları sırasıyla 1,5, 1,3 ve 1,1, eskilerin katsayısı 1’dir.
- Haftalık hata çalışması bugünden başlayarak ilk tarih aralığına (en fazla yedi gün) görev dağıtır. Etkinlikler bütçeye sığdığında eklenir. Görev süreleri yaklaşık değerlerdir.
- Kısa konu listeleri hızlı kayıt içindir. Denemelerin güçlüğü ve gerçek sınavın aday dağılımı değiştiğinden deneme netlerinden puan veya sıralama tahmini yapmak yanıltıcı olur.

## Gerekli bilgiler

- Temsilî 2027 YKS tarihini ÖSYM açıkladığında doğrulayın ve `docs/lib/plan.js` içindeki varsayılanı güncelleyin.
- Konu listesi ve soru sıklığı ağırlıkları temsilîdir. Listeyi ÖSYM’nin 2027 kılavuzu ve MEB kazanımlarıyla karşılaştırın. `docs/lib/konular.js` içindeki ağırlıkları geçmiş soru dağılımlarıyla doğrulayın. Belirtilmeyen konuların ağırlığı 1’dir.
