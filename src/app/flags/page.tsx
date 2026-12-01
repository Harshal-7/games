import type { Metadata } from "next";

import { FLAG_SRC } from "@/games/flags/flags";
import { Flags } from "@/games/flags/ui/flags";
import { GameShell } from "@/ui/game-shell";

export const metadata: Metadata = {
  title: "Flags",
  description: "See a flag, name the country. Play 20 flags against the clock, or learn every flag, famous ones first.",
};

export default function FlagsPage() {
  // The flag pictures go down from here, so their URLs are in the page's HTML for the
  // offline worker to save (see ui/flag-src.tsx).
  return (
    <GameShell game="flags">
      <Flags src={FLAG_SRC} />
    </GameShell>
  );
}
