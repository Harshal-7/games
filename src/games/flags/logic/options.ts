import { TIERS, type Tier } from "./countries";
import { SECONDS, isPlaySet, type PlaySet, type Seconds } from "./play";

/** Flags' choices, kept between visits as games:flags:options:v1. */
export type Options = {
  /** Play's set and time per flag. */
  set: PlaySet;
  seconds: Seconds;
  /** Learn's set, and the Flip switch ("Knew it" / "Missed it" instead of typing). */
  learnSet: Tier;
  flip: boolean;
  sound: boolean;
};

export const DEFAULT_OPTIONS: Options = { set: "easy", seconds: 8, learnSet: "easy", flip: false, sound: true };

export function parseOptions(raw: string | null): Options | null {
  try {
    const data = JSON.parse(raw ?? "null") as unknown;
    if (!data || typeof data !== "object") return null;
    const { set, seconds, learnSet, flip, sound } = data as Record<string, unknown>;
    return {
      set: isPlaySet(set) ? set : DEFAULT_OPTIONS.set,
      seconds: SECONDS.includes(seconds as Seconds) ? (seconds as Seconds) : DEFAULT_OPTIONS.seconds,
      learnSet: TIERS.includes(learnSet as Tier) ? (learnSet as Tier) : DEFAULT_OPTIONS.learnSet,
      flip: typeof flip === "boolean" ? flip : DEFAULT_OPTIONS.flip,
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
