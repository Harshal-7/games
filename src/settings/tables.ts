import type { GameSlug } from "@/games/slugs";

/**
 * The table colours: what the page is made of. Only the page changes from table to
 * table; cards, buttons and each game's colour stay the same. Dark tables use felt's
 * cards and shadows, light ones daylight's (html[data-tone="light"] in globals.css).
 *
 * The CSS for each table is its html[data-table="<id>"] block in globals.css; a test
 * checks those blocks against the colours here, and that the text passes 4.5:1.
 */
export const TABLES = [
  { id: "felt", label: "Felt", tone: "dark", page: "#1e4a38", deep: "#173b2c", text: "#f5ecd9", muted: "#cdc3aa" },
  { id: "midnight", label: "Midnight", tone: "dark", page: "#172340", deep: "#111a31", text: "#f1ecdf", muted: "#c5c7d4" },
  { id: "night-drive", label: "Night drive", tone: "dark", page: "#262b4a", deep: "#171a2f", text: "#f1ecdf", muted: "#c4c7d8" },
  { id: "stage", label: "Stage", tone: "dark", page: "#2a1733", deep: "#211129", text: "#f4ece0", muted: "#d3c3cf" },
  { id: "chalkboard", label: "Chalkboard", tone: "dark", page: "#2b3236", deep: "#1f2528", text: "#eef0e6", muted: "#c2c9c3" },
  { id: "atlas", label: "Atlas", tone: "dark", page: "#1a3d55", deep: "#132f42", text: "#eef2ec", muted: "#c3cfd3" },
  { id: "daylight", label: "Daylight", tone: "light", page: "#efe6d3", deep: "#e7dcc5", text: "#221c15", muted: "#5a4f3f" },
  { id: "lamplight", label: "Lamplight", tone: "light", page: "#f3e3da", deep: "#efe0d4", text: "#221c15", muted: "#5e4943" },
  { id: "sunrise", label: "Sunrise", tone: "light", page: "#f8efe0", deep: "#f3dcc0", text: "#221c15", muted: "#5c4a2e" },
] as const;

export type Table = (typeof TABLES)[number];
export type TableId = Table["id"];
export type Tone = Table["tone"];

/** Home, Settings and any page that isn't a game. */
export const SITE_TABLE: TableId = "felt";

/** Every game's own table. A new game adds its line here. */
export const GAME_TABLES: Record<GameSlug, TableId> = {
  "knights-tour": "felt",
  imposter: "lamplight",
  mafia: "midnight",
  patakha: "sunrise",
  "highway-bingo": "night-drive",
  ulta: "stage",
  "no-lift": "sunrise",
  "finger-picker": "felt",
  "marble-solitaire": "felt",
  "crack-the-code": "midnight",
  "make-24": "chalkboard",
  flags: "atlas",
};

/** The game whose page this is: the first part of the path, if it's a game's slug. */
export function gameOfPath(path: string): GameSlug | null {
  const slug = path.split("/")[1] ?? "";
  return Object.hasOwn(GAME_TABLES, slug) ? (slug as GameSlug) : null;
}

/**
 * The table a page sits on. A picked table is used everywhere; "game" means each game's
 * own, and the site's table off the games. Match my phone turns any of them into
 * Daylight while the phone is in light mode.
 */
export function tableFor(
  choice: { theme: "game" | TableId; matchPhone: boolean },
  path: string,
  phoneIsLight: boolean,
): TableId {
  if (choice.matchPhone && phoneIsLight) return "daylight";
  if (choice.theme !== "game") return choice.theme;
  const game = gameOfPath(path);
  return game ? GAME_TABLES[game] : SITE_TABLE;
}

export function tableById(id: TableId): Table {
  return TABLES.find((table) => table.id === id) ?? TABLES[0];
}
