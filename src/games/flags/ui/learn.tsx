"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { BulbIcon, CheckIcon, CloseIcon } from "@/ui/icons";

import { question, type Question } from "../logic/choose";
import { TIERS, countriesIn, type CountryCode, type Tier } from "../logic/countries";
import { GAPS, LEARNED_BOX, isDone, learnedCount, nextCard } from "../logic/learn";
import { judge, nameOf } from "../logic/match";
import type { AnswerBy, Way } from "../logic/options";
import { AnswerField } from "./answer-field";
import { FlagImage, usePreload } from "./flag-src";
import { takeKeyboard } from "./keyboard";
import { SET_NAMES } from "./names";
import { setOptions } from "./options-store";
import { chime, ding, nope } from "./sounds";
import { actLearn, setView, useLearn } from "./stores";
import { Tip } from "./tip";
import { TIGHT, useRoom } from "./use-room";

/** How long a right card stays up (with its tip) before the next one. A tap goes on sooner. */
const RIGHT_MS = 1600;

/** What the card on show came to. The answer is saved at once; this keeps the card up. */
type Result = {
  code: CountryCode;
  right: boolean;
  /** The place named or picked, when it's another one. */
  said: CountryCode | null;
  typo: string | null;
  /** Choose's question as it was asked, so the four stay put while the result shows. */
  asked: Question | null;
};

/** Learn: one set's flashcards, typed, flipped or picked from four, until every flag is learned. */
export function LearnScreen({ tier, answer: by, way, sound }: { tier: Tier; answer: AnswerBy; way: Way; sound: boolean }) {
  const learn = useLearn();
  const [result, setResult] = useState<Result | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [hinted, setHinted] = useState(false);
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
  const asked = by === "choose" ? (result?.asked ?? question(code, tier, way, learn[tier].shown)) : null;

  // The tap that opened Learn opened the keyboard on a stand-in field.
  useEffect(() => takeKeyboard(input.current), []);

  // A right card stays up a moment, then the next card.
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
    actLearn({ type: "answer", tier, code, right, hinted });
    setClose(false);
    setFlipped(false);
    setHinted(false);
    if (sound) (right ? ding : nope)();
    setResult({ code, right, said: said === code ? null : said, typo, asked });
    // A wrong card shows the two flags side by side: put the keyboard away to see them.
    if (!right) input.current?.blur();
  }

  /** "I know it": learned at once, straight on to the next card. */
  function know() {
    actLearn({ type: "know", tier, code });
    setClose(false);
    setFlipped(false);
    setHinted(false);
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

  const typing = by === "type";
  const reading = !typing || (result !== null && !result.right);
  const tight = room !== null && room < TIGHT;
  const style = room ? ({ "--fl-room": `${room}px` } as CSSProperties) : undefined;
  const showFlag = asked?.way !== "name";

  return (
    <div className={`fl ${reading ? "is-reading" : "is-playing"}${tight ? " is-tight" : ""}`} style={style}>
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
            {by !== "flip" ? (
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

      {showFlag ? (
        <div className="fl-flag-area" onClick={result?.right ? () => setResult(null) : undefined}>
          <FlagImage code={code} className="fl-flag" label="The flag to name" />
        </div>
      ) : (
        <div className="fl-flag-area">
          <div className="card fl-ask">
            <span className="fl-ask-label">Which flag is</span>
            <span className="fl-ask-name">{nameOf(code)}</span>
          </div>
        </div>
      )}

      <div className="fl-under">
        {result ? null : <Boxes box={box} hinted={hinted} onHint={() => setHinted(true)} onKnow={know} />}
        {hinted && !result ? <Tip code={code} /> : null}

        {asked ? (
          <ChooseCard asked={asked} result={result} onPick={(picked) => answer(picked === code, picked, null)} onNext={next} />
        ) : by === "flip" ? (
          flipped ? (
            <section className="card fl-reveal">
              <p className="fl-flip-name">{nameOf(code)}</p>
              <Tip code={code} inCard />
              <div className="fl-two">
                <button type="button" className="btn" onClick={() => answer(false, null, null)}>
                  Missed it
                </button>
                <button type="button" className="btn btn-primary" onClick={() => answer(true, code, null)}>
                  Knew it
                </button>
              </div>
            </section>
          ) : result?.right ? (
            <RightNote code={code} typo={null} />
          ) : result ? null : (
            <>
              <p className="fl-hint">Say the country in your head, then flip.</p>
              <button type="button" className="btn btn-primary btn-big" onClick={() => setFlipped(true)}>
                Flip
              </button>
            </>
          )
        ) : (
          <>
            {result?.right ? (
              <RightNote code={code} typo={result.typo} />
            ) : (
              <p className="fl-note" role="status">
                {close ? "So close, check the spelling." : null}
              </p>
            )}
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

      {result && !result.right && !asked ? (
        <div className="fl-panel">
          <Reveal result={result} onNext={next} />
        </div>
      ) : null}
    </div>
  );
}

/** Right: the name, any typo, and the tip. */
function RightNote({ code, typo }: { code: CountryCode; typo: string | null }) {
  return (
    <>
      <p className="fl-note" role="status">
        <span className="fl-mark is-right" aria-hidden="true">
          <CheckIcon width={14} height={14} strokeWidth={3.2} />
        </span>
        <span>
          {nameOf(code)}
          {typo ? <span className="fl-note-sub"> · you typed {typo}</span> : null}
        </span>
      </p>
      <Tip code={code} />
    </>
  );
}

/** This flag's boxes (four dots to learned), Hint, and I know it for a flag you'll never forget. */
function Boxes({
  box,
  hinted,
  onHint,
  onKnow,
}: {
  box: number | undefined;
  hinted: boolean;
  onHint: () => void;
  onKnow: () => void;
}) {
  const text =
    box === undefined
      ? "A new flag"
      : box >= LEARNED_BOX
        ? "Learned"
        : box === 0
          ? "Missed last time"
          : `Right ${box === 1 ? "once" : box === 2 ? "twice" : `${box} times`} · ${LEARNED_BOX - box} to go`;
  return (
    <div className="fl-boxes">
      <span className="fl-boxes-dots" aria-hidden="true">
        {Array.from({ length: LEARNED_BOX }, (_, i) => (
          <span key={i} className={box !== undefined && i < box ? "is-on" : undefined} />
        ))}
      </span>
      <span className="fl-boxes-text">{text}</span>
      {!hinted ? (
        <button type="button" className="btn fl-know" onClick={onHint} title="Show the tip first. A right answer then doesn't move the flag on.">
          <BulbIcon width={14} height={14} strokeWidth={2.6} />
          Hint
        </button>
      ) : null}
      {box === undefined || box < LEARNED_BOX ? (
        <button type="button" className="btn fl-know" onClick={onKnow}>
          <CheckIcon width={14} height={14} strokeWidth={3} />I know it
        </button>
      ) : null}
    </div>
  );
}

/** Choose: four countries for the flag, or four flags for the country. */
function ChooseCard({
  asked,
  result,
  onPick,
  onNext,
}: {
  asked: Question;
  result: Result | null;
  onPick: (code: CountryCode) => void;
  onNext: () => void;
}) {
  const picked = result ? (result.said ?? (result.right ? asked.answer : null)) : null;
  const stateOf = (code: CountryCode) => (!result ? undefined : code === asked.answer ? "right" : code === picked ? "wrong" : "dim");
  return (
    <>
      <div
        className={asked.way === "flag" ? "fl-options" : "fl-options is-flags"}
        role="group"
        aria-label={asked.way === "flag" ? "Which country?" : "Which flag?"}
      >
        {asked.options.map((code, i) => (
          <button
            key={code}
            type="button"
            className="fl-option"
            data-state={stateOf(code)}
            disabled={result !== null}
            aria-label={asked.way === "name" ? (result ? nameOf(code) : `Flag ${i + 1}`) : undefined}
            onClick={() => onPick(code)}
          >
            {asked.way === "flag" ? (
              <>
                {stateOf(code) === "right" ? <CheckIcon width={15} height={15} strokeWidth={3.2} /> : null}
                {stateOf(code) === "wrong" ? <CloseIcon width={13} height={13} strokeWidth={3.2} className="fl-option-x" /> : null}
                {nameOf(code)}
              </>
            ) : (
              <>
                <FlagImage code={code} className="fl-option-flag" />
                {result ? <span className="fl-option-name">{nameOf(code)}</span> : null}
              </>
            )}
          </button>
        ))}
      </div>
      {result ? <Tip code={asked.answer} /> : null}
      {result && !result.right ? (
        <div className="fl-next">
          <p className="fl-twin">
            {nameOf(asked.answer)} comes back in {GAPS[0]} cards.
          </p>
          <button type="button" className="btn btn-primary btn-big" onClick={onNext} autoFocus>
            Next card
          </button>
        </div>
      ) : null}
    </>
  );
}

/** A wrong typed or flipped card: the answer, the flag you named next to it, and the tip. */
function Reveal({ result, onNext }: { result: Result; onNext: () => void }) {
  return (
    <section className="card fl-reveal" role="status">
      <h2>It&apos;s {nameOf(result.code)}</h2>
      {result.said ? (
        <>
          <p>You said {nameOf(result.said)}. Side by side:</p>
          <div className="fl-pair">
            {[result.code, result.said].map((code) => (
              <figure key={code}>
                <FlagImage code={code} className="fl-mini" />
                <figcaption>{nameOf(code)}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ) : null}
      <Tip code={result.code} inCard />
      <p>
        {nameOf(result.code)} comes back in {GAPS[0]} cards.
      </p>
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
          <p>Each one right four times in a row, further apart each time, or marked I know it.</p>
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
