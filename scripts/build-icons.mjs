// Erzeugt src/icons/meteocons.ts aus den Meteocons-Paketen (MIT, Bas Milius).
import { readFile, writeFile } from "node:fs/promises";
import { optimize } from "svgo";

const STYLES = ["line", "fill", "flat", "monochrome"];
const NAMES = [
  "clear-day", "clear-night", "partly-cloudy-day", "partly-cloudy-night", "cloudy",
  "fog-day", "fog-night", "hail", "thunderstorms", "thunderstorms-rain", "extreme-rain",
  "rain", "snow", "sleet", "wind", "wind-alert", "weather-alert", "not-available",
];

const load = async (pkg, style, name) => {
  const svg = await readFile(`node_modules/@meteocons/${pkg}/${style}/${name}.svg`, "utf8");
  return optimize(svg, { multipass: true, plugins: ["preset-default"] }).data;
};

const out = {};
let bytes = 0;
for (const style of STYLES) {
  out[style] = {};
  for (const name of NAMES) {
    const pair = [await load("svg", style, name), await load("svg-static", style, name)];
    out[style][name] = pair;
    bytes += pair[0].length + pair[1].length;
  }
}
await writeFile(
  "src/icons/meteocons.ts",
  `/* eslint-disable */
// Automatisch erzeugt mit "npm run icons". Nicht von Hand ändern.
// Meteocons, (c) Bas Milius, MIT-Lizenz, https://meteocons.com
/** Stil → Symbol → [animiert, ruhend] */
export const METEOCONS: Record<string, Record<string, readonly [string, string]>> = ${JSON.stringify(out)};
`
);
console.log(`${STYLES.length * NAMES.length} Symbole, ${Math.round(bytes / 1024)} KB`);
