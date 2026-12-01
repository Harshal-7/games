import { seeded, type Rng } from "@/party/logic/random";

import { countriesIn, twinOf, type CountryCode, type Tier } from "./countries";
import { lookalikesOf } from "./lookalikes";
import type { Way } from "./options";

/**
 * Learn by choosing: a flag and four countries, or a country and four flags. Its lookalikes
 * are always among the four (up to three of them), never its twin (the same picture, which
 * would also be right); the rest are flags of about the same fame from its set.
 */
export type Question = {
  /** flag: the flag shows and you pick its country; name: the name shows and you pick its flag. */
  way: "flag" | "name";
  answer: CountryCode;
  /** The four to pick from, the answer among them, in a random order. */
  options: CountryCode[];
};

/** How many flags either side, in the set's order, count as "about the same fame". */
const NEAR = 12;

/** A small number from a card, so the same card gets the same four after a reload. */
function seedOf(code: CountryCode, shown: number): number {
  let h = 2166136261;
  for (const ch of `${code}:${shown}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** The question for a card. `shown` is Learn's card count, so each showing gets fresh options. */
export function question(code: CountryCode, tier: Tier, way: Way, shown: number): Question {
  const rng = seeded(seedOf(code, shown));
  const twin = twinOf(code);
  const usable = (c: CountryCode) => c !== code && c !== twin;
  const picked = shuffle(lookalikesOf(code).filter(usable), rng).slice(0, 3);

  const set = countriesIn(tier).map((c) => c.code);
  const at = Math.max(0, set.indexOf(code));
  const near = set.slice(Math.max(0, at - NEAR), at + NEAR + 1);
  for (const pool of [near, set]) {
    for (const c of shuffle(pool.filter((c) => usable(c) && !picked.includes(c)), rng)) {
      if (picked.length >= 3) break;
      picked.push(c);
    }
  }

  const askedWay = way === "mixed" ? (rng() < 0.5 ? "flag" : "name") : way;
  return { way: askedWay, answer: code, options: shuffle([code, ...picked], rng) };
}
