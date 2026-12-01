import { describe, expect, it } from "vitest";

import { TIERS, countriesIn, twinOf } from "./countries";
import { question } from "./choose";
import { lookalikesOf } from "./lookalikes";

describe("Choose", () => {
  it("gives four different options with the answer among them, never its twin", () => {
    for (const tier of TIERS) {
      for (const { code } of countriesIn(tier)) {
        const q = question(code, tier, "flag", 7);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(code);
        const twin = twinOf(code);
        if (twin) expect(q.options).not.toContain(twin);
      }
    }
  });

  it("always puts lookalikes among the four", () => {
    for (const tier of TIERS) {
      for (const { code } of countriesIn(tier)) {
        const looks = lookalikesOf(code).filter((c) => c !== twinOf(code));
        const q = question(code, tier, "flag", 3);
        const shown = q.options.filter((c) => looks.includes(c)).length;
        expect(shown).toBe(Math.min(3, looks.length));
      }
    }
    expect(question("pl", "easy", "flag", 1).options).toEqual(expect.arrayContaining(["id", "sg"]));
  });

  it("asks the same question again after a reload, and a fresh one next time", () => {
    expect(question("de", "easy", "mixed", 10)).toEqual(question("de", "easy", "mixed", 10));
    const later = Array.from({ length: 8 }, (_, i) => question("np", "easy", "flag", 20 + i).options.join());
    expect(new Set(later).size).toBeGreaterThan(1);
  });

  it("goes the way picked, or both ways when mixed", () => {
    expect(question("in", "easy", "flag", 1).way).toBe("flag");
    expect(question("in", "easy", "name", 1).way).toBe("name");
    const ways = new Set(Array.from({ length: 40 }, (_, i) => question("in", "easy", "mixed", i).way));
    expect(ways).toEqual(new Set(["flag", "name"]));
  });
});
