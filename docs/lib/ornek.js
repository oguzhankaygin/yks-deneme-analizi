import { TESTLER } from './yks.js';

export function ornekDenemeler() {
  return [0, 1, 2, 3].map(sira => {
    const testler = {};
    for (const [test, dogru, yanlis] of [
      ['TYT Türkçe', 25 + sira, 8 - sira], ['TYT Sosyal', 12 + sira, 5],
      ['TYT Matematik', 17 + sira * 2, 9 - sira], ['TYT Fen', 9 + sira, 5],
    ]) {
      testler[test] = { dogru, yanlis, bos: TESTLER[test] - dogru - yanlis };
    }
    return {
      tarih: `2026-11-${String(5 + sira * 7).padStart(2, '0')}`,
      ad: `Kurgusal deneme ${sira + 1}`, tur: 'TYT', testler,
      hatalar: [
        { test: 'TYT Matematik', konu: 'Problemler', neden: 'bilgi eksiği', adet: sira === 3 ? 1 : 2 },
        { test: 'TYT Matematik', konu: 'Üçgenler', neden: 'süre yetmedi', adet: 2 },
        { test: 'TYT Türkçe', konu: 'Paragraf', neden: 'soruyu yanlış okuma', adet: 2 },
        { test: 'TYT Fen', konu: 'Elektrik', neden: 'işlem/dikkat hatası', adet: 1 },
        { test: 'TYT Sosyal', konu: 'Harita bilgisi', neden: 'tahmin', adet: 1 },
      ],
    };
  });
}
