import { describe, expect, it } from "vitest";

import { COUNTRIES, twinOf, type CountryCode } from "./countries";
import { allowedSlips, isExact, judge, nearest, normalize, slips } from "./match";

describe("normalize", () => {
  it("drops case, accents, punctuation, spaces and 'the'", () => {
    expect(normalize("  Côte d'Ivoire ")).toBe("cotedivoire");
    expect(normalize("São Tomé and Príncipe")).toBe("saotomeandprincipe");
    expect(normalize("The Gambia")).toBe("gambia");
    expect(normalize("Guinea-Bissau")).toBe("guineabissau");
    expect(normalize("Türkiye")).toBe("turkiye");
  });

  it("reads & as and, and St as saint", () => {
    expect(normalize("Trinidad & Tobago")).toBe(normalize("Trinidad and Tobago"));
    expect(normalize("St. Kitts & Nevis")).toBe(normalize("Saint Kitts and Nevis"));
    expect(normalize("St Lucia")).toBe("saintlucia");
  });
});

describe("slips", () => {
  it("counts added, dropped, changed and swapped letters", () => {
    expect(slips("india", "india")).toBe(0);
    expect(slips("inda", "india")).toBe(1);
    expect(slips("indiaa", "india")).toBe(1);
    expect(slips("indja", "india")).toBe(1);
    expect(slips("inida", "india")).toBe(1);
    expect(slips("phillipines", "philippines")).toBe(2);
    expect(slips("kitten", "sitting")).toBe(3);
  });

  it("stops early past the limit", () => {
    expect(slips("india", "australia", 2)).toBe(3);
    expect(slips("abcdefgh", "hgfedcba", 1)).toBe(2);
    expect(slips("ab", "ba", 1)).toBe(1);
    expect(slips("xabcx", "xbacx", 1)).toBe(1);
  });

  it("forgive more in longer names", () => {
    expect([3, 4, 5, 6, 9, 10, 20].map(allowedSlips)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });
});

function right(guess: string, answer: CountryCode) {
  return judge(guess, answer).kind;
}

describe("judge", () => {
  it("takes names in any case or spacing", () => {
    expect(judge("india", "in")).toEqual({ kind: "right", said: "in", typo: false });
    expect(right("  NEW ZEALAND ", "nz")).toBe("right");
    expect(right("newzealand", "nz")).toBe("right");
    expect(judge("", "in")).toEqual({ kind: "empty" });
    expect(judge("  !", "in")).toEqual({ kind: "empty" });
  });

  it("takes the other names", () => {
    const cases: [string, CountryCode][] = [
      ["USA", "us"],
      ["US", "us"],
      ["America", "us"],
      ["UK", "gb"],
      ["Britain", "gb"],
      ["Great Britain", "gb"],
      ["Ivory Coast", "ci"],
      ["Côte d'Ivoire", "ci"],
      ["Cote dIvoire", "ci"],
      ["Czech Republic", "cz"],
      ["Holland", "nl"],
      ["Burma", "mm"],
      ["Swaziland", "sz"],
      ["DRC", "cd"],
      ["DR Congo", "cd"],
      ["Timor-Leste", "tl"],
      ["East Timor", "tl"],
      ["Vatican", "va"],
      ["UAE", "ae"],
      ["Bharat", "in"],
      ["Turkiye", "tr"],
      ["Sao Tome", "st"],
      ["St Vincent", "vc"],
      ["Trinidad & Tobago", "tt"],
      ["the Bahamas", "bs"],
    ];
    for (const [guess, answer] of cases) expect(judge(guess, answer), guess).toEqual({ kind: "right", said: answer, typo: false });
  });

  it("keeps England and the UK apart", () => {
    expect(judge("England", "gb")).toEqual({ kind: "wrong", said: "gb-eng" });
    expect(judge("UK", "gb-eng")).toEqual({ kind: "wrong", said: "gb" });
    expect(right("England", "gb-eng")).toBe("right");
  });

  it("forgives typos by length", () => {
    expect(judge("Phillipines", "ph")).toEqual({ kind: "right", said: "ph", typo: true });
    expect(judge("Inda", "in")).toEqual({ kind: "right", said: "in", typo: true });
    expect(right("Chiel", "cl")).toBe("right");
    expect(right("Afganistan", "af")).toBe("right");
    expect(right("Kazakstan", "kz")).toBe("right");
    expect(right("Liechtenstien", "li")).toBe("right");
    // Too far for a short name.
    expect(right("Chhda", "td")).toBe("wrong");
    // Three letters or fewer must be exact.
    expect(right("UAR", "ae")).toBe("wrong");
    expect(right("USB", "us")).toBe("wrong");
  });

  it("never takes another place's name, either way round", () => {
    const pairs: [CountryCode, CountryCode][] = [
      ["ne", "ng"],
      ["at", "au"],
      ["ir", "iq"],
      ["dm", "do"],
      ["gn", "gw"],
      ["gn", "gq"],
      ["gn", "pg"],
      ["gw", "gq"],
      ["ml", "mt"],
      ["ml", "mw"],
      ["sk", "si"],
      ["is", "ie"],
      ["gm", "zm"],
      ["sd", "ss"],
      ["cg", "cd"],
      ["kr", "kp"],
      ["mr", "mu"],
    ];
    for (const [a, b] of pairs) {
      const nameA = COUNTRIES.find((c) => c.code === a)!.name;
      const nameB = COUNTRIES.find((c) => c.code === b)!.name;
      expect(judge(nameA, b), `${nameA} for ${b}`).toEqual({ kind: "wrong", said: a });
      expect(judge(nameB, a), `${nameB} for ${a}`).toEqual({ kind: "wrong", said: b });
    }
  });

  it("says close when a typo sits between two places", () => {
    for (const [guess, a, b] of [
      ["Nigera", "ne", "ng"],
      ["Austrlia", "at", "au"],
      ["Irak", "ir", "iq"],
      ["Slovania", "sk", "si"],
      ["Xambia", "gm", "zm"],
    ] as const) {
      expect(judge(guess, a), `${guess} for ${a}`).toEqual({ kind: "close" });
      expect(judge(guess, b), `${guess} for ${b}`).toEqual({ kind: "close" });
    }
  });

  it("names the nearest wrong place", () => {
    expect(judge("Austrailia", "at")).toEqual({ kind: "wrong", said: "au" });
    expect(judge("Nigeriaa", "ne")).toEqual({ kind: "wrong", said: "ng" });
    expect(judge("Atlantis", "in")).toEqual({ kind: "wrong", said: null });
  });

  it("takes either lookalike for both", () => {
    expect(judge("Romania", "td")).toEqual({ kind: "right", said: "ro", typo: false });
    expect(judge("Chad", "ro")).toEqual({ kind: "right", said: "td", typo: false });
    expect(judge("Monaco", "id")).toEqual({ kind: "right", said: "mc", typo: false });
    expect(judge("Indonesia", "mc")).toEqual({ kind: "right", said: "id", typo: false });
    expect(judge("Romani", "td")).toEqual({ kind: "right", said: "ro", typo: true });
  });

  it("never takes a one-letter slip of a name for the wrong place", () => {
    const letters = "abcdefghijklmnopqrstuvwxyz";
    const exact = new Set(COUNTRIES.flatMap((c) => [c.name, ...c.aliases].map(normalize)));
    let checked = 0;
    for (const c of COUNTRIES) {
      for (const key of new Set([c.name, ...c.aliases].map(normalize))) {
        const variants = new Set<string>();
        for (let i = 0; i <= key.length; i++) {
          for (const l of letters) variants.add(key.slice(0, i) + l + key.slice(i));
          if (i < key.length) {
            variants.add(key.slice(0, i) + key.slice(i + 1));
            for (const l of letters) variants.add(key.slice(0, i) + l + key.slice(i + 1));
          }
          if (i < key.length - 1) variants.add(key.slice(0, i) + key[i + 1] + key[i] + key.slice(i + 2));
        }
        for (const v of variants) {
          if (exact.has(v)) continue;
          const { codes } = nearest(v);
          checked++;
          if (codes.length === 1 && codes[0] !== c.code && codes[0] !== twinOf(c.code)) {
            expect.fail(`${v} (a slip of ${key}, ${c.code}) was taken as ${codes[0]}`);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(100_000);
  }, 30_000);
});

describe("isExact", () => {
  it("is true only for a whole name of the answer", () => {
    expect(isExact("india", "in")).toBe(true);
    expect(isExact(" INDIA", "in")).toBe(true);
    expect(isExact("Bharat", "in")).toBe(true);
    expect(isExact("Indi", "in")).toBe(false);
    expect(isExact("Inida", "in")).toBe(false);
    expect(isExact("Niger", "ng")).toBe(false);
    expect(isExact("Niger", "ne")).toBe(true);
    expect(isExact("Romania", "td")).toBe(true);
    expect(isExact("", "in")).toBe(false);
  });
});
