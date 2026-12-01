"use client";

import { createStore } from "@/party/ui/store";

import { NO_LEARN, parseLearn, reduceLearn, type Learn, type LearnAction } from "../logic/learn";
import { parseBest, parseRound, reduceRound, withRound, type BestTable, type PlayAction, type Round } from "../logic/play";

/** The Play round in progress, so a reload comes back to the same flag. */
const run = createStore<Round | null, PlayAction>("games:flags:run:v1", parseRound, reduceRound, null);
export const useRound = run.useStore;
export const actRound = run.act;

/** The best round per set, in this browser only. */
const best = createStore<BestTable, Round>("games:flags:best:v1", parseBest, withRound, {});
export const useBest = best.useStore;
/** Saves a finished round if it's the best on its set. Safe to call twice. */
export const recordBest = best.act;

/** Learn's boxes for every set. */
const learn = createStore<Learn, LearnAction>("games:flags:learn:v1", parseLearn, reduceLearn, NO_LEARN);
export const useLearn = learn.useStore;
export const actLearn = learn.act;

/** Which screen is up when no round is under way: the start, or Learn. */
export type View = "start" | "learn";
const view = createStore<View, View>(
  "games:flags:view:v1",
  (raw) => (raw === '"learn"' ? "learn" : raw === '"start"' ? "start" : null),
  (_, next) => next,
  "start",
);
export const useView = view.useStore;
export const setView = view.act;
