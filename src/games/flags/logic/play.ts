import type { Rng } from "@/party/logic/random";

import { COUNTRIES, TIERS, countriesIn, isCountryCode, type CountryCode, type Tier } from "./countries";
import { LOOKALIKES } from "./lookalikes";
import { judge } from "./match";

/**
 * Play: a round of 20 flags, a few seconds each. Wrong guesses shake and you keep trying
 * until time's up; Skip or time up shows the answer for 1.5 s. Every timer runs off a
 * deadline set from the `now` the screen passes in, so a reload or a slow phone never
 * stretches it. The round in progress is saved as games:flags:run:v1; best scores as
 * games:flags:best:v1.
 */

/** A tier, every place, or Tricky: only flags that have a lookalike. */
export type PlaySet = Tier | "all" | "tricky";

export const PLAY_SETS: readonly PlaySet[] = [...TIERS, "all", "tricky"];

/** Every flag in a lookalike group, most famous first. */
const TRICKY = new Set<CountryCode>(LOOKALIKES.flat());

export type Seconds = 5 | 8 | 12;

export const SECONDS: readonly Seconds[] = [5, 8, 12];

export const ROUND_FLAGS = 20;

/** How long the answer shows after Skip or time up. */
export const REVEAL_MS = 1500;

/** How long a right answer shows ("Phillipines → Philippines") before the next flag. */
export const RIGHT_MS = 800;

export type Outcome = "right" | "skipped" | "timeout";

export type Turn = {
  code: CountryCode;
  outcome: Outcome;
  /** From the flag showing to the answer, at most the time per flag. */
  ms: number;
  /** For a right answer: the place named (the twin, for Romania on Chad's flag). */
  said?: CountryCode;
  /** For a right answer typed with a slip: what was typed. */
  typo?: string;
};

/** What the field says after a guess that didn't land. */
export type Feedback =
  /** "Not Austria"; `said` is null when it's near no place at all. */
  | { kind: "wrong"; said: CountryCode | null; typed: string }
  /** "So close, check the spelling". */
  | { kind: "close"; typed: string };

export type Round = {
  /** When the round started; tells the end card that a best is this round's. */
  id: number;
  set: PlaySet;
  seconds: Seconds;
  flags: readonly CountryCode[];
  /** Flags done, in order; the one on show is flags[turns.length]. */
  turns: readonly Turn[];
  /** ask: the flag is up; reveal: the answer shows (the last turn's); done: the end card. */
  phase: "ask" | "reveal" | "done";
  /** When the flag on show appeared. */
  shownAt: number;
  /** When its time runs out. */
  deadline: number;
  /** When the reveal ends. */
  revealUntil: number;
  /** Wrong guesses at this flag, to key the shake. */
  tries: number;
  feedback: Feedback | null;
  streak: number;
  bestStreak: number;
};

/** The places a set draws from. */
export function pool(set: PlaySet): readonly CountryCode[] {
  if (set === "tricky") return COUNTRIES.filter((c) => TRICKY.has(c.code)).map((c) => c.code);
  return (set === "all" ? COUNTRIES : countriesIn(set)).map((c) => c.code);
}

/** `count` different flags from the set, in random order. */
export function drawFlags(set: PlaySet, rng: Rng, count = ROUND_FLAGS): CountryCode[] {
  const codes = [...pool(set)];
  const n = Math.min(count, codes.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (codes.length - i));
    [codes[i], codes[j]] = [codes[j], codes[i]];
  }
  return codes.slice(0, n);
}

export function newRound(set: PlaySet, seconds: Seconds, rng: Rng, now: number): Round {
  return {
    id: now,
    set,
    seconds,
    flags: drawFlags(set, rng),
    turns: [],
    phase: "ask",
    shownAt: now,
    deadline: now + seconds * 1000,
    revealUntil: 0,
    tries: 0,
    feedback: null,
    streak: 0,
    bestStreak: 0,
  };
}

/** The flag on show (during the reveal, the one just answered); null at the end. */
export function currentFlag(round: Round): CountryCode | null {
  if (round.phase === "done") return null;
  return round.phase === "reveal" ? round.turns[round.turns.length - 1].code : round.flags[round.turns.length];
}

/** The flag after the one on show, to preload its picture. */
export function upcomingFlag(round: Round): CountryCode | null {
  const next = round.turns.length + (round.phase === "ask" ? 1 : 0);
  return round.phase === "done" ? null : (round.flags[next] ?? null);
}

/** Share of the time left on the flag on show, 1 down to 0, for the draining bar. */
export function timeLeft(round: Round, now: number): number {
  if (round.phase !== "ask") return 0;
  return Math.max(0, Math.min(1, (round.deadline - now) / (round.seconds * 1000)));
}

export type PlayAction =
  | { type: "start"; round: Round }
  | { type: "quit" }
  /** A guess: on Go, or as soon as `isExact` says the text is a whole right name. */
  | { type: "guess"; text: string; now: number }
  | { type: "skip"; now: number }
  /** Runs out the time and ends the reveal; send it from the screen's clock. */
  | { type: "tick"; now: number }
  /** Ends the reveal early (a tap). */
  | { type: "next"; now: number };

function finish(round: Round, outcome: Outcome, now: number, extra: Partial<Turn> = {}): Round {
  const code = round.flags[round.turns.length];
  const ms = Math.max(0, Math.min(now - round.shownAt, round.seconds * 1000));
  const streak = outcome === "right" ? round.streak + 1 : 0;
  return {
    ...round,
    turns: [...round.turns, { code, outcome, ms, ...extra }],
    phase: "reveal",
    revealUntil: now + (outcome === "right" ? RIGHT_MS : REVEAL_MS),
    feedback: null,
    streak,
    bestStreak: Math.max(round.bestStreak, streak),
  };
}

function advance(round: Round, now: number): Round {
  if (round.turns.length >= round.flags.length) return { ...round, phase: "done" };
  return { ...round, phase: "ask", shownAt: now, deadline: now + round.seconds * 1000, tries: 0, feedback: null };
}

function guess(round: Round, text: string, now: number): Round {
  if (round.phase !== "ask") return round;
  if (now >= round.deadline) return finish(round, "timeout", now);
  const code = round.flags[round.turns.length];
  const verdict = judge(text, code);
  const typed = text.trim();
  switch (verdict.kind) {
    case "empty":
      return round;
    case "right":
      return finish(round, "right", now, {
        ...(verdict.said !== code && { said: verdict.said }),
        ...(verdict.typo && { typo: typed }),
      });
    case "close":
      return { ...round, feedback: { kind: "close", typed } };
    case "wrong":
      return { ...round, tries: round.tries + 1, feedback: { kind: "wrong", said: verdict.said, typed } };
  }
}

export function reduceRound(round: Round | null, action: PlayAction): Round | null {
  if (action.type === "start") return action.round;
  if (action.type === "quit") return null;
  if (!round) return null;
  switch (action.type) {
    case "guess":
      return guess(round, action.text, action.now);
    case "skip":
      if (round.phase !== "ask") return round;
      return finish(round, action.now >= round.deadline ? "timeout" : "skipped", action.now);
    case "tick":
      if (round.phase === "ask" && action.now >= round.deadline) return finish(round, "timeout", action.now);
      if (round.phase === "reveal" && action.now >= round.revealUntil) return advance(round, action.now);
      return round;
    case "next":
      return round.phase === "reveal" ? advance(round, action.now) : round;
  }
}

/** Flags right so far. */
export function score(round: Round): number {
  return round.turns.filter((t) => t.outcome === "right").length;
}

/** Time spent on all flags so far; a skip counts its time, a time up the full time. */
export function totalMs(round: Round): number {
  return round.turns.reduce((sum, t) => sum + t.ms, 0);
}

/** The flags skipped or timed out, for the end card. */
export function missed(round: Round): CountryCode[] {
  return round.turns.filter((t) => t.outcome !== "right").map((t) => t.code);
}

/** A finished round's result, as kept for the best. */
export type Best = { right: number; ms: number; streak: number; seconds: Seconds; id: number };

export type BestTable = Partial<Record<PlaySet, Best>>;

export function resultOf(round: Round): Best | null {
  if (round.phase !== "done") return null;
  return { right: score(round), ms: totalMs(round), streak: round.bestStreak, seconds: round.seconds, id: round.id };
}

/** Most right first, then the faster. */
export function beats(run: Best, current: Best | undefined): boolean {
  if (!current) return true;
  if (run.right !== current.right) return run.right > current.right;
  return run.ms < current.ms;
}

/** The table with a finished round added, or the same table when it isn't a best. */
export function withRound(table: BestTable, round: Round): BestTable {
  const run = resultOf(round);
  if (!run || table[round.set]?.id === run.id) return table;
  return beats(run, table[round.set]) ? { ...table, [round.set]: run } : table;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isSeconds(value: unknown): value is Seconds {
  return SECONDS.includes(value as Seconds);
}

export function isPlaySet(value: unknown): value is PlaySet {
  return PLAY_SETS.includes(value as PlaySet);
}

/** Reads a saved best table, dropping anything malformed. */
export function parseBest(raw: string | null): BestTable {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!data || typeof data !== "object") return {};
  const table: BestTable = {};
  for (const [set, value] of Object.entries(data)) {
    if (!isPlaySet(set) || !value || typeof value !== "object") continue;
    const { right, ms, streak, seconds, id } = value as Record<string, unknown>;
    if ([right, ms, streak, id].every(isCount) && isSeconds(seconds) && (right as number) <= ROUND_FLAGS) {
      table[set] = { right, ms, streak, seconds, id } as Best;
    }
  }
  return table;
}

function parseTurn(data: unknown, code: CountryCode, seconds: Seconds): Turn | null {
  if (!data || typeof data !== "object") return null;
  const { code: c, outcome, ms, said, typo } = data as Record<string, unknown>;
  if (c !== code || !isCount(ms) || ms > seconds * 1000) return null;
  if (outcome !== "right" && outcome !== "skipped" && outcome !== "timeout") return null;
  const turn: Turn = { code, outcome, ms };
  if (outcome === "right" && isCountryCode(said)) turn.said = said;
  if (outcome === "right" && typeof typo === "string") turn.typo = typo;
  return turn;
}

function parseFeedback(data: unknown): Feedback | null {
  if (!data || typeof data !== "object") return null;
  const { kind, said, typed } = data as Record<string, unknown>;
  if (typeof typed !== "string") return null;
  if (kind === "close") return { kind, typed };
  if (kind === "wrong" && (said === null || isCountryCode(said))) return { kind, said, typed };
  return null;
}

/** Reads a saved round; null (no round) when it doesn't add up. */
export function parseRound(raw: string | null): Round | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const r = data as Record<string, unknown>;
  const { id, set, seconds, flags, turns, phase, shownAt, deadline, revealUntil, tries, feedback, streak, bestStreak } = r;
  if (!isPlaySet(set) || !isSeconds(seconds)) return null;
  if (![id, shownAt, deadline, revealUntil, tries, streak, bestStreak].every(isCount)) return null;
  if (!Array.isArray(flags) || flags.length === 0 || flags.length > ROUND_FLAGS) return null;
  const inSet = new Set(pool(set));
  if (!flags.every((code) => isCountryCode(code) && inSet.has(code)) || new Set(flags).size !== flags.length) return null;
  if (!Array.isArray(turns) || turns.length > flags.length) return null;
  const parsedTurns = turns.map((t, i) => parseTurn(t, flags[i], seconds));
  if (parsedTurns.some((t) => t === null)) return null;
  const done = parsedTurns.length === flags.length;
  if (phase !== "ask" && phase !== "reveal" && phase !== "done") return null;
  // Asking needs a flag left, the end card every flag done, a reveal a turn to show.
  if (phase === "ask" ? done : phase === "done" ? !done : parsedTurns.length === 0) return null;
  return {
    id: id as number,
    set,
    seconds,
    flags,
    turns: parsedTurns as Turn[],
    phase,
    shownAt: shownAt as number,
    deadline: deadline as number,
    revealUntil: revealUntil as number,
    tries: tries as number,
    feedback: phase === "ask" ? parseFeedback(feedback) : null,
    streak: streak as number,
    bestStreak: Math.max(bestStreak as number, streak as number),
  };
}
