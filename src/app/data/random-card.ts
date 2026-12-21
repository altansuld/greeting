import { OCCASIONS, Occasion, THEMES } from './greetings';
import { QUOTES, Quote } from './quotes';

export interface RandomCard {
  id: number;
  occasion: Occasion;
  quote: Quote;
  themeId: string;
}

type Rng = () => number;

/** Greetings for "Another card": everything except the opening one, which only shows once. */
const SHUFFLED_OCCASIONS = OCCASIONS.slice(1);

function pick<T>(list: readonly T[], rng: Rng, avoid?: T): T {
  if (list.length > 1 && avoid !== undefined) {
    const rest = list.filter((x) => x !== avoid);
    return rest[Math.floor(rng() * rest.length)];
  }
  return list[Math.floor(rng() * list.length)];
}

/** A fixed first card, so the server-rendered page and the first browser render match. */
export function firstCard(): RandomCard {
  return { id: 0, occasion: OCCASIONS[0], quote: QUOTES[0], themeId: THEMES[0].id };
}

/** The card shown when the page loads: always the opening greeting, with a random quote and style. */
export function openingCard(rng: Rng = Math.random): RandomCard {
  return {
    id: 1,
    occasion: OCCASIONS[0],
    quote: pick(QUOTES, rng),
    themeId: pick(THEMES.map((t) => t.id), rng),
  };
}

/** Deal a new random card, never repeating the previous greeting, quote or style. */
export function dealCard(previous: RandomCard, rng: Rng = Math.random): RandomCard {
  return {
    id: previous.id + 1,
    occasion: pick(SHUFFLED_OCCASIONS, rng, previous.occasion),
    quote: pick(QUOTES, rng, previous.quote),
    themeId: pick(THEMES.map((t) => t.id), rng, previous.themeId),
  };
}
