import { TIERS, type Tier } from "./countries";
import { SECONDS, isPlaySet, type PlaySet, type Seconds } from "./play";

/** How Learn's cards are answered: typed, flipped and self-marked, or picked from four. */
export type AnswerBy = "type" | "flip" | "choose";
export const ANSWER_BY: readonly AnswerBy[] = ["type", "flip", "choose"];

/** Choose's questions: a flag and four countries, a country and four flags, or both mixed. */
export type Way = "flag" | "name" | "mixed";
export const WAYS: readonly Way[] = ["flag", "name", "mixed"];

/** Flags' choices, kept between visits as games:flags:options:v1. */
export type Options = {
  /** Play's set and time per flag. */
  set: PlaySet;
  seconds: Seconds;
  /** Learn's set, how its cards are answered, and which way Choose asks. */
  learnSet: Tier;
  answer: AnswerBy;
  way: Way;
  sound: boolean;
};

export const DEFAULT_OPTIONS: Options = { set: "easy", seconds: 8, learnSet: "easy", answer: "type", way: "mixed", sound: true };

export function parseOptions(raw: string | null): Options | null {
  try {
    const data = JSON.parse(raw ?? "null") as unknown;
    if (!data || typeof data !== "object") return null;
    const { set, seconds, learnSet, answer, way, flip, sound } = data as Record<string, unknown>;
    return {
      set: isPlaySet(set) ? set : DEFAULT_OPTIONS.set,
      seconds: SECONDS.includes(seconds as Seconds) ? (seconds as Seconds) : DEFAULT_OPTIONS.seconds,
      learnSet: TIERS.includes(learnSet as Tier) ? (learnSet as Tier) : DEFAULT_OPTIONS.learnSet,
      // Saves from before Choose had a Flip switch instead.
      answer: ANSWER_BY.includes(answer as AnswerBy) ? (answer as AnswerBy) : flip === true ? "flip" : DEFAULT_OPTIONS.answer,
      way: WAYS.includes(way as Way) ? (way as Way) : DEFAULT_OPTIONS.way,
      sound: typeof sound === "boolean" ? sound : DEFAULT_OPTIONS.sound,
    };
  } catch {
    return null;
  }
}

/** The options with a change, or the same object when nothing changes. */
export function changeOptions(options: Options, patch: Partial<Options>): Options {
  const keys = Object.keys(patch) as (keyof Options)[];
  return keys.every((key) => patch[key] === undefined || patch[key] === options[key]) ? options : { ...options, ...patch };
}
