// Copies the flag pictures Flags uses out of flag-icons (MIT, a devDependency) into the game.
// Run it after changing the list in src/games/flags/logic/countries.ts or updating flag-icons:
//   node scripts/copy-flags.mjs        (Node 22.18 or later, which reads .ts files directly)
//
//   src/games/flags/flags/<code>.svg   each place's 4:3 flag, already minified upstream
//   src/games/flags/flags/LICENSE      flag-icons' licence, which has to travel with the files
//   src/games/flags/flags/index.ts     each code's picture as a build file, for the page to hand down
//
// The folder is wiped first, so flags dropped from the list go too.
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// countries.ts is an ES module in a package without "type": "module"; Node works that out
// but warns about it on every run.
process.removeAllListeners("warning").on("warning", (w) => w.code === "MODULE_TYPELESS_PACKAGE_JSON" || console.warn(w));
const { COUNTRIES } = await import("../src/games/flags/logic/countries.ts");

const FROM = "node_modules/flag-icons";
const TO = "src/games/flags/flags";

rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });

for (const { code } of COUNTRIES) copyFileSync(join(FROM, "flags/4x3", `${code}.svg`), join(TO, `${code}.svg`));
copyFileSync(join(FROM, "LICENSE"), join(TO, "LICENSE"));

const name = (code) => `flag_${code.replace("-", "_")}`;
writeFileSync(
  join(TO, "index.ts"),
  [
    "// Made by scripts/copy-flags.mjs from flag-icons (MIT, see LICENSE here). Don't edit by hand.",
    'import type { CountryCode } from "../logic/countries";',
    "",
    ...COUNTRIES.map(({ code }) => `import ${name(code)} from "./${code}.svg";`),
    "",
    "/** Each place's flag picture, as a hashed build file under /_next/static/media/. */",
    "export const FLAG_SRC: Readonly<Record<CountryCode, string>> = {",
    ...COUNTRIES.map(({ code }) => `  ${JSON.stringify(code)}: ${name(code)}.src,`),
    "};",
    "",
  ].join("\n"),
);

const sizes = readdirSync(TO)
  .filter((file) => file.endsWith(".svg"))
  .map((file) => ({ file, bytes: statSync(join(TO, file)).size }))
  .sort((a, b) => b.bytes - a.bytes);
const total = sizes.reduce((sum, { bytes }) => sum + bytes, 0);
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`${sizes.length} flags, ${kb(total)} in all. Largest:`);
for (const { file, bytes } of sizes.slice(0, 8)) console.log(`  ${file.padEnd(12)} ${kb(bytes)}`);
