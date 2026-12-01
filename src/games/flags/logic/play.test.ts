import { describe, expect, it } from "vitest";

import { seeded } from "@/party/logic/random";

import { country, countriesIn } from "./countries";
import { lookalikesOf } from "./lookalikes";
import { DEFAULT_OPTIONS, changeOptions, parseOptions } from "./options";
import {
  REVEAL_MS,
  RIGHT_MS,
  ROUND_FLAGS,
  beats,
  currentFlag,
  drawFlags,
  missed,
  newRound,
  parseBest,
  parseRound,
  pool,
  reduceRound,
  resultOf,
  score,
  timeLeft,
  totalMs,
  upcomingFlag,
  withRound,
  type PlayAction,
  type Round,
} from "./play";

const T0 = 1_000_000;

function act(round: Round, ...actions: PlayAction[]): Round {
  return actions.reduce<Round>((r, a) => reduceRound(r, a)!, round);
}

/** Answers the flag on show right after `ms`, then waits out the reveal. */
function answerRight(round: Round, ms = 1000): Round {
  const now = round.shownAt + ms;
  const answered = act(round, { type: "guess", text: country(currentFlag(round)!).name, now });
  return act(answered, { type: "tick", now: answered.revealUntil });
}

function skip(round: Round, ms = 1000): Round {
  const skipped = act(round, { type: "skip", now: round.shownAt + ms });
  return act(skipped, { type: "tick", now: skipped.revealUntil });
}

describe("drawing flags", () => {
  it("draws 20 different flags from the set, the same for the same seed", () => {
    const flags = drawFlags("easy", seeded(1));
    expect(flags).toHaveLength(ROUND_FLAGS);
    expect(new Set(flags).size).toBe(ROUND_FLAGS);
    const easy = countriesIn("easy").map((c) => c.code);
    for (const code of flags) expect(easy).toContain(code);
    expect(drawFlags("easy", seeded(1))).toEqual(flags);
    expect(drawFlags("easy", seeded(2))).not.toEqual(flags);
  });

  it("draws from every place for All", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) for (const code of drawFlags("all", seeded(seed))) seen.add(code);
    expect([...seen].some((code) => country(code as never).tier === "hard")).toBe(true);
    expect([...seen].some((code) => country(code as never).tier === "easy")).toBe(true);
  });
});

describe("a round", () => {
  const start = () => newRound("easy", 8, seeded(5), T0);

  it("starts on the first flag with its deadline", () => {
    const round = start();
    expect(round.phase).toBe("ask");
    expect(currentFlag(round)).toBe(round.flags[0]);
    expect(upcomingFlag(round)).toBe(round.flags[1]);
    expect(round.deadline).toBe(T0 + 8000);
    expect(timeLeft(round, T0)).toBe(1);
    expect(timeLeft(round, T0 + 2000)).toBe(0.75);
    expect(timeLeft(round, T0 + 9000)).toBe(0);
  });

  it("takes a right answer, shows it briefly, then the next flag", () => {
    const round = start();
    const answered = act(round, { type: "guess", text: country(round.flags[0]).name.toUpperCase(), now: T0 + 2500 });
    expect(answered.phase).toBe("reveal");
    expect(answered.turns).toEqual([{ code: round.flags[0], outcome: "right", ms: 2500 }]);
    expect(answered.revealUntil).toBe(T0 + 2500 + RIGHT_MS);
    expect(currentFlag(answered)).toBe(round.flags[0]);
    expect(upcomingFlag(answered)).toBe(round.flags[1]);
    expect(act(answered, { type: "tick", now: T0 + 2600 })).toBe(answered);
    const next = act(answered, { type: "tick", now: T0 + 4000 });
    expect(next.phase).toBe("ask");
    expect(currentFlag(next)).toBe(round.flags[1]);
    expect(next.shownAt).toBe(T0 + 4000);
    expect(next.deadline).toBe(T0 + 12000);
  });

  it("says Not X for a wrong guess and lets you keep trying", () => {
    let round = start();
    const answer = round.flags[0];
    const other = countriesIn("easy").find((c) => c.code !== answer)!;
    round = act(round, { type: "guess", text: other.name, now: T0 + 1000 });
    expect(round.phase).toBe("ask");
    expect(round.tries).toBe(1);
    expect(round.feedback).toEqual({ kind: "wrong", said: other.code, typed: other.name });
    round = act(round, { type: "guess", text: "  ", now: T0 + 1500 });
    expect(round.tries).toBe(1);
    round = act(round, { type: "guess", text: country(answer).name, now: T0 + 3000 });
    expect(round.turns[0]).toEqual({ code: answer, outcome: "right", ms: 3000 });
    expect(round.feedback).toBeNull();
  });

  it("keeps a typo and the twin named, for the reveal", () => {
    const round = { ...newRound("hard", 8, seeded(1), T0), flags: ["ph", "td"] as Round["flags"] } as Round;
    let r = act(round, { type: "guess", text: "Phillipines ", now: T0 + 1000 });
    expect(r.turns[0]).toEqual({ code: "ph", outcome: "right", ms: 1000, typo: "Phillipines" });
    r = act(r, { type: "next", now: T0 + 1200 }, { type: "guess", text: "Romania", now: T0 + 2000 });
    expect(r.turns[1]).toEqual({ code: "td", outcome: "right", ms: 800, said: "ro" });
  });

  it("says close when a typo sits between two places", () => {
    const round = { ...start(), flags: ["ng"] as Round["flags"] } as Round;
    const r = act(round, { type: "guess", text: "Nigera", now: T0 + 1000 });
    expect(r.phase).toBe("ask");
    expect(r.feedback).toEqual({ kind: "close", typed: "Nigera" });
    expect(r.tries).toBe(0);
  });

  it("skips, and runs out of time, showing the answer for 1.5 s", () => {
    let round = act(start(), { type: "skip", now: T0 + 1000 });
    expect(round.turns[0]).toMatchObject({ outcome: "skipped", ms: 1000 });
    expect(round.revealUntil).toBe(T0 + 1000 + REVEAL_MS);
    round = act(round, { type: "tick", now: round.revealUntil });
    const shown = round.shownAt;
    expect(act(round, { type: "tick", now: shown + 7999 }).phase).toBe("ask");
    round = act(round, { type: "tick", now: shown + 8000 });
    expect(round.turns[1]).toMatchObject({ outcome: "timeout", ms: 8000 });
    expect(round.revealUntil).toBe(shown + 8000 + REVEAL_MS);
  });

  it("counts a guess or skip after the deadline as time up", () => {
    const round = start();
    const late = act(round, { type: "guess", text: country(round.flags[0]).name, now: T0 + 60_000 });
    expect(late.turns[0]).toMatchObject({ outcome: "timeout", ms: 8000 });
    expect(act(round, { type: "skip", now: T0 + 8000 }).turns[0].outcome).toBe("timeout");
  });

  it("ignores guesses and skips during the reveal", () => {
    const round = act(start(), { type: "skip", now: T0 + 500 });
    expect(act(round, { type: "skip", now: T0 + 600 })).toBe(round);
    expect(act(round, { type: "guess", text: "India", now: T0 + 600 })).toBe(round);
  });

  it("ends after 20 flags with the score, streaks, time and missed flags", () => {
    let round = start();
    // Right, right, right, skip, then right to the end.
    for (let i = 0; i < 3; i++) round = answerRight(round, 2000);
    round = skip(round, 500);
    for (let i = 4; i < ROUND_FLAGS; i++) {
      expect(round.phase).toBe("ask");
      round = answerRight(round, 1000);
    }
    expect(round.phase).toBe("done");
    expect(currentFlag(round)).toBeNull();
    expect(upcomingFlag(round)).toBeNull();
    expect(score(round)).toBe(19);
    expect(round.bestStreak).toBe(16);
    expect(totalMs(round)).toBe(3 * 2000 + 500 + 16 * 1000);
    expect(missed(round)).toEqual([round.flags[3]]);
    expect(resultOf(round)).toEqual({ right: 19, ms: 22_500, streak: 16, seconds: 8, id: T0 });
  });

  it("starts and quits", () => {
    const round = start();
    expect(reduceRound(null, { type: "start", round })).toBe(round);
    expect(reduceRound(round, { type: "quit" })).toBeNull();
    expect(reduceRound(null, { type: "tick", now: T0 })).toBeNull();
  });
});

describe("best per set", () => {
  const best = (right: number, ms: number) => ({ right, ms, streak: 0, seconds: 8 as const, id: 1 });

  it("is most right, then fastest", () => {
    expect(beats(best(10, 50_000), undefined)).toBe(true);
    expect(beats(best(11, 90_000), best(10, 20_000))).toBe(true);
    expect(beats(best(10, 40_000), best(10, 50_000))).toBe(true);
    expect(beats(best(10, 50_000), best(10, 50_000))).toBe(false);
    expect(beats(best(9, 1_000), best(10, 50_000))).toBe(false);
  });

  it("takes a finished round once, and only when it's better", () => {
    let round = newRound("medium", 5, seeded(9), T0);
    expect(withRound({}, round)).toEqual({});
    while (round.phase !== "done") round = skip(round, 300);
    const table = withRound({}, round);
    expect(table.medium).toEqual({ right: 0, ms: 6000, streak: 0, seconds: 5, id: T0 });
    expect(withRound(table, round)).toBe(table);
    expect(withRound({ medium: best(1, 99_000) }, round).medium).toEqual(best(1, 99_000));
  });

  it("reads back saved bests and drops bad ones", () => {
    const table = { easy: best(12, 70_000), all: best(20, 30_000) };
    expect(parseBest(JSON.stringify(table))).toEqual(table);
    expect(parseBest(null)).toEqual({});
    expect(parseBest("{")).toEqual({});
    expect(parseBest(JSON.stringify({ easy: { ...best(21, 1), seconds: 8 }, nope: best(1, 1), hard: { ...best(3, 1), seconds: 7 } }))).toEqual({});
  });
});

describe("parseRound", () => {
  it("reads back a round at every step", () => {
    let round = newRound("all", 12, seeded(4), T0);
    round = act(round, { type: "guess", text: "Atlantis", now: T0 + 500 });
    expect(parseRound(JSON.stringify(round))).toEqual(round);
    while (round.phase !== "done") {
      round = act(round, { type: "skip", now: round.shownAt + 100 });
      expect(parseRound(JSON.stringify(round))).toEqual(round);
      round = act(round, { type: "tick", now: round.revealUntil });
      expect(parseRound(JSON.stringify(round))).toEqual(round);
    }
  });

  it("drops rounds that don't add up", () => {
    const round = newRound("easy", 8, seeded(4), T0);
    const bad = (patch: Record<string, unknown>) => parseRound(JSON.stringify({ ...round, ...patch }));
    expect(parseRound(null)).toBeNull();
    expect(parseRound("[1]")).toBeNull();
    expect(bad({ set: "tiny" })).toBeNull();
    expect(bad({ seconds: 6 })).toBeNull();
    expect(bad({ flags: [] })).toBeNull();
    expect(bad({ flags: ["in", "in"] })).toBeNull();
    expect(bad({ flags: ["in", "kp"] })).toBeNull();
    expect(bad({ phase: "done" })).toBeNull();
    expect(bad({ phase: "reveal" })).toBeNull();
    expect(bad({ turns: [{ code: "xx", outcome: "right", ms: 1 }] })).toBeNull();
    expect(bad({ turns: [{ code: round.flags[0], outcome: "right", ms: 9000 }] })).toBeNull();
    expect(bad({ deadline: "soon" })).toBeNull();
  });
});

describe("the Tricky set", () => {
  it("draws only flags that have a lookalike", () => {
    const tricky = new Set(pool("tricky"));
    expect(tricky.size).toBeGreaterThanOrEqual(ROUND_FLAGS);
    for (const code of tricky) expect(lookalikesOf(code).length).toBeGreaterThan(0);
    for (const code of drawFlags("tricky", seeded(3))) expect(tricky.has(code)).toBe(true);
    expect(tricky.has("np")).toBe(false);
  });
});

describe("options", () => {
  it("default to Easy, 8 seconds, typing, sound on", () => {
    expect(DEFAULT_OPTIONS).toEqual({ set: "easy", seconds: 8, learnSet: "easy", answer: "type", way: "mixed", sound: true });
  });

  it("read back, mending bad values", () => {
    const options = { set: "tricky", seconds: 5, learnSet: "hard", answer: "choose", way: "name", sound: false };
    expect(parseOptions(JSON.stringify(options))).toEqual(options);
    expect(parseOptions(JSON.stringify({ set: "x", seconds: 7, answer: "guess", way: 2 }))).toEqual(DEFAULT_OPTIONS);
    // Before Choose, Learn had a Flip switch.
    expect(parseOptions(JSON.stringify({ flip: true }))?.answer).toBe("flip");
    expect(parseOptions(null)).toBeNull();
    expect(parseOptions("{")).toBeNull();
  });

  it("change only when something changes", () => {
    expect(changeOptions(DEFAULT_OPTIONS, { seconds: 8 })).toBe(DEFAULT_OPTIONS);
    expect(changeOptions(DEFAULT_OPTIONS, { seconds: 12 })).toEqual({ ...DEFAULT_OPTIONS, seconds: 12 });
  });
});
