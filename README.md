# YKS Deneme Analizi

TYT ve AYT deneme sonuçlarını bir araya getirir, net değişimini ve tekrar eden hataları gösterir, haftalık çalışma planı hazırlar. Kurulum, sunucu hesabı veya API anahtarı gerekmez.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/yks-deneme-analizi/)

## Üç kullanım yolu

1. **Çevrimdışı analiz.** Deneme sonuçlarınızı ve isterseniz konu hatalarını girin. Net grafiğine, en öncelikli sekiz konuya ve yazdırılabilir haftalık plana bakın. Dört kurgusal deneme ile aracı deneyebilirsiniz. Sayfa bir kez açılıp çevrimdışı önbellek hazırlandıktan sonra internet bağlantısı olmadan çalışır.
2. **Claude’da aç.** Son sekiz deneme, konu hataları ve güncel plan özeti bir JSON istemi olarak panoya kopyalanır. Açılan sohbete istemi kendiniz yapıştırın. Panoya erişim başarısız olursa seçilebilir istem ekranda kalır.
3. **Claude’un yanıtını yapıştır.** Yanıtı araca geri yapıştırıp doğrulayın. Araç geçersiz test-konu çiftlerini, günleri ve doğrulanamayan alıntıları eler, atlanan öğe sayısını gösterir.

## Gizlilik

Kayıtlar varsayılan olarak açık sayfada tutulur. Saklama kutusu onaylanırsa denemeler tarayıcının localStorage alanına yazılır. İşareti kaldırmak tarayıcıdaki kopyayı siler ve açık sayfadaki kayıtları tutar. **Verilerimi sil** iki kopyayı da temizler. JSON dosyasıyla yedek alabilir ve dosyadaki kayıtları mevcut listeye ekleyebilirsiniz. Toplam sınır 200 denemedir. Claude, istemi kendi hesabınızla sohbete yapıştırdığınızda veriyi alır.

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

- Deneme formu seçilen türün testlerini gösterir. Yalnızca çözdüğünüz testleri kaydedebilirsiniz. AYT-SÖZ formunda Felsefe grubu ve isteğe bağlı Din testi birlikte görünür. 80 soruluk YDT bu MVP’nin kapsamı dışındadır. Eski AYT-DİL kayıtları içe aktarılamaz.
- Net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Soru sayılarını kullandığınız yılın **ÖSYM kılavuzundan doğrulayın**. [ÖSYM YKS kılavuzu](https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu)
- Varsayılan sınav tarihi 19 Haziran 2027 (TYT). [ÖSYM 2027 takvimi](https://www.osym.gov.tr/Sayfa/SinavTakvimi/tr-TR)
- Tablonun ve grafiğin başında her deneme türü için toplam net (ör. **TYT toplam**) yer alır. Bu değer o denemede girdiğiniz testlerin netlerinin toplamıdır; çözmediğiniz testler toplama girmez.
- Net trendi her testin son üç kaydını o testin daha eski kayıtlarıyla karşılaştırır. Konu önceliği işlenen hata adedine, nedenine ve denemenin yakınlığına dayanır. En yeni üç denemenin katsayıları sırasıyla 1,5, 1,3 ve 1,1, eskilerin katsayısı 1’dir.
- Plan bugünden başlayarak sınavdan önceki en fazla yedi güne görev dağıtır. Etkinlikler bütçeye sığdığında eklenir. Görev süreleri yaklaşık değerlerdir.
- Kısa konu listeleri hızlı kayıt içindir. Denemelerin güçlüğü ve gerçek sınavın aday dağılımı değiştiğinden deneme netlerinden puan veya sıralama tahmini yapmak yanıltıcı olur.

## Gerekli bilgiler

Yok.
