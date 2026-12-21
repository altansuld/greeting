export interface Occasion {
  id: string;
  label: string;
  emoji: string;
  message: string;
}

/** The first entry is the opening card: shown once at the start, never in the shuffle. */
export const OCCASIONS: readonly Occasion[] = [
  { id: 'monita', label: 'Dear Monita', emoji: '💝', message: 'Зөвхөн Хуланд зориулсан зурвасууд.\nӨдөр бүр жаргалтай инээмсэглэж байхыг хүсье.' },
  { id: 'luck', label: 'Амжилт хүсье', emoji: '🍀', message: "Хичээл зүтгэл бүр нь амжилтаар шагнагдаж, хүсэл мөрөөдөл тань бодит биелэл болохыг ерөөе" },
  { id: 'congrats', label: 'Баяр хүргэе', emoji: '🎉', message: '2026 оны 336 өдрийг амжилттай давсан байна.\nLevel 2026 давахад 29хөн өдөр үлджээ' },
  { id: 'morning', label: 'Өдрийн мэнд', emoji: '☀️', message: 'Өнөөдрийн ажил үйлс тань бүтэмжтэй, алхам бүр тань амжилттай, учрах хүн бүр тань инээмсэглэл бэлэглэсэн сайхан өдөр байгээ' },
  { id: 'thanks', label: 'Баярлалаа', emoji: '💐', message: 'Үргэлж инэээд, эрч хүч, эерэг мэдрэмж төрүүлдэгт баярлалаа' },
  { id: 'newyear', label: 'Шинэ жилийн мэнд', emoji: '✨', message: 'Ширхэглэн будрах ...\nзаза чи бусдыг мэднэдээ 😄' },
];

export interface CardTheme {
  id: string;
  label: string;
  swatch: string;
}

export const THEMES: readonly CardTheme[] = [
  { id: 'sunrise', label: 'Sunrise', swatch: 'linear-gradient(135deg, #ffd3a5, #fd6585)' },
  { id: 'lavender', label: 'Lavender', swatch: 'linear-gradient(135deg, #e0c3fc, #8ec5fc)' },
  { id: 'mint', label: 'Mint garden', swatch: 'linear-gradient(135deg, #d4fc79, #5fc38f)' },
  { id: 'night', label: 'Starry night', swatch: 'linear-gradient(135deg, #3a4a9a, #1b1446)' },
];

export type EffectId = 'confetti' | 'hearts' | 'stars' | 'paws';

export interface EffectOption {
  id: EffectId;
  label: string;
  emoji: string;
}

export const EFFECTS: readonly EffectOption[] = [
  { id: 'confetti', label: 'Confetti', emoji: '🎊' },
  { id: 'hearts', label: 'Hearts', emoji: '💕' },
  { id: 'stars', label: 'Sparkles', emoji: '✨' },
  { id: 'paws', label: 'Poodle paws', emoji: '🐾' },
];
