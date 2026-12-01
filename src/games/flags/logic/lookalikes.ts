import type { CountryCode } from "./countries";

/**
 * Groups of flags that people mix up because they share colours or a layout. A flag can sit
 * in more than one group (Ireland is close to Italy and also to India). Groups are only about
 * the pictures, as they look in our 4:3 flag files.
 */
export const LOOKALIKES: readonly (readonly CountryCode[])[] = [
  // Red and white halves.
  ["id", "mc", "pl", "sg"],
  // Black, red and gold or yellow in three stripes.
  ["de", "be"],
  // Blue, yellow, red standing up.
  ["td", "ro", "ad", "md"],
  // Green, white and orange or red standing up.
  ["ie", "ci", "it", "mx"],
  // Saffron or orange, white, green.
  ["in", "ne"],
  ["in", "ie", "ci"],
  // Red, white, blue.
  ["nl", "lu", "fr", "py"],
  ["ru", "si", "sk", "rs", "hr"],
  ["th", "cr", "kp"],
  // The Union flag on blue, with stars or a shield.
  ["au", "nz", "fj", "tv"],
  ["bm", "fj"],
  // Crosses set towards the pole.
  ["no", "is", "dk", "se", "fi", "fo"],
  // Green, yellow, red standing up.
  ["sn", "ml", "gn", "cm"],
  // Yellow, blue, red.
  ["co", "ec", "ve"],
  // Blue, white, blue.
  ["hn", "ni", "sv", "ar", "gt"],
  // Stripes with white in the middle and black at the bottom.
  ["eg", "iq", "sy", "ye"],
  // Black, white, green and red, with a shape at the pole.
  ["jo", "ps", "sd", "kw", "ae"],
  // Red, white, green lying flat.
  ["hu", "bg", "tj", "ir"],
  ["hu", "it"],
  // Yellow, green, red lying flat.
  ["lt", "bo", "gh", "et", "mm"],
  ["gh", "bf"],
  // Moons and stars.
  ["tr", "tn"],
  ["pk", "dz"],
  ["az", "uz"],
  // A white zigzag at the pole.
  ["qa", "bh"],
  // Red, white, red.
  ["at", "lv", "lb"],
  ["pe", "ca"],
  // Stripes with a triangle and a white star.
  ["cu", "pr"],
  // One circle in the middle.
  ["jp", "bd", "pw"],
  ["kh", "la"],
  // Red with yellow stars.
  ["cn", "vn"],
  ["vn", "ma"],
  // Stripes with stars in a blue corner.
  ["us", "lr", "my"],
  // Red crosses on white.
  ["gb-eng", "ge"],
  ["ch", "to"],
  // Blue and white stripes with a corner picture.
  ["gr", "uy"],
  // A map or a triangle on blue.
  ["xk", "ba"],
  ["cy", "xk"],
  // Green on top, blue at the bottom.
  ["sl", "ga", "rw"],
  ["sl", "ls"],
  // White and red with blue at the pole.
  ["cl", "cz"],
  ["cz", "ph"],
  // A white flower.
  ["hk", "mo"],
  // Black, red, green with white lines.
  ["ke", "ss", "mw"],
  // Red with a dark blue top corner.
  ["tw", "ws"],
  // Diagonal bands.
  ["tz", "kn"],
  ["cd", "cg"],
  ["na", "sb"],
  // White stars on light blue.
  ["so", "fm"],
  // An upright band at the pole, then two halves.
  ["bj", "gw", "mg"],
  // Four boxes.
  ["pa", "do"],
  // Two-headed eagles on red.
  ["al", "me"],
  // A yellow sun on red.
  ["mk", "kg"],
  // Blue over red.
  ["ht", "li"],
  // A Y shape on its side.
  ["vu", "za"],
];

/** Every other flag that shares a group with this one, in group order, each once. */
export function lookalikesOf(code: CountryCode): CountryCode[] {
  const out: CountryCode[] = [];
  for (const group of LOOKALIKES) {
    if (!group.includes(code)) continue;
    for (const other of group) {
      if (other !== code && !out.includes(other)) out.push(other);
    }
  }
  return out;
}
