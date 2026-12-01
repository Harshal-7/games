import type { AnswerBy, Way } from "../logic/options";
import type { PlaySet } from "../logic/play";

export const SET_NAMES: Record<PlaySet, string> = { easy: "Easy", medium: "Medium", hard: "Hard", all: "All", tricky: "Tricky" };

export const ANSWER_NAMES: Record<AnswerBy, string> = { type: "Typing", flip: "Flipping", choose: "Choosing" };

export const WAY_NAMES: Record<Way, string> = { flag: "Pick the country", name: "Pick the flag", mixed: "Both" };
