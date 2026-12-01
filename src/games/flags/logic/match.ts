import { COUNTRIES, country, twinOf, type CountryCode } from "./countries";

/**
 * Judging a typed answer. Spelling is forgiven, but a guess is never taken as right when it
 * is another place's name, or when it is as close to another place as to the answer
 * (Nigera could be Niger or Nigeria): that's "close", and the player keeps typing.
 */

/** Lower case, accents off, & → and, St → saint, "the" and everything but letters and digits dropped. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "" && word !== "the")
    .map((word) => (word === "st" ? "saint" : word))
    .join("");
}

/** Spelling slips forgiven in a name of this many letters. */
export function allowedSlips(length: number): number {
  if (length <= 3) return 0;
  if (length <= 5) return 1;
  if (length <= 9) return 2;
  return 3;
}

/** The most slips any name forgives. */
const MOST = allowedSlips(Infinity);

// Three rows of the distance table, reused: judging runs on every key press, and the
// test sweep runs it over a hundred thousand times.
let rows = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];

/**
 * Letters added, dropped or changed to turn `a` into `b`, two swapped neighbours counting
 * as one. Gives `max + 1` as soon as it knows the answer is over `max`.
 */
export function slips(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (rows[0].length <= b.length) rows = rows.map(() => new Int32Array(b.length * 2));
  let [before, prev, row] = rows;
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  let prevBest = 0;
  for (let i = 1; i <= a.length; i++) {
    const ai = a.charCodeAt(i - 1);
    row[0] = i;
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const bj = b.charCodeAt(j - 1);
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (ai === bj ? 0 : 1));
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === bj) d = Math.min(d, before[j - 2] + 1);
      row[j] = d;
      if (d < best) best = d;
    }
    // A swap reaches back two rows, so it's over only when two rows in a row are.
    if (best > max && prevBest > max) return max + 1;
    prevBest = best;
    [before, prev, row] = [prev, row, before];
  }
  return Math.min(prev[b.length], max + 1);
}

type Name = { key: string; code: CountryCode; slips: number; rank: number };

/** Every accepted name of every place, normalised, with the slips it forgives. */
const NAMES: readonly Name[] = COUNTRIES.flatMap((c, rank) =>
  [c.name, ...c.aliases].map((name) => {
    const key = normalize(name);
    return { key, code: c.code, slips: allowedSlips(key.length), rank };
  }),
);

/** The names by length, so a guess meets the likeliest ones first. */
const BY_LENGTH: Name[][] = [];
for (const name of NAMES) (BY_LENGTH[name.key.length] ??= []).push(name);

/** Length differences in the order they're tried. */
const OFFSETS = [0, -1, 1, -2, 2, -3, 3].slice(0, 2 * MOST + 1);

const EXACT = new Map<string, CountryCode>(NAMES.map((n) => [n.key, n.code]));

/** Counts a place and its twin (Chad and Romania) as one answer. */
function sameAnswer(a: CountryCode, b: CountryCode): boolean {
  return a === b || twinOf(a) === b;
}

/**
 * The places a guess is nearest to: one place, or several tied. Empty when it's within no
 * name's allowance. A short name forgives nothing itself but still ties (Cusa is as near
 * USA as Cuba). Twins come back as one entry, the first seen.
 */
export function nearest(guess: string): { codes: CountryCode[]; slips: number } {
  const key = normalize(guess);
  const exact = EXACT.get(key);
  if (exact) return { codes: [exact], slips: 0 };
  // One pass, names of the guess's own length first: keep every name within the best
  // allowed distance so far (or the most any name forgives, until one fits), then trim
  // to the best, most famous place first.
  let best = Infinity;
  const near: { code: CountryCode; d: number; rank: number }[] = [];
  for (const offset of OFFSETS) {
    if (Math.abs(offset) > best) continue;
    for (const name of BY_LENGTH[key.length + offset] ?? []) {
      const cap = Math.min(best, MOST);
      const d = slips(key, name.key, cap);
      if (d > cap) continue;
      near.push({ code: name.code, d, rank: name.rank });
      if (d <= name.slips) best = Math.min(best, d);
    }
  }
  if (best === Infinity) return { codes: [], slips: best };
  near.sort((a, b) => a.rank - b.rank);
  const codes: CountryCode[] = [];
  for (const { code, d } of near) {
    if (d <= best && !codes.some((c) => sameAnswer(c, code))) codes.push(code);
  }
  return { codes, slips: best };
}

export type Verdict =
  /** Nothing typed yet. */
  | { kind: "empty" }
  /**
   * Right. `said` is the place the guess named (the twin, when Romania is typed for Chad);
   * `typo` is true when it was spelled wrong, for "Phillipines → Philippines".
   */
  | { kind: "right"; said: CountryCode; typo: boolean }
  /** As near the answer as to another place: "So close, check the spelling". */
  | { kind: "close" }
  /** Wrong. `said` is the place it names or is nearest to ("Not Austria"), null if none. */
  | { kind: "wrong"; said: CountryCode | null };

/** Judges a guess at the flag of `answer`. */
export function judge(guess: string, answer: CountryCode): Verdict {
  if (normalize(guess) === "") return { kind: "empty" };
  const { codes, slips: d } = nearest(guess);
  const hit = codes.find((code) => sameAnswer(code, answer));
  if (!hit) return { kind: "wrong", said: codes[0] ?? null };
  if (codes.length > 1) return { kind: "close" };
  return { kind: "right", said: hit, typo: d > 0 };
}

/**
 * True when the text is exactly one of the answer's names (or its twin's), so it can be
 * taken as typed, without pressing Go. Typos wait for Go.
 */
export function isExact(guess: string, answer: CountryCode): boolean {
  const code = EXACT.get(normalize(guess));
  return code !== undefined && sameAnswer(code, answer);
}

/** The name to show for a place. */
export function nameOf(code: CountryCode): string {
  return country(code).name;
}
