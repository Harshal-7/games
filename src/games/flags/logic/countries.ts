/**
 * The 207 places Flags asks about: the 193 UN members, Vatican City, Palestine, Kosovo and
 * Taiwan, plus ten famous territories. Never alphabetical: each tier is hand-ordered from the
 * most famous (seen from India: cricket nations and the Gulf come early) to the least, and
 * Learn brings new flags in in this order.
 *
 * Each row is [flag code, name shown, ...other names accepted]. The code is the flag file's
 * name in flag-icons (src/games/flags/flags/<code>.svg). This file has no imports, so
 * scripts/copy-flags.mjs can read it with plain Node.
 */

const EASY = [
  ["in", "India", "Bharat", "Hindustan"],
  ["us", "United States", "USA", "US", "America", "United States of America"],
  ["gb", "United Kingdom", "UK", "Britain", "Great Britain", "GB"],
  ["gb-eng", "England"],
  ["pk", "Pakistan"],
  ["au", "Australia"],
  ["lk", "Sri Lanka"],
  ["bd", "Bangladesh"],
  ["np", "Nepal"],
  ["cn", "China"],
  ["jp", "Japan"],
  ["ae", "United Arab Emirates", "UAE", "Emirates"],
  ["sa", "Saudi Arabia", "Saudi", "KSA"],
  ["ca", "Canada"],
  ["nz", "New Zealand", "NZ", "Aotearoa"],
  ["za", "South Africa"],
  ["fr", "France"],
  ["de", "Germany"],
  ["ru", "Russia", "Russian Federation"],
  ["af", "Afghanistan"],
  ["it", "Italy"],
  ["es", "Spain"],
  ["br", "Brazil"],
  ["sg", "Singapore"],
  ["ch", "Switzerland"],
  ["kr", "South Korea"],
  ["bt", "Bhutan"],
  ["mv", "Maldives"],
  ["qa", "Qatar"],
  ["kw", "Kuwait"],
  ["zw", "Zimbabwe"],
  ["ie", "Ireland", "Eire", "Republic of Ireland"],
  ["nl", "Netherlands", "Holland"],
  ["ar", "Argentina"],
  ["mx", "Mexico"],
  ["pt", "Portugal"],
  ["th", "Thailand"],
  ["my", "Malaysia"],
  ["id", "Indonesia"],
  ["tr", "Turkey", "Türkiye"],
  ["eg", "Egypt"],
  ["il", "Israel"],
  ["gr", "Greece"],
  ["se", "Sweden"],
  ["ua", "Ukraine"],
  ["no", "Norway"],
  ["dk", "Denmark"],
  ["be", "Belgium"],
  ["bh", "Bahrain"],
  ["mm", "Myanmar", "Burma"],
] as const;

const MEDIUM = [
  ["gb-sct", "Scotland"],
  ["gb-wls", "Wales"],
  ["hk", "Hong Kong"],
  ["ir", "Iran", "Persia"],
  ["om", "Oman"],
  ["ke", "Kenya"],
  ["vn", "Vietnam", "Viet Nam"],
  ["ph", "Philippines"],
  ["kp", "North Korea", "DPRK"],
  ["tw", "Taiwan", "Chinese Taipei"],
  ["iq", "Iraq"],
  ["pl", "Poland"],
  ["at", "Austria"],
  ["fi", "Finland"],
  ["ng", "Nigeria"],
  ["ps", "Palestine", "State of Palestine"],
  ["jo", "Jordan"],
  ["lb", "Lebanon"],
  ["sy", "Syria"],
  ["ye", "Yemen"],
  ["kz", "Kazakhstan"],
  ["uz", "Uzbekistan"],
  ["mn", "Mongolia"],
  ["kh", "Cambodia"],
  ["la", "Laos", "Lao"],
  ["cl", "Chile"],
  ["co", "Colombia"],
  ["pe", "Peru"],
  ["ve", "Venezuela"],
  ["cu", "Cuba"],
  ["jm", "Jamaica"],
  ["uy", "Uruguay"],
  ["cz", "Czechia", "Czech Republic"],
  ["hu", "Hungary"],
  ["ro", "Romania"],
  ["hr", "Croatia"],
  ["rs", "Serbia"],
  ["is", "Iceland"],
  ["lu", "Luxembourg"],
  ["mc", "Monaco"],
  ["va", "Vatican City", "Vatican", "Holy See"],
  ["fj", "Fiji"],
  ["mu", "Mauritius"],
  ["sc", "Seychelles"],
  ["ma", "Morocco"],
  ["dz", "Algeria"],
  ["tn", "Tunisia"],
  ["ly", "Libya"],
  ["sd", "Sudan"],
  ["et", "Ethiopia"],
  ["gh", "Ghana"],
  ["tz", "Tanzania"],
  ["ug", "Uganda"],
  ["na", "Namibia"],
  ["bw", "Botswana"],
  ["zm", "Zambia"],
  ["cm", "Cameroon"],
  ["sn", "Senegal"],
  ["bg", "Bulgaria"],
  ["sk", "Slovakia"],
  ["ee", "Estonia"],
  ["lv", "Latvia"],
  ["lt", "Lithuania"],
  ["by", "Belarus"],
  ["ge", "Georgia"],
  ["am", "Armenia"],
  ["az", "Azerbaijan"],
  ["cy", "Cyprus"],
  ["mt", "Malta"],
  ["tt", "Trinidad and Tobago", "Trinidad"],
  ["bb", "Barbados"],
  ["ec", "Ecuador"],
  ["bo", "Bolivia"],
  ["py", "Paraguay"],
  ["pg", "Papua New Guinea", "PNG"],
] as const;

const HARD = [
  ["cd", "DR Congo", "DRC", "Democratic Republic of the Congo", "Congo-Kinshasa", "Zaire"],
  ["so", "Somalia"],
  ["rw", "Rwanda"],
  ["mg", "Madagascar"],
  ["pa", "Panama"],
  ["cr", "Costa Rica"],
  ["ci", "Ivory Coast", "Côte d'Ivoire"],
  ["ba", "Bosnia and Herzegovina", "Bosnia", "Bosnia-Herzegovina"],
  ["al", "Albania"],
  ["si", "Slovenia"],
  ["mk", "North Macedonia", "Macedonia"],
  ["me", "Montenegro"],
  ["md", "Moldova"],
  ["xk", "Kosovo"],
  ["bs", "Bahamas"],
  ["bn", "Brunei", "Brunei Darussalam"],
  ["tl", "East Timor", "Timor-Leste", "Timor"],
  ["kg", "Kyrgyzstan"],
  ["tj", "Tajikistan"],
  ["tm", "Turkmenistan"],
  ["mz", "Mozambique"],
  ["ao", "Angola"],
  ["mw", "Malawi"],
  ["ss", "South Sudan"],
  ["er", "Eritrea"],
  ["dj", "Djibouti"],
  ["ht", "Haiti"],
  ["do", "Dominican Republic"],
  ["gt", "Guatemala"],
  ["hn", "Honduras"],
  ["sv", "El Salvador"],
  ["ni", "Nicaragua"],
  ["bz", "Belize"],
  ["gy", "Guyana"],
  ["sr", "Suriname"],
  ["ag", "Antigua and Barbuda", "Antigua"],
  ["lc", "Saint Lucia"],
  ["gd", "Grenada"],
  ["kn", "Saint Kitts and Nevis", "Saint Kitts"],
  ["vc", "Saint Vincent and the Grenadines", "Saint Vincent"],
  ["dm", "Dominica"],
  ["mo", "Macau", "Macao"],
  ["pr", "Puerto Rico"],
  ["gl", "Greenland"],
  ["bm", "Bermuda"],
  ["gi", "Gibraltar"],
  ["fo", "Faroe Islands", "Faroes", "Faeroe Islands"],
  ["li", "Liechtenstein"],
  ["ad", "Andorra"],
  ["sm", "San Marino"],
  ["td", "Chad"],
  ["ml", "Mali"],
  ["ne", "Niger"],
  ["bf", "Burkina Faso"],
  ["mr", "Mauritania"],
  ["gn", "Guinea"],
  ["gw", "Guinea-Bissau"],
  ["gq", "Equatorial Guinea"],
  ["sl", "Sierra Leone"],
  ["lr", "Liberia"],
  ["gm", "Gambia"],
  ["tg", "Togo"],
  ["bj", "Benin"],
  ["ga", "Gabon"],
  ["cg", "Congo", "Republic of the Congo", "Congo-Brazzaville", "Congo Republic"],
  ["cf", "Central African Republic", "CAR"],
  ["bi", "Burundi"],
  ["ls", "Lesotho"],
  ["sz", "Eswatini", "Swaziland"],
  ["km", "Comoros"],
  ["cv", "Cape Verde", "Cabo Verde"],
  ["st", "São Tomé and Príncipe", "São Tomé"],
  ["ws", "Samoa"],
  ["to", "Tonga"],
  ["vu", "Vanuatu"],
  ["sb", "Solomon Islands"],
  ["ki", "Kiribati"],
  ["fm", "Micronesia", "Federated States of Micronesia"],
  ["mh", "Marshall Islands"],
  ["pw", "Palau"],
  ["nr", "Nauru"],
  ["tv", "Tuvalu"],
] as const;

type Row = readonly [string, string, ...string[]];

export type CountryCode = (typeof EASY | typeof MEDIUM | typeof HARD)[number][0];

/** A Learn set; Play also has "all". Easy is the most famous flags. */
export type Tier = "easy" | "medium" | "hard";

export const TIERS: readonly Tier[] = ["easy", "medium", "hard"];

export type Country = {
  code: CountryCode;
  name: string;
  /** Other names accepted as right (USA, Holland, Burma…). */
  aliases: readonly string[];
  tier: Tier;
};

/**
 * Flags that are the same picture at 4:3, so either name counts for both. The note is
 * what the card says about the one on show.
 */
export const TWINS: Partial<Record<CountryCode, { code: CountryCode; note: string }>> = {
  td: { code: "ro", note: "Same as Romania's; Chad's blue is a shade darker." },
  ro: { code: "td", note: "Same as Chad's; Romania's blue is a shade lighter." },
  id: { code: "mc", note: "Same as Monaco's; Indonesia's real flag is longer." },
  mc: { code: "id", note: "Same as Indonesia's; Monaco's real flag is squarer." },
};

function rows(tier: Tier, list: readonly Row[]): Country[] {
  return list.map(([code, name, ...aliases]) => ({ code: code as CountryCode, name, aliases, tier }));
}

/** Every place, Easy first, each tier in its hand-made order. */
export const COUNTRIES: readonly Country[] = [...rows("easy", EASY), ...rows("medium", MEDIUM), ...rows("hard", HARD)];

const BY_CODE = new Map<string, Country>(COUNTRIES.map((c) => [c.code, c]));

export function isCountryCode(value: unknown): value is CountryCode {
  return typeof value === "string" && BY_CODE.has(value);
}

export function country(code: CountryCode): Country {
  return BY_CODE.get(code)!;
}

/** A tier's places in order, most famous first. */
export function countriesIn(tier: Tier): readonly Country[] {
  return COUNTRIES.filter((c) => c.tier === tier);
}

/** The other place with the same picture, if there is one. */
export function twinOf(code: CountryCode): CountryCode | null {
  return TWINS[code]?.code ?? null;
}
