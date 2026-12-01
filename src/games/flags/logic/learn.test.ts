import { describe, expect, it } from "vitest";

import { seeded } from "@/party/logic/random";

import { countriesIn, type CountryCode, type Tier } from "./countries";
import {
  LEARNED_BOX,
  MAX_LEARNING,
  NO_LEARN,
  isDone,
  isLearned,
  learnedCount,
  learningCount,
  nextCard,
  parseLearn,
  reduceLearn,
  type Learn,
} from "./learn";

function answer(learn: Learn, tier: Tier, right: boolean | ((code: CountryCode) => boolean)) {
  const code = nextCard(learn, tier);
  const ok = typeof right === "function" ? right(code) : right;
  return { code, learn: reduceLearn(learn, { type: "answer", tier, code, right: ok }) };
}

const easy = countriesIn("easy").map((c) => c.code);

describe("Learn", () => {
  it("brings new flags in most famous first, six at a time", () => {
    let learn = NO_LEARN;
    const shown: CountryCode[] = [];
    for (let i = 0; i < MAX_LEARNING; i++) {
      const step = answer(learn, "easy", false);
      shown.push(step.code);
      learn = step.learn;
    }
    // Misses come back after 3 cards, so the first card is due again before a 7th new one.
    expect(shown.slice(0, 3)).toEqual(easy.slice(0, 3));
    expect(new Set(shown).size).toBeLessThanOrEqual(MAX_LEARNING);
    expect(learningCount(learn, "easy")).toBeLessThanOrEqual(MAX_LEARNING);
  });

  it("learns a flag at once with I know it, and only brings it back as a review", () => {
    let learn = reduceLearn(NO_LEARN, { type: "know", tier: "easy", code: "in" });
    expect(isLearned(learn, "easy", "in")).toBe(true);
    expect(learnedCount(learn, "easy")).toBe(1);
    expect(learningCount(learn, "easy")).toBe(0);
    // The next cards are new flags, never India again soon.
    const after: CountryCode[] = [];
    for (let i = 0; i < 20; i++) {
      const step = answer(learn, "easy", true);
      after.push(step.code);
      learn = step.learn;
    }
    expect(after).not.toContain("in");
    // Already learned: nothing changes. Not in the set: nothing changes.
    expect(reduceLearn(learn, { type: "know", tier: "easy", code: "in" })).toBe(learn);
    expect(reduceLearn(learn, { type: "know", tier: "hard", code: "in" })).toBe(learn);
  });

  it("finishes a set learned entirely with I know it", () => {
    let learn = NO_LEARN;
    for (const code of easy) learn = reduceLearn(learn, { type: "know", tier: "easy", code });
    expect(isDone(learn, "easy")).toBe(true);
  });

  it("keeps a flag in its box after a hint, and brings it back soon", () => {
    let learn = reduceLearn(NO_LEARN, { type: "answer", tier: "easy", code: "in", right: true });
    learn = reduceLearn(learn, { type: "answer", tier: "easy", code: "in", right: true, hinted: true });
    expect(learn.easy.cards.in).toEqual({ box: 1, due: learn.easy.shown + 3 });
    learn = reduceLearn(learn, { type: "answer", tier: "easy", code: "in", right: false, hinted: true });
    expect(learn.easy.cards.in!.box).toBe(0);
  });

  it("brings a miss back 3 cards later", () => {
    let learn = reduceLearn(NO_LEARN, { type: "answer", tier: "easy", code: "in", right: false });
    const after: CountryCode[] = [];
    for (let i = 0; i < 3; i++) {
      const step = answer(learn, "easy", true);
      after.push(step.code);
      learn = step.learn;
    }
    expect(after).not.toContain("in");
    expect(nextCard(learn, "easy")).toBe("in");
  });

  it("spaces right answers 3, 8, 20 and 50 cards apart, and learns a flag at the fourth", () => {
    let learn = NO_LEARN;
    const gaps: number[] = [];
    for (let i = 0; i < 5; i++) {
      learn = reduceLearn(learn, { type: "answer", tier: "easy", code: "in", right: true });
      gaps.push(learn.easy.cards.in!.due - learn.easy.shown);
      expect(isLearned(learn, "easy", "in")).toBe(i + 1 >= LEARNED_BOX);
    }
    expect(gaps).toEqual([3, 8, 20, 50, 50]);
    learn = reduceLearn(learn, { type: "answer", tier: "easy", code: "in", right: false });
    expect(learn.easy.cards.in).toEqual({ box: 0, due: learn.easy.shown + 3 });
    expect(isLearned(learn, "easy", "in")).toBe(false);
  });

  it("shows flags being learned when due, then new ones, then reviews, and early only when nothing waits", () => {
    const rng = seeded(11);
    let learn = NO_LEARN;
    for (let i = 0; i < 600; i++) {
      const set = learn.easy;
      const code = nextCard(learn, "easy");
      const card = set.cards[code];
      const waiting = Object.entries(set.cards).filter(([c, k]) => c !== set.last && k!.due <= set.shown);
      const learningDue = waiting.some(([, k]) => k!.box < LEARNED_BOX);
      if (!card) expect(learningDue).toBe(false);
      else if (card.due > set.shown) expect(waiting).toEqual([]);
      else if (card.box >= LEARNED_BOX) {
        expect(learningDue).toBe(false);
        expect(learningCount(learn, "easy") >= MAX_LEARNING || set.cards[easy[easy.length - 1]] !== undefined).toBe(true);
      }
      learn = reduceLearn(learn, { type: "answer", tier: "easy", code, right: rng() < 0.8 });
    }
  });

  it("never shows a card twice in a row", () => {
    let learn = NO_LEARN;
    let last: CountryCode | null = null;
    for (let i = 0; i < 200; i++) {
      const step = answer(learn, "easy", i % 3 !== 0);
      expect(step.code).not.toBe(last);
      last = step.code;
      learn = step.learn;
    }
  });

  it("gets a player who remembers better each time through every set", () => {
    for (const tier of ["easy", "medium", "hard"] as const) {
      const rng = seeded(7);
      let learn = NO_LEARN;
      let cards = 0;
      while (!isDone(learn, tier)) {
        const learning = learningCount(learn, tier);
        // Half right on a new flag, nearly always once it's been right a few times.
        const recall = [0.5, 0.75, 0.9, 0.95, 0.98, 0.99];
        const step = answer(learn, tier, (code) => rng() < recall[learn[tier].cards[code]?.box ?? 0]);
        // A new flag only joins fewer than six being learned (a learned one can slip back).
        if (!learn[tier].cards[step.code]) expect(learning).toBeLessThan(MAX_LEARNING);
        learn = step.learn;
        cards++;
        expect(cards).toBeLessThan(5000);
      }
      expect(learnedCount(learn, tier)).toBe(countriesIn(tier).length);
      // Done sets keep going as a review.
      expect(countriesIn(tier).map((c) => c.code)).toContain(nextCard(learn, tier));
    }
  });

  it("keeps the sets apart and starts one over", () => {
    let learn = answer(NO_LEARN, "easy", true).learn;
    expect(learn.medium).toBe(NO_LEARN.medium);
    // A flag from another set is ignored.
    expect(reduceLearn(learn, { type: "answer", tier: "medium", code: "in", right: true })).toBe(learn);
    learn = reduceLearn(learn, { type: "reset", tier: "easy" });
    expect(learn).toEqual(NO_LEARN);
    expect(reduceLearn(learn, { type: "reset", tier: "easy" })).toBe(learn);
  });
});

describe("parseLearn", () => {
  it("reads back what it saved", () => {
    const rng = seeded(3);
    let learn = NO_LEARN;
    for (let i = 0; i < 80; i++) learn = answer(learn, "medium", () => rng() < 0.7).learn;
    expect(parseLearn(JSON.stringify(learn))).toEqual(learn);
  });

  it("drops what doesn't make sense", () => {
    expect(parseLearn(null)).toBeNull();
    expect(parseLearn("nope")).toBeNull();
    expect(parseLearn("[]")).toEqual(NO_LEARN);
    const saved = {
      easy: { shown: 5, cards: { in: { box: 2, due: 9 }, xx: { box: 1, due: 1 }, kp: { box: 1, due: 1 }, us: { box: 9, due: 1 } }, last: "kp" },
      medium: { shown: -1, cards: {}, last: null },
    };
    expect(parseLearn(JSON.stringify(saved))).toEqual({
      easy: { shown: 5, cards: { in: { box: 2, due: 9 } }, last: null },
      medium: NO_LEARN.medium,
      hard: NO_LEARN.hard,
    });
  });
});
