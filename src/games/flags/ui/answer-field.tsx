"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";

import type { CountryCode } from "../logic/countries";
import { isExact } from "../logic/match";

/**
 * The answer field and Go. An exact name goes in as it's typed; anything else on Go.
 * Between flags (`locked`) Go and Enter move on instead. The field stays in the page
 * from flag to flag (only its text is cleared), so a phone keeps its keyboard up.
 */
export function AnswerField({
  answer,
  locked,
  placeholder,
  invalid,
  shake,
  input,
  next = "Go",
  onGuess,
  onNext,
  onEscape,
}: {
  /** The flag on show. A new one clears the field. */
  answer: CountryCode;
  locked: boolean;
  placeholder: string;
  /** The last guess was wrong: a red field until the text changes. */
  invalid: boolean;
  /** Goes up with each wrong guess: the field shakes and its text is selected. */
  shake: number;
  input: RefObject<HTMLInputElement | null>;
  /** Go's label while locked. */
  next?: string;
  onGuess: (text: string) => void;
  onNext: () => void;
  /** Esc: Play's Skip. */
  onEscape?: () => void;
}) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(answer);
  const [edited, setEdited] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [lastShake, setLastShake] = useState(shake);

  // A new flag: a clean field. A wrong guess: shake. Both worked out while rendering.
  if (shown !== answer) {
    setShown(answer);
    setText("");
    setEdited(false);
  }
  if (lastShake !== shake) {
    setLastShake(shake);
    setEdited(false);
    if (shake > lastShake) setShaking(true);
  }
  // Typing again replaces the wrong guess.
  const selectOn = useRef(shake);
  useEffect(() => {
    if (selectOn.current === shake) return;
    selectOn.current = shake;
    input.current?.select();
  }, [shake, input]);

  function change(value: string) {
    setText(value);
    setEdited(true);
    if (!locked && isExact(value, answer)) onGuess(value);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (locked) onNext();
    else onGuess(text);
  }

  return (
    // The form is never remounted: that would drop the keyboard.
    <form className={shaking ? "fl-answer is-shaking" : "fl-answer"} onSubmit={submit} onAnimationEnd={() => setShaking(false)}>
      <input
        ref={input}
        className="fl-input"
        type="text"
        value={text}
        placeholder={placeholder}
        aria-label="Country"
        aria-invalid={invalid && !edited ? true : undefined}
        readOnly={locked}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint={locked ? "next" : "go"}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && onEscape) {
            e.preventDefault();
            onEscape();
          }
        }}
      />
      <button type="submit" className="btn btn-primary">
        {locked ? next : "Go"}
      </button>
    </form>
  );
}
