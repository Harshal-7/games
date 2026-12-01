/** Flags' sounds, made with Web Audio (src/ui/sound.ts): no audio files. */

import { playNotes } from "@/ui/sound";

/** A right answer: two quick rising notes. */
export function ding(): void {
  playNotes([
    [880, 0, 0.12, 0.05],
    [1318.5, 0.07, 0.2, 0.05],
  ]);
}

/** Another country's name: one low, short note. */
export function nope(): void {
  playNotes([[196, 0, 0.16, 0.05]]);
}

/** Time's up or skipped: two falling notes. */
export function timeUp(): void {
  playNotes([
    [392, 0, 0.16, 0.045],
    [294, 0.12, 0.26, 0.045],
  ]);
}

/** A round over, or a set learned: a small rising chime. */
export function chime(): void {
  playNotes([523.25, 659.25, 783.99, 1046.5].map((f, i) => [f, i * 0.09, 0.3, 0.05] as const));
}
