import { BulbIcon } from "@/ui/icons";

import type { CountryCode } from "../logic/countries";
import { TIPS } from "../logic/tips";

/** What only this flag has, and how to tell it from its lookalikes: small text after an answer. */
export function Tip({ code, inCard = false }: { code: CountryCode; inCard?: boolean }) {
  return (
    <p className={inCard ? "fl-tip is-in-card" : "fl-tip"}>
      <BulbIcon width={16} height={16} strokeWidth={2.4} aria-hidden="true" />
      <span>{TIPS[code]}</span>
    </p>
  );
}
