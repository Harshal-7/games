"use client";

import { useLeaveGuard } from "@/ui/leave-guard";

import type { CountryCode } from "../logic/countries";
import { FlagSrcProvider } from "./flag-src";
import { LearnScreen } from "./learn";
import { useOptions } from "./options-store";
import { PlayScreen } from "./play";
import { StartScreen } from "./start";
import { actRound, setView, useRound, useView } from "./stores";

import "./flags.css";

/** Flags: a Play round if one is under way, else Learn or the start screen. */
export function Flags({ src }: { src: Readonly<Record<CountryCode, string>> }) {
  const round = useRound();
  const view = useView();
  const options = useOptions();

  // Leaving through "‹ Games" ends a round (asking first while it's under way) and leaves
  // Learn; Learn's progress is saved card by card, so nothing there is lost.
  useLeaveGuard("flags", {
    ask: round !== null && round.phase !== "done",
    detail: "This round of 20 flags will be lost.",
    end: () => {
      actRound({ type: "quit" });
      setView("start");
    },
  });

  return (
    <FlagSrcProvider src={src}>
      {round ? (
        <PlayScreen round={round} sound={options.sound} />
      ) : view === "learn" ? (
        <LearnScreen key={options.learnSet} tier={options.learnSet} answer={options.answer} way={options.way} sound={options.sound} />
      ) : (
        <StartScreen options={options} />
      )}
    </FlagSrcProvider>
  );
}
