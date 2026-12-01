/** Card picture for the games list: a plain flag on a pole, on a sky blue card. Our own drawing, no country's flag. */
export function FlagsThumb() {
  return (
    <svg viewBox="0 0 92 124" width="92" height="124" className="game-thumb" aria-hidden="true">
      <rect x="0.5" y="0.5" width="91" height="123" rx="10" style={{ fill: "var(--sky)", stroke: "var(--ink)" }} />
      <rect x="6" y="6" width="80" height="112" rx="6" style={{ fill: "none", stroke: "var(--ink)", strokeOpacity: 0.35, strokeWidth: 1.5 }} />
      <path d="M24 20v86" style={{ fill: "none", stroke: "var(--ink)", strokeWidth: 3.5, strokeLinecap: "round" }} />
      <circle cx="24" cy="18" r="3.5" style={{ fill: "var(--ink)" }} />
      <path
        d="M26 26c10-5 18 5 28 0s14-4 18 0v34c-4-4-8-5-18 0s-18-5-28 0z"
        style={{ fill: "var(--card)", stroke: "var(--ink)", strokeWidth: 2.2, strokeLinejoin: "round" }}
      />
      <path
        d="M26 37.5c10-5 18 5 28 0s14-4 18 0M26 49c10-5 18 5 28 0s14-4 18 0"
        style={{ fill: "none", stroke: "var(--ink)", strokeWidth: 1.6, strokeOpacity: 0.55 }}
      />
      <text
        x="49"
        y="98"
        textAnchor="middle"
        style={{ fontFamily: "var(--display)", fontStyle: "italic", fontWeight: 700, fontSize: 26, fill: "var(--ink)" }}
      >
        ?
      </text>
    </svg>
  );
}
