"use client";

import { useId } from "react";

import { cryptoRandom } from "@/party/logic/random";
import { formatDuration } from "@/ui/format";

import { TIERS, countriesIn } from "../logic/countries";
import { learnedCount } from "../logic/learn";
import { ANSWER_BY, WAYS, type Options } from "../logic/options";
import { newRound, PLAY_SETS, ROUND_FLAGS, SECONDS } from "../logic/play";
import { holdKeyboard } from "./keyboard";
import { ANSWER_NAMES, SET_NAMES, WAY_NAMES } from "./names";
import { setOptions } from "./options-store";
import { actRound, setView, useBest, useLearn } from "./stores";

/** Play or Learn, as the FlagsStart board. */
export function StartScreen({ options }: { options: Options }) {
  const best = useBest()[options.set];
  const learn = useLearn();
  const ids = useId();

  function play() {
    holdKeyboard();
    actRound({ type: "start", round: newRound(options.set, options.seconds, cryptoRandom, Date.now()) });
  }

  return (
    <div className="fl is-start">
      <div className="fl-intro">
        <h1 className="game-title">Flags</h1>
        <p className="game-blurb">See a flag, name the country. Play for speed, or Learn a set until you know every flag. Spelling is forgiven.</p>
      </div>

      <div className="fl-start">
        <section className="card section" aria-labelledby={`${ids}-play`}>
          <h2 className="tape is-game" id={`${ids}-play`}>
            Play
          </h2>
          <p className="fl-start-note">{ROUND_FLAGS} flags against the clock. Type the country before time runs out.</p>
          <div>
            <span className="field-label fl-field-label" id={`${ids}-set`}>
              Flags
            </span>
            <div className="seg fl-seg-five" role="radiogroup" aria-labelledby={`${ids}-set`}>
              {PLAY_SETS.map((set) => (
                <button key={set} type="button" role="radio" aria-checked={set === options.set} onClick={() => setOptions({ set })}>
                  {SET_NAMES[set]}
                </button>
              ))}
            </div>
            {options.set === "tricky" ? <p className="fl-seg-note">Only flags that look like another one.</p> : null}
          </div>
          <div>
            <span className="field-label fl-field-label" id={`${ids}-time`}>
              Time per flag
            </span>
            <div className="seg" role="radiogroup" aria-labelledby={`${ids}-time`}>
              {SECONDS.map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  role="radio"
                  aria-checked={seconds === options.seconds}
                  onClick={() => setOptions({ seconds })}
                >
                  {seconds} sec
                </button>
              ))}
            </div>
          </div>
          <p className="fl-best">
            {best ? (
              <span>
                Best on {SET_NAMES[options.set]}:{" "}
                <strong>
                  {best.right} of {ROUND_FLAGS}
                </strong>{" "}
                · <span className="fl-num">{formatDuration(best.ms)}</span> · {best.seconds} sec
              </span>
            ) : (
              `No best on ${SET_NAMES[options.set]} yet.`
            )}
          </p>
          <button type="button" className="btn btn-primary btn-big" onClick={play}>
            Play {ROUND_FLAGS} flags
          </button>
        </section>

        <section className="card section" aria-labelledby={`${ids}-learn`}>
          <h2 className="tape" id={`${ids}-learn`}>
            Learn
          </h2>
          <p className="fl-start-note">Flashcards, famous countries first. Missed ones come back soon, until you know them all.</p>
          <div className="fl-sets" role="radiogroup" aria-label="Which set to learn">
            {TIERS.map((tier) => {
              const total = countriesIn(tier).length;
              const learned = learnedCount(learn, tier);
              return (
                <button
                  key={tier}
                  type="button"
                  role="radio"
                  className="fl-set"
                  aria-checked={tier === options.learnSet}
                  onClick={() => setOptions({ learnSet: tier })}
                >
                  <span className="fl-set-row">
                    <span className="fl-set-name">{SET_NAMES[tier]}</span>
                    <span className="fl-set-count">
                      <b>{learned}</b> of <b>{total}</b> learned
                    </span>
                  </span>
                  <span className="fl-bar" aria-hidden="true">
                    <span style={{ width: `${(learned / total) * 100}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
          <div>
            <span className="field-label fl-field-label" id={`${ids}-answer`}>
              Answer by
            </span>
            <div className="seg" role="radiogroup" aria-labelledby={`${ids}-answer`}>
              {ANSWER_BY.map((answer) => (
                <button key={answer} type="button" role="radio" aria-checked={answer === options.answer} onClick={() => setOptions({ answer })}>
                  {ANSWER_NAMES[answer]}
                </button>
              ))}
            </div>
            <p className="fl-seg-note">
              {options.answer === "type"
                ? "Type the country. Spelling is forgiven."
                : options.answer === "flip"
                  ? "Flip the card, then say if you knew it."
                  : "Pick from four. Lookalikes are always among them."}
            </p>
          </div>
          {options.answer === "choose" ? (
            <div>
              <span className="field-label fl-field-label" id={`${ids}-way`}>
                Questions
              </span>
              <div className="seg fl-seg-ways" role="radiogroup" aria-labelledby={`${ids}-way`}>
                {WAYS.map((way) => (
                  <button key={way} type="button" role="radio" aria-checked={way === options.way} onClick={() => setOptions({ way })}>
                    {WAY_NAMES[way]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (options.answer === "type") holdKeyboard();
              setView("learn");
            }}
          >
            Learn {SET_NAMES[options.learnSet]} flags
          </button>
        </section>
      </div>
    </div>
  );
}
