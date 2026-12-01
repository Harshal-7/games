"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { CheckIcon } from "@/ui/icons";

import { TIERS, TWINS, countriesIn, twinOf, type CountryCode, type Tier } from "../logic/countries";
import { LEARNED_BOX, isDone, learnedCount, nextCard } from "../logic/learn";
import { judge, nameOf } from "../logic/match";
import { RIGHT_MS } from "../logic/play";
import { AnswerField } from "./answer-field";
import { FlagImage, usePreload } from "./flag-src";
import { takeKeyboard } from "./keyboard";
import { SET_NAMES } from "./names";
import { setOptions } from "./options-store";
import { chime, ding, nope } from "./sounds";
import { actLearn, setView, useLearn } from "./stores";
import { TIGHT, useRoom } from "./use-room";

/** What the card on show came to. The answer is saved at once; this keeps the card up. */
type Result = { code: CountryCode; right: boolean; said: CountryCode | null; typo: string | null };

/** Learn: one set's flashcards, typed (or flipped), until every flag is learned. */
export function LearnScreen({ tier, flip, sound }: { tier: Tier; flip: boolean; sound: boolean }) {
  const learn = useLearn();
  const [result, setResult] = useState<Result | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [close, setClose] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const preload = usePreload();
  const room = useRoom();

  const total = countriesIn(tier).length;
  const learned = learnedCount(learn, tier);
  const done = isDone(learn, tier);
  const code = result?.code ?? nextCard(learn, tier);
  const box = learn[tier].cards[code]?.box;

  // The tap that opened Learn opened the keyboard on a stand-in field.
  useEffect(() => takeKeyboard(input.current), []);

  // A right answer stays up a moment, then the next card.
  useEffect(() => {
    if (!result?.right) return;
    const id = window.setTimeout(() => setResult(null), RIGHT_MS);
    return () => window.clearTimeout(id);
  }, [result]);

  // The next card's picture, while this one is up.
  const upcoming = result ? nextCard(learn, tier) : null;
  useEffect(() => preload(upcoming), [upcoming, preload]);

  // The set just learned: a chime.
  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current && sound) chime();
    wasDone.current = done;
  }, [done, sound]);

  function answer(right: boolean, said: CountryCode | null, typo: string | null) {
    actLearn({ type: "answer", tier, code, right });
    setClose(false);
    if (sound) (right ? ding : nope)();
    if (flip) return;
    setResult({ code, right, said, typo });
    // A wrong card puts both flags side by side: put the keyboard away to see them.
    if (!right) input.current?.blur();
  }

  /** "I know it": learned at once, straight on to the next card. */
  function know() {
    actLearn({ type: "know", tier, code });
    setClose(false);
    setFlipped(false);
    if (sound) ding();
    input.current?.focus({ preventScroll: true });
  }

  function guess(text: string) {
    const verdict = judge(text, code);
    if (verdict.kind === "empty") return;
    if (verdict.kind === "close") setClose(true);
    else if (verdict.kind === "right") answer(true, verdict.said, verdict.typo ? text.trim() : null);
    else answer(false, verdict.said, null);
  }

  function next() {
    setResult(null);
    // Inside the tap, so a phone brings the keyboard back.
    input.current?.focus({ preventScroll: true });
  }

  if (done && !reviewing && !result) {
    return <SetDone tier={tier} total={total} onReview={() => setReviewing(true)} />;
  }

  const reading = flip || (result !== null && !result.right);
  const style = room ? ({ "--fl-room": `${room}px` } as CSSProperties) : undefined;

  return (
    <div className={`fl ${reading ? "is-reading" : "is-playing"}${room !== null && room < TIGHT ? " is-tight" : ""}`} style={style}>
      <div className="fl-intro">
        <h1 className="game-title">Flags</h1>
        <p className="fl-meta">
          Learn · {SET_NAMES[tier]}
          {done ? " · keeping them fresh" : ""}
        </p>
      </div>

      <div className="card fl-strip">
        <div className="fl-strip-row">
          <span className="fl-score" aria-live="polite">
            <span className="fl-score-num">{learned}</span>of {total} learned
          </span>
          <span className="fl-strip-tools">
            {!flip ? (
              <button type="button" className="btn" disabled={result !== null} onClick={() => answer(false, null, null)}>
                Show me
              </button>
            ) : null}
            <button type="button" className="btn" onClick={() => setView("start")}>
              Stop
            </button>
          </span>
        </div>
        <span className="fl-bar" aria-hidden="true">
          <span style={{ width: `${(learned / total) * 100}%` }} />
        </span>
      </div>

      <div className="fl-flag-area" onClick={result?.right ? () => setResult(null) : undefined}>
        <FlagImage code={code} className="fl-flag" label="The flag to name" />
      </div>

      <div className="fl-under">
        {flip ? (
          flipped ? (
            <section className="card fl-reveal">
              <p className="fl-flip-name">{nameOf(code)}</p>
              {TWINS[code] ? <p className="fl-twin">{TWINS[code].note}</p> : null}
              <div className="fl-two">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    answer(false, null, null);
                    setFlipped(false);
                  }}
                >
                  Missed it
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    answer(true, code, null);
                    setFlipped(false);
                  }}
                >
                  Knew it
                </button>
              </div>
            </section>
          ) : (
            <>
              <Boxes box={box} onKnow={know} />
              <p className="fl-hint">Say the country in your head, then flip.</p>
              <button type="button" className="btn btn-primary btn-big" onClick={() => setFlipped(true)}>
                Flip
              </button>
            </>
          )
        ) : (
          <>
            {result ? null : <Boxes box={box} onKnow={know} />}
            <p className="fl-note" role="status">
              {result?.right ? (
                <>
                  <span className="fl-mark is-right" aria-hidden="true">
                    <CheckIcon width={14} height={14} strokeWidth={3.2} />
                  </span>
                  <span>
                    {nameOf(code)}
                    {result.typo ? <span className="fl-note-sub"> · you typed {result.typo}</span> : null}
                  </span>
                </>
              ) : close ? (
                "So close, check the spelling."
              ) : null}
            </p>
            <AnswerField
              answer={code}
              locked={result !== null}
              placeholder="Which country?"
              invalid={false}
              shake={0}
              input={input}
              next="Next"
              onGuess={guess}
              onNext={next}
            />
          </>
        )}
      </div>

      {result && !result.right ? (
        <div className="fl-panel">
          <Reveal result={result} onNext={next} />
        </div>
      ) : null}
    </div>
  );
}

/** This flag's boxes: four dots to learned, and I know it for a flag you'll never forget. */
function Boxes({ box, onKnow }: { box: number | undefined; onKnow: () => void }) {
  const text =
    box === undefined
      ? "A new flag"
      : box >= LEARNED_BOX
        ? "Learned"
        : box === 0
          ? "Missed last time"
          : `Right ${box === 1 ? "once" : box === 2 ? "twice" : `${box} times`} · ${LEARNED_BOX - box} to go`;
  return (
    <p className="fl-boxes">
      <span className="fl-boxes-dots" aria-hidden="true">
        {Array.from({ length: LEARNED_BOX }, (_, i) => (
          <span key={i} className={box !== undefined && i < box ? "is-on" : undefined} />
        ))}
      </span>
      <span className="fl-boxes-text">{text}</span>
      {box === undefined || box < LEARNED_BOX ? (
        <button type="button" className="btn fl-know" onClick={onKnow}>
          <CheckIcon width={14} height={14} strokeWidth={3} />I know it
        </button>
      ) : null}
    </p>
  );
}

/** A wrong card: the answer, and the flag you named next to it. */
function Reveal({ result, onNext }: { result: Result; onNext: () => void }) {
  const said = result.said && result.said !== result.code ? result.said : null;
  return (
    <section className="card fl-reveal" role="status">
      <h2>It&apos;s {nameOf(result.code)}</h2>
      {said ? (
        <>
          <p>You said {nameOf(said)}. Side by side:</p>
          <div className="fl-pair">
            {[result.code, said].map((code) => (
              <figure key={code}>
                <FlagImage code={code} className="fl-mini" />
                <figcaption>{nameOf(code)}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ) : null}
      {twinOf(result.code) ? <p className="fl-twin">{TWINS[result.code]!.note}</p> : null}
      <p>{nameOf(result.code)} comes back in 3 cards.</p>
      <button type="button" className="btn btn-primary btn-big" onClick={onNext} autoFocus>
        Next card
      </button>
    </section>
  );
}

/** Every flag in the set learned. */
function SetDone({ tier, total, onReview }: { tier: Tier; total: number; onReview: () => void }) {
  const next = TIERS[TIERS.indexOf(tier) + 1];
  return (
    <div className="fl is-ended">
      <div className="fl-intro">
        <h1 className="game-title">Flags</h1>
        <p className="fl-meta">Learn · {SET_NAMES[tier]} · done</p>
      </div>
      <div className="fl-done">
        <section className="card" role="status">
          <div className="fl-done-head">
            <span className="fl-done-mark" aria-hidden="true">
              <CheckIcon width={22} height={22} strokeWidth={2.8} />
            </span>
            <h2>
              You know all {total} {SET_NAMES[tier]} flags
            </h2>
          </div>
          <span className="fl-bar" aria-hidden="true">
            <span style={{ width: "100%" }} />
          </span>
          <p>Each one right four times in a row, further apart each time.</p>
          {next ? (
            <button type="button" className="btn btn-primary btn-big" onClick={() => setOptions({ learnSet: next })}>
              Start {SET_NAMES[next]}
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-big" onClick={() => setView("start")}>
              Back to the start
            </button>
          )}
          <button type="button" className="btn" onClick={onReview}>
            Keep them fresh
          </button>
        </section>
        <p className="fl-done-note">Keep them fresh mixes the flags you know, so they stay known. Missed ones go back to learning.</p>
      </div>
    </div>
  );
}
