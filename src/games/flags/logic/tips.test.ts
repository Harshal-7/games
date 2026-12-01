import { describe, expect, it } from "vitest";

import { COUNTRIES } from "./countries";
import { TIPS } from "./tips";

describe("tips", () => {
  it("cover every place and nothing else", () => {
    expect(Object.keys(TIPS).sort()).toEqual(COUNTRIES.map((c) => c.code as string).sort());
  });

  it("are 20 to 110 characters and end with a full stop", () => {
    for (const [code, tip] of Object.entries(TIPS)) {
      expect(tip.length, code).toBeGreaterThanOrEqual(20);
      expect(tip.length, code).toBeLessThanOrEqual(110);
      expect(tip.endsWith("."), code).toBe(true);
    }
  });

  it("are all different", () => {
    const tips = Object.values(TIPS);
    expect(new Set(tips).size).toBe(tips.length);
  });
});
