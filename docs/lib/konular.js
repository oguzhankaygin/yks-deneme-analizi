export const KONULAR = {
  'TYT Türkçe': ['Sözcükte anlam', 'Cümlede anlam', 'Paragraf', 'Ses bilgisi', 'Sözcük türleri', 'Cümlenin ögeleri', 'Fiilimsiler', 'Yazım kuralları', 'Noktalama', 'Anlatım bozukluğu'],
  'TYT Sosyal': ['İlk Çağ uygarlıkları', 'Türk-İslam tarihi', 'Osmanlı tarihi', 'Millî Mücadele ve Atatürkçülük', 'Harita bilgisi', 'İklim ve yer şekilleri', 'Nüfus ve göç', 'Felsefenin temel alanları', 'İnanç ve ibadet', 'Din ve ahlak'],
  'TYT Matematik': ['Temel kavramlar ve sayılar', 'Bölünebilme ve EBOB-EKOK', 'Rasyonel sayılar', 'Üslü ve köklü ifadeler', 'Denklemler ve eşitsizlikler', 'Oran-orantı', 'Problemler', 'Kümeler ve mantık', 'Fonksiyonlar', 'Sayma ve olasılık', 'Veri ve istatistik', 'Üçgenler', 'Dörtgenler ve çokgenler', 'Çember ve daire', 'Katı cisimler'],
  'TYT Fen': ['Madde ve özellikleri', 'Hareket ve kuvvet', 'İş ve enerji', 'Isı ve sıcaklık', 'Elektrik', 'Optik ve dalgalar', 'Atom ve periyodik sistem', 'Kimyasal türler arası etkileşimler', 'Karışımlar, asit ve bazlar', 'Canlıların ortak özellikleri', 'Hücre ve bölünmeler', 'Kalıtım ve ekoloji'],
  'AYT Matematik': ['Fonksiyonlar', 'Polinomlar', 'İkinci dereceden denklemler', 'Trigonometri', 'Logaritma', 'Diziler', 'Limit ve süreklilik', 'Türev', 'İntegral', 'Analitik geometri', 'Çember ve daire', 'Olasılık'],
  'AYT Fizik': ['Kuvvet ve hareket', 'Elektrik ve manyetizma', 'Çembersel hareket', 'Basit harmonik hareket', 'Dalga mekaniği', 'Atom fiziği ve radyoaktivite', 'Modern fizik'],
  'AYT Kimya': ['Modern atom teorisi', 'Gazlar', 'Çözeltiler', 'Tepkimelerde enerji', 'Tepkime hızı', 'Kimyasal denge', 'Elektrokimya', 'Organik kimya'],
  'AYT Biyoloji': ['İnsan fizyolojisi', 'Komünite ve popülasyon ekolojisi', 'Genden proteine', 'Canlılarda enerji dönüşümleri', 'Bitki biyolojisi', 'Canlılar ve çevre'],
  'AYT Edebiyat': ['Şiir bilgisi', 'Halk edebiyatı', 'Divan edebiyatı', 'Tanzimat edebiyatı', 'Servetifünun ve Fecriati', 'Millî Edebiyat', 'Cumhuriyet dönemi edebiyatı', 'Edebî türler'],
  'AYT Tarih-1': ['İlk Türk devletleri', 'Türk-İslam devletleri', 'Osmanlı tarihi', 'Millî Mücadele', 'Atatürk ilke ve inkılapları'],
  'AYT Coğrafya-1': ['Ekosistemler', 'Nüfus ve yerleşme', 'Ekonomik faaliyetler', 'Türkiye’nin bölgeleri', 'Küresel ticaret', 'Çevre sorunları'],
  'AYT Tarih-2': ['İlk Çağ uygarlıkları', 'Türk-İslam tarihi', 'Osmanlı tarihi', 'Millî Mücadele ve Atatürkçülük', 'Çağdaş Türk ve dünya tarihi'],
  'AYT Coğrafya-2': ['Doğal sistemler', 'Beşerî sistemler', 'Türkiye ekonomisi', 'Küresel ortam ve bölgeler', 'Çevre ve toplum'],
  'AYT Felsefe grubu': ['Felsefe', 'Psikoloji', 'Sosyoloji', 'Mantık'],
  'AYT Din': ['İnanç', 'İbadet', 'Ahlak ve değerler', 'İslam düşüncesi', 'Dinler tarihi'],
};

// YDT yalnızca konu takibinde kullanılır.
export const TAKIP_KONULARI = {
  ...KONULAR,
  YDT: ['Kelime bilgisi', 'Dil bilgisi', 'Boşluk doldurma', 'Cümle tamamlama', 'Çeviri', 'Paragraf', 'Diyalog tamamlama', 'Yakın anlam', 'Duruma uygun ifade', 'Anlam bütünlüğü'],
};

// Temsilî soru sıklığı. Diğer konuların katsayısı 1.
export const SIKLIK = new Map([
  ['Paragraf', 4], ['Problemler', 4], ['Trigonometri', 2], ['Türev', 2],
  ['İntegral', 2], ['İnsan fizyolojisi', 2], ['Organik kimya', 2],
  ['Kuvvet ve hareket', 2], ['Cumhuriyet dönemi edebiyatı', 2],
  ['Osmanlı tarihi', 2], ['Kelime bilgisi', 2], ['Çeviri', 2],
]);
