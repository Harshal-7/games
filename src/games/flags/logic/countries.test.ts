import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { COUNTRIES, TWINS, countriesIn, country, isCountryCode, twinOf, type CountryCode } from "./countries";
import { normalize } from "./match";

// ISO codes of the 193 UN members.
const UN = `af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi cv kh cm ca cf td
cl cn co km cg cd cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fj fi fr ga gm ge de gh gr gd gt gn gw gy ht
hn hu is in id ir iq ie il it jm jp jo kz ke ki kp kr kw kg la lv lb ls lr ly li lt lu mg mw my mv ml mt mh mr mu mx
fm md mc mn me ma mz mm na nr np nl nz ni ne ng mk no om pk pw pa pg py pe ph pl pt qa ro ru rw kn lc vc ws sm st sa
sn rs sc sl sg sk si sb so za ss es lk sd sr se ch sy tj tz th tl tg to tt tn tr tm tv ug ua ae gb us uy uz vu ve vn
ye zm zw`.split(/\s+/);
const OBSERVERS_AND_DISPUTED = ["va", "ps", "xk", "tw"];
const TERRITORIES = ["gb-eng", "gb-sct", "gb-wls", "hk", "mo", "pr", "gl", "fo", "bm", "gi"];

describe("the places", () => {
  it("are the 193 UN members, four more and ten territories, each once", () => {
    expect(UN).toHaveLength(193);
    const codes = COUNTRIES.map((c) => c.code as string);
    expect(codes).toHaveLength(207);
    expect(new Set(codes).size).toBe(207);
    expect([...codes].sort()).toEqual([...UN, ...OBSERVERS_AND_DISPUTED, ...TERRITORIES].sort());
  });

  it("come in three tiers of about 50, 75 and the rest, Easy first", () => {
    expect(countriesIn("easy")).toHaveLength(50);
    expect(countriesIn("medium")).toHaveLength(75);
    expect(countriesIn("hard")).toHaveLength(82);
    const tiers = COUNTRIES.map((c) => c.tier);
    expect(tiers.lastIndexOf("easy")).toBeLessThan(tiers.indexOf("medium"));
    expect(tiers.lastIndexOf("medium")).toBeLessThan(tiers.indexOf("hard"));
  });

  it("start with India and keep the cricket nations and the Gulf early", () => {
    expect(COUNTRIES[0].name).toBe("India");
    const easy = countriesIn("easy").map((c) => c.code);
    for (const code of ["gb-eng", "pk", "au", "lk", "bd", "nz", "za", "af", "zw", "ie", "ae", "sa", "qa", "kw", "bh"]) {
      expect(easy).toContain(code);
    }
    expect(country("gb-sct").tier).toBe("medium");
    expect(country("gb-wls").tier).toBe("medium");
    expect(country("hk").tier).toBe("medium");
    for (const code of ["mo", "pr", "gl", "fo", "bm", "gi"] as const) expect(country(code).tier).toBe("hard");
  });

  it("each have a flag picture", () => {
    for (const { code } of COUNTRIES) {
      expect(existsSync(join(__dirname, "../flags", `${code}.svg`)), code).toBe(true);
    }
  });

  it("never share a name or an alias", () => {
    const seen = new Map<string, string>();
    for (const c of COUNTRIES) {
      for (const name of [c.name, ...c.aliases]) {
        const key = normalize(name);
        expect(key, name).not.toBe("");
        expect(seen.get(key), `${name} (${c.code})`).toBeUndefined();
        seen.set(key, c.code);
      }
    }
  });

  it("keep England apart from the UK", () => {
    expect(country("gb").aliases).not.toContain("England");
    expect(country("gb").aliases).toEqual(expect.arrayContaining(["Britain", "Great Britain"]));
  });

  it("pair the lookalikes both ways", () => {
    expect(twinOf("td")).toBe("ro");
    expect(twinOf("ro")).toBe("td");
    expect(twinOf("id")).toBe("mc");
    expect(twinOf("mc")).toBe("id");
    expect(twinOf("in")).toBeNull();
    for (const [code, twin] of Object.entries(TWINS)) expect(twinOf(twin.code)).toBe(code as CountryCode);
  });

  it("know their own codes", () => {
    expect(isCountryCode("in")).toBe(true);
    expect(isCountryCode("gb-eng")).toBe(true);
    expect(isCountryCode("xx")).toBe(false);
    expect(isCountryCode(4)).toBe(false);
  });
});
