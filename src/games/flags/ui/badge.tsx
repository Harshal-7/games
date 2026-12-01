"use client";

import { CheckIcon } from "@/ui/icons";

import { TIERS } from "../logic/countries";
import { learnedCount } from "../logic/learn";
import { useLearn } from "./stores";

/** "✓ 23 learned" on the games list, once Learn has taught any flag. */
export function FlagsBadge() {
  const learn = useLearn();
  const learned = TIERS.reduce((sum, tier) => sum + learnedCount(learn, tier), 0);
  if (learned === 0) return null;
  return (
    <span className="game-chip is-learned">
      <CheckIcon width={12} height={12} strokeWidth={3.4} />
      <span className="game-chip-num">{learned}</span> learned
    </span>
  );
}
