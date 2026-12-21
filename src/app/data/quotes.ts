export type QuoteCategory = 'luck' | 'inspiration' | 'kindness' | 'dogs';

export interface Quote {
  text: string;
  author: string;
  category: QuoteCategory;
}

export const QUOTE_CATEGORIES: readonly { id: QuoteCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'luck', label: 'Good luck' },
  { id: 'inspiration', label: 'Inspiring' },
  { id: 'kindness', label: 'Kindness' },
  { id: 'dogs', label: 'Doggy love' },
];

export const QUOTES: readonly Quote[] = [
  { text: 'Diligence is the mother of good luck.', author: 'Benjamin Franklin', category: 'luck' },
  { text: 'Luck is a dividend of sweat. The more you sweat, the luckier you get.', author: 'Ray Kroc', category: 'luck' },
  { text: 'Shallow men believe in luck. Strong men believe in cause and effect.', author: 'Ralph Waldo Emerson', category: 'luck' },
  { text: 'Fortune favors the bold.', author: 'Latin proverb', category: 'luck' },
  { text: 'May the road rise up to meet you. May the wind be always at your back.', author: 'Irish blessing', category: 'luck' },
  { text: 'May your troubles be less, your blessings be more, and nothing but happiness come through your door.', author: 'Irish blessing', category: 'luck' },
  { text: 'Keep your eyes on the stars, and your feet on the ground.', author: 'Theodore Roosevelt', category: 'inspiration' },
  { text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe', category: 'inspiration' },
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs', category: 'inspiration' },
  { text: 'Happiness is not something ready made. It comes from your own actions.', author: 'Dalai Lama', category: 'inspiration' },
  { text: 'Hope is the thing with feathers that perches in the soul.', author: 'Emily Dickinson', category: 'inspiration' },
  { text: 'No act of kindness, no matter how small, is ever wasted.', author: 'Aesop', category: 'kindness' },
  { text: 'Act as if what you do makes a difference. It does.', author: 'William James', category: 'kindness' },
  { text: 'A dog is the only thing on earth that loves you more than he loves himself.', author: 'Josh Billings', category: 'dogs' },
  { text: 'Dogs do speak, but only to those who know how to listen.', author: 'Orhan Pamuk', category: 'dogs' },
];
