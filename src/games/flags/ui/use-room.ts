"use client";

import { useSyncExternalStore } from "react";

/** Below this visible height (a phone with its keyboard up) the title makes way for the flag. */
export const TIGHT = 600;

function subscribe(onChange: () => void): () => void {
  const view = window.visualViewport;
  if (!view) return () => {};
  view.addEventListener("resize", onChange);
  return () => view.removeEventListener("resize", onChange);
}

/**
 * The height of what's visible right now: the window minus a phone's keyboard. The flag
 * sizes itself from it, so the flag, the clock and the field all fit above the keyboard.
 * Null before the browser has loaded (the CSS falls back to the window's height).
 */
export function useRoom(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.round(window.visualViewport?.height ?? window.innerHeight),
    () => null,
  );
}
