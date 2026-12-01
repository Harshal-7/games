import { TIERS, countriesIn, isCountryCode, type CountryCode, type Tier } from "./countries";

/**
 * Learn: flashcards for one set (Easy, Medium or Hard), in Leitner boxes. Each flag sits in
 * a box from 0 to 5, its count of right answers in a row. A right answer moves it up a box
 * and it comes back after more cards each time (3, 8, 20, then 50); a miss puts it back to
 * box 0 and it comes back 3 cards later. A flag is learned at box 4. New flags come in
 * most famous first, with at most 6 being learned at once. Saved as games:flags:learn:v1.
 */

export type Card = {
  /** Right answers in a row, 0 to 5. */
  box: number;
  /** The card count at which it's due again. */
  due: number;
};

export type SetProgress = {
  /** Cards answered in this set so far: Learn's clock. */
  shown: number;
  /** The flags seen so far; the rest are new. */
  cards: Partial<Record<CountryCode, Card>>;
  /** The last card answered, never shown twice in a row. */
  last: CountryCode | null;
};

export type Learn = Record<Tier, SetProgress>;

const NO_SET: SetProgress = { shown: 0, cards: {}, last: null };

export const NO_LEARN: Learn = { easy: NO_SET, medium: NO_SET, hard: NO_SET };

/** A flag is learned in this box: right this many times in a row. */
export const LEARNED_BOX = 4;

export const TOP_BOX = 5;

/** Most flags being learned (seen, not yet learned) at once. */
export const MAX_LEARNING = 6;

/** Cards until a flag comes back, by the box it's just gone into. */
export const GAPS: readonly number[] = [3, 3, 8, 20, 50, 50];

export type LearnAction =
  /**
   * A card answered: typed and judged, flipped and marked, or picked from four. Right after
   * a Hint keeps the flag in its box and brings it back soon, like a miss that costs nothing.
   */
  | { type: "answer"; tier: Tier; code: CountryCode; right: boolean; hinted?: boolean }
  /** "I know it": a flag you'll never forget counts as learned at once, no repeats. */
  | { type: "know"; tier: Tier; code: CountryCode }
  /** Start a set over. */
  | { type: "reset"; tier: Tier };

export function reduceLearn(learn: Learn, action: LearnAction): Learn {
  const set = learn[action.tier];
  switch (action.type) {
    case "reset":
      return set.shown === 0 ? learn : { ...learn, [action.tier]: NO_SET };
    case "know": {
      if (!countriesIn(action.tier).some((c) => c.code === action.code)) return learn;
      const before = set.cards[action.code]?.box ?? 0;
      if (before >= LEARNED_BOX) return learn;
      const shown = set.shown + 1;
      const cards = { ...set.cards, [action.code]: { box: LEARNED_BOX, due: shown + GAPS[LEARNED_BOX] } };
      return { ...learn, [action.tier]: { shown, cards, last: action.code } };
    }
    case "answer": {
      if (!countriesIn(action.tier).some((c) => c.code === action.code)) return learn;
      const before = set.cards[action.code]?.box ?? 0;
      const box = !action.right ? 0 : action.hinted ? before : Math.min(before + 1, TOP_BOX);
      const shown = set.shown + 1;
      const due = shown + (action.right && action.hinted ? GAPS[0] : GAPS[box]);
      const cards = { ...set.cards, [action.code]: { box, due } };
      return { ...learn, [action.tier]: { shown, cards, last: action.code } };
    }
  }
}

/**
 * The card to show next: the most overdue flag still being learned; else a new one (when
 * fewer than 6 are being learned); else the most overdue learned flag, as a review; else
 * the one due soonest. Reviews wait for new flags, or a big set's reviews would crowd them
 * out. Never the last card again, unless it's the only one. Once a set is learned this
 * keeps going as a review.
 */
export function nextCard(learn: Learn, tier: Tier): CountryCode {
  const set = learn[tier];
  const all = countriesIn(tier).map((c) => c.code);
  const seen = all.filter((code) => set.cards[code]);
  const fresh = all.find((code) => !set.cards[code]);
  const candidates = seen.filter((code) => code !== set.last);

  // Soonest due first, then the lower box, then the more famous (`all` is in that order).
  const soonest = (codes: CountryCode[]) =>
    codes.reduce<CountryCode | undefined>((best, code) => {
      if (!best) return code;
      const a = set.cards[code]!;
      const b = set.cards[best]!;
      return a.due < b.due || (a.due === b.due && a.box < b.box) ? code : best;
    }, undefined);

  const due = candidates.filter((code) => set.cards[code]!.due <= set.shown);
  const learning = soonest(due.filter((code) => set.cards[code]!.box < LEARNED_BOX));
  if (learning) return learning;
  if (fresh && learningCount(learn, tier) < MAX_LEARNING) return fresh;
  return soonest(due) ?? soonest(candidates) ?? fresh ?? set.last ?? all[0];
}

/** Flags seen but not yet learned. */
export function learningCount(learn: Learn, tier: Tier): number {
  return Object.values(learn[tier].cards).filter((card) => card.box < LEARNED_BOX).length;
}

/** Flags learned in a set: the "23" of "Learned 23 / 50". */
export function learnedCount(learn: Learn, tier: Tier): number {
  return Object.values(learn[tier].cards).filter((card) => card.box >= LEARNED_BOX).length;
}

/** Every flag in the set learned: "You know all 50 Easy flags". */
export function isDone(learn: Learn, tier: Tier): boolean {
  return learnedCount(learn, tier) === countriesIn(tier).length;
}

/** Whether a flag is learned, for the card. */
export function isLearned(learn: Learn, tier: Tier, code: CountryCode): boolean {
  return (learn[tier].cards[code]?.box ?? 0) >= LEARNED_BOX;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function parseSet(data: unknown, tier: Tier): SetProgress {
  if (!data || typeof data !== "object") return NO_SET;
  const { shown, cards, last } = data as Record<string, unknown>;
  if (!isCount(shown)) return NO_SET;
  const inTier = new Set<string>(countriesIn(tier).map((c) => c.code));
  const parsed: Partial<Record<CountryCode, Card>> = {};
  if (cards && typeof cards === "object") {
    for (const [code, card] of Object.entries(cards)) {
      if (!isCountryCode(code) || !inTier.has(code) || !card || typeof card !== "object") continue;
      const { box, due } = card as Record<string, unknown>;
      if (isCount(box) && box <= TOP_BOX && isCount(due)) parsed[code] = { box, due };
    }
  }
  return { shown, cards: parsed, last: isCountryCode(last) && parsed[last] ? last : null };
}

/** Reads saved progress defensively: a set that doesn't make sense starts over. */
export function parseLearn(raw: string | null): Learn | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const sets = data as Record<string, unknown>;
  return Object.fromEntries(TIERS.map((tier) => [tier, parseSet(sets[tier], tier)])) as Learn;
}
