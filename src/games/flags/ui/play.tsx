"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { cryptoRandom } from "@/party/logic/random";
import { useClock } from "@/party/ui/use-clock";
import { formatDuration } from "@/ui/format";
import { CheckIcon, CloseIcon } from "@/ui/icons";

import { TWINS, type CountryCode } from "../logic/countries";
import { lookalikesOf } from "../logic/lookalikes";
import { nameOf } from "../logic/match";
import {
  currentFlag,
  missed,
  newRound,
  ROUND_FLAGS,
  score,
  totalMs,
  upcomingFlag,
  type Round,
} from "../logic/play";
import { AnswerField } from "./answer-field";
import { FlagImage, usePreload } from "./flag-src";
import { holdKeyboard, takeKeyboard } from "./keyboard";
import { SET_NAMES } from "./names";
import { chime, ding, nope, timeUp } from "./sounds";
import { actRound, recordBest, useBest } from "./stores";
import { Tip } from "./tip";
import { TIGHT, useRoom } from "./use-room";

/** A Play round: the flag, the clock and the field, then the end card. */
export function PlayScreen({ round, sound }: { round: Round; sound: boolean }) {
  const now = useClock(round.phase !== "done");
  const input = useRef<HTMLInputElement>(null);
  const preload = usePreload();
  const room = useRoom();

  // The clock runs the round out: time up, then the reveal ends.
  useEffect(() => {
    actRound({ type: "tick", now });
  }, [now]);

  // The tap that started the round opened the keyboard on a stand-in field.
  useEffect(() => takeKeyboard(input.current), [round.id]);

  const upcoming = upcomingFlag(round);
  useEffect(() => preload(upcoming), [upcoming, preload]);

  // Sounds for what just changed (Settings → Sound), never for what a reload brings back.
  const seen = useRef({ turns: round.turns.length, tries: round.tries, phase: round.phase });
  useEffect(() => {
    const before = seen.current;
    seen.current = { turns: round.turns.length, tries: round.tries, phase: round.phase };
    if (!sound) return;
    if (round.phase === "done" && before.phase !== "done") chime();
    else if (round.turns.length > before.turns) (round.turns[round.turns.length - 1].outcome === "right" ? ding : timeUp)();
    else if (round.tries > before.tries) nope();
  }, [round.turns, round.tries, round.phase, sound]);

  // A finished round counts towards the best on its set.
  useEffect(() => {
    if (round.phase === "done") recordBest(round);
  }, [round]);

  if (round.phase === "done") return <EndScreen round={round} />;

  const code = currentFlag(round)!;
  const at = round.turns.length + (round.phase === "ask" ? 1 : 0);
  const last = round.phase === "reveal" ? round.turns[round.turns.length - 1] : null;
  const style = room ? ({ "--fl-room": `${room}px` } as CSSProperties) : undefined;

  return (
    <div className={room !== null && room < TIGHT ? "fl is-playing is-tight" : "fl is-playing"} style={style}>
      <div className="fl-intro">
        <h1 className="game-title">Flags</h1>
        <p className="fl-meta">
          Play · {SET_NAMES[round.set]} · flag {Math.max(1, at)} of {round.flags.length}
        </p>
      </div>

      <div className="card fl-strip">
        <div className="fl-strip-row">
          <span className="fl-score" aria-live="polite">
            <span className="fl-score-num">{score(round)}</span>right
          </span>
          <span className="fl-strip-tools">
            <span className="fl-chip">
              Streak <b>{round.streak}</b>
            </span>
            <button
              type="button"
              className="btn"
              disabled={round.phase !== "ask"}
              onClick={() => {
                actRound({ type: "skip", now: Date.now() });
                input.current?.focus({ preventScroll: true });
              }}
            >
              Skip
            </button>
          </span>
        </div>
        <Pips round={round} />
      </div>

      <div className="fl-flag-area" onClick={() => actRound({ type: "next", now: Date.now() })}>
        <FlagImage code={code} className={last && last.outcome !== "right" ? "fl-flag is-out" : "fl-flag"} label="The flag to name" />
      </div>

      <div className="fl-under">
        <Clock round={round} now={now} />
        <p className="fl-note" role="status">
          <Note round={round} />
        </p>
        {last ? <Tip code={last.code} /> : null}
        <AnswerField
          answer={code}
          locked={round.phase !== "ask"}
          placeholder="Type the country"
          invalid={round.feedback?.kind === "wrong"}
          shake={round.tries}
          input={input}
          next="Next"
          onGuess={(text) => actRound({ type: "guess", text, now: Date.now() })}
          onNext={() => actRound({ type: "next", now: Date.now() })}
          onEscape={() => actRound({ type: "skip", now: Date.now() })}
        />
        <p className="fl-keys">Keyboard: Enter answers, Esc skips. An exact name counts as soon as you type it.</p>
      </div>
    </div>
  );
}

/** Play's 20 flags: right, missed, the one on show and the rest. */
function Pips({ round }: { round: Round }) {
  return (
    <div className="fl-pips" aria-hidden="true">
      {round.flags.map((code, i) => {
        const turn = round.turns[i];
        const state = turn ? (turn.outcome === "right" ? "right" : "missed") : i === round.turns.length ? "now" : "to-come";
        return <span key={code} data-pip={state} />;
      })}
    </div>
  );
}

/** The draining bar and the seconds left. */
function Clock({ round, now }: { round: Round; now: number }) {
  const total = round.seconds * 1000;
  const asking = round.phase === "ask";
  const last = round.turns[round.turns.length - 1];
  const left = asking ? Math.max(0, round.deadline - now) : last ? Math.max(0, total - last.ms) : 0;
  return (
    <div className="fl-clock">
      <span className="fl-clock-track" aria-hidden="true">
        {asking ? (
          // A new key per flag starts the bar again.
          <Drain key={round.shownAt} total={total} spent={now - round.shownAt} />
        ) : (
          <span className="is-still" style={{ transform: `scaleX(${left / total})` }} />
        )}
      </span>
      <span className="fl-secs" aria-label={`${Math.ceil(left / 1000)} seconds left`}>
        {Math.ceil(left / 1000)}
      </span>
    </div>
  );
}

/**
 * The bar drains as a CSS animation over the flag's seconds, smooth whatever the clock's
 * ticks. It starts as far in as the flag already is (after a reload, say), worked out once.
 */
function Drain({ total, spent }: { total: number; spent: number }) {
  const [delay] = useState(() => -Math.min(total, Math.max(0, spent)));
  return <span style={{ animationDuration: `${total}ms`, animationDelay: `${delay}ms` }} />;
}

/** What just happened, under the clock. */
function Note({ round }: { round: Round }) {
  if (round.phase === "reveal") {
    const turn = round.turns[round.turns.length - 1];
    if (turn.outcome === "right") {
      return (
        <>
          <Mark right />
          <span>
            {nameOf(turn.code)}
            {turn.typo ? <span className="fl-note-sub"> · you typed {turn.typo}</span> : null}
            {turn.said ? <span className="fl-note-sub"> · {TWINS[turn.code]?.note ?? `same flag as ${nameOf(turn.said)}`}</span> : null}
          </span>
        </>
      );
    }
    return <span>{turn.outcome === "timeout" ? `Time's up. It was ${nameOf(turn.code)}.` : `Skipped. It was ${nameOf(turn.code)}.`}</span>;
  }
  const feedback = round.feedback;
  if (!feedback) return null;
  if (feedback.kind === "close") return <span>So close, check the spelling.</span>;
  // Naming a lookalike says so, without giving the answer away.
  const code = round.flags[round.turns.length];
  const lookalike = feedback.said !== null && lookalikesOf(code).includes(feedback.said);
  return (
    <>
      <Mark right={false} />
      <span>
        {feedback.said ? `Not ${nameOf(feedback.said)}.` : "No country by that name."}
        <span className="fl-note-sub">{lookalike ? " A lookalike: look again." : " Keep trying."}</span>
      </span>
    </>
  );
}

function Mark({ right }: { right: boolean }) {
  return (
    <span className={right ? "fl-mark is-right" : "fl-mark is-wrong"} aria-hidden="true">
      {right ? <CheckIcon width={14} height={14} strokeWidth={3.2} /> : <CloseIcon width={13} height={13} strokeWidth={3.2} />}
    </span>
  );
}

/** The round over: score, best, and what was missed. */
function EndScreen({ round }: { round: Round }) {
  const best = useBest()[round.set];
  const right = score(round);
  const isBest = best?.id === round.id;
  const fastest = Math.min(...round.turns.filter((t) => t.outcome === "right").map((t) => t.ms));
  const typos = round.turns.filter((t) => t.typo).length;
  const misses = missed(round);
  const why = (code: CountryCode) => (round.turns.find((t) => t.code === code)?.outcome === "skipped" ? "skipped" : "time up");

  return (
    <div className="fl is-ended">
      <div className="fl-intro">
        <h1 className="game-title">Flags</h1>
        <p className="fl-meta">Play · {SET_NAMES[round.set]} · done</p>
      </div>

      <div className="fl-end">
        <section className="card fl-result" role="status">
          <div className="fl-result-head">
            <span className="fl-result-num">{right}</span>
            <div>
              <h2>of {ROUND_FLAGS} right</h2>
              <div className="fl-result-meta">
                {isBest ? <span className="fl-new-best">New best</span> : null}
                <span>
                  {SET_NAMES[round.set]} · {round.seconds} sec · <span className="fl-num">{formatDuration(totalMs(round))}</span>
                </span>
              </div>
            </div>
          </div>
          <dl className="fl-stats">
            <div>
              <dt>Streak</dt>
              <dd>{round.bestStreak}</dd>
            </div>
            <div>
              <dt>Fastest</dt>
              <dd>{Number.isFinite(fastest) ? `${(fastest / 1000).toFixed(1)}s` : "–"}</dd>
            </div>
            <div>
              <dt>Typos</dt>
              <dd>{typos}</dd>
            </div>
          </dl>
        </section>

        {misses.length > 0 ? (
          <section className="card section" aria-label="Missed">
            <h2 className="tape">
              Missed · <span className="tape-count">{misses.length}</span>
            </h2>
            <ul className="fl-missed">
              {misses.map((code) => (
                <li key={code}>
                  <FlagImage code={code} className="fl-mini" />
                  <span className="fl-missed-text">
                    <span className="fl-missed-name">{nameOf(code)}</span>
                    <Tip code={code} inCard />
                  </span>
                  <span className="fl-missed-why">{why(code)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="fl-end-buttons">
          <button
            type="button"
            className="btn btn-primary btn-big"
            onClick={() => {
              holdKeyboard();
              actRound({ type: "start", round: newRound(round.set, round.seconds, cryptoRandom, Date.now()) });
            }}
          >
            Play again
          </button>
          <button type="button" className="btn" onClick={() => actRound({ type: "quit" })}>
            Change
          </button>
        </div>
      </div>
    </div>
  );
}
