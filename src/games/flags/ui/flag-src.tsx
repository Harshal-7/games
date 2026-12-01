"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";

import type { CountryCode } from "../logic/countries";

/**
 * Each flag's picture URL. The page (a server component) imports them and hands them down,
 * so every URL is in the page's HTML and the offline worker saves them all; a client
 * import would only put them in a script, which the worker doesn't read.
 */
const FlagSrc = createContext<Readonly<Record<CountryCode, string>> | null>(null);

export function FlagSrcProvider({ src, children }: { src: Readonly<Record<CountryCode, string>>; children: ReactNode }) {
  return <FlagSrc value={src}>{children}</FlagSrc>;
}

export function useFlagSrc(): (code: CountryCode) => string {
  const src = useContext(FlagSrc);
  if (!src) throw new Error("useFlagSrc needs FlagSrcProvider");
  return useCallback((code: CountryCode) => src[code], [src]);
}

/**
 * A flag picture. The one to name has no name in its alt text, so a screen reader doesn't
 * give the answer away; a flag shown with its name next to it is decoration.
 */
export function FlagImage({ code, className, label }: { code: CountryCode; className: string; label?: string }) {
  const src = useFlagSrc();
  // A plain img: these are tiny SVGs from the build, and next/image would add nothing.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src(code)} alt={label ?? ""} draggable={false} decoding="async" />;
}

/** Starts loading a flag before it's shown, so the next one appears at once. */
export function usePreload(): (code: CountryCode | null) => void {
  const src = useFlagSrc();
  return useCallback(
    (code: CountryCode | null) => {
      if (code) new Image().src = src(code);
    },
    [src],
  );
}
