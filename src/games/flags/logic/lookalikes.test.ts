import { describe, expect, it } from "vitest";

import { COUNTRIES, isCountryCode, type CountryCode } from "./countries";
import { LOOKALIKES, lookalikesOf } from "./lookalikes";

const key = (group: readonly CountryCode[]) => [...group].sort().join(",");

describe("lookalike groups", () => {
  it("use only codes from the list", () => {
    for (const group of LOOKALIKES) for (const code of group) expect(isCountryCode(code), code).toBe(true);
  });

  it("have at least two flags each, none twice", () => {
    for (const group of LOOKALIKES) {
      expect(group.length, group.join(",")).toBeGreaterThanOrEqual(2);
      expect(new Set(group).size, group.join(",")).toBe(group.length);
    }
  });

  it("are never the same group twice", () => {
    const keys = LOOKALIKES.map(key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("include the red and white halves and Germany with Belgium", () => {
    const keys = LOOKALIKES.map(key);
    expect(keys).toContain(key(["id", "mc", "pl", "sg"]));
    expect(keys).toContain(key(["de", "be"]));
  });
});

describe("lookalikesOf", () => {
  it("never includes the flag itself or repeats one", () => {
    for (const { code } of COUNTRIES) {
      const others = lookalikesOf(code);
      expect(others).not.toContain(code);
      expect(new Set(others).size).toBe(others.length);
    }
  });

  it("goes both ways", () => {
    for (const { code } of COUNTRIES) {
      for (const other of lookalikesOf(code)) expect(lookalikesOf(other), `${other} -> ${code}`).toContain(code);
    }
  });

  it("lists flags in group order", () => {
    expect(lookalikesOf("pl")).toEqual(["id", "mc", "sg"]);
    expect(lookalikesOf("ie")).toEqual(["ci", "it", "mx", "in"]);
    expect(lookalikesOf("np")).toEqual([]);
  });
});
