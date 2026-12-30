import type { IconStyle } from "../types-fx";
import { METEOCONS } from "./meteocons";

const ICONS: Record<string, string | { day: string; night: string }> = {
  sunny: { day: "clear-day", night: "clear-night" },
  clear: { day: "clear-day", night: "clear-night" },
  "clear-night": "clear-night",
  partlycloudy: { day: "partly-cloudy-day", night: "partly-cloudy-night" },
  cloudy: "cloudy",
  fog: { day: "fog-day", night: "fog-night" },
  hail: "hail",
  lightning: "thunderstorms",
  "lightning-rainy": "thunderstorms-rain",
  pouring: "extreme-rain",
  rainy: "rain",
  snowy: "snow",
  "snowy-rainy": "sleet",
  windy: "wind",
  "windy-variant": "wind",
  "windy-exceptional": "wind-alert",
  exceptional: "weather-alert",
};

export function meteoconName(state: string, night: boolean): string {
  const icon = ICONS[state.toLowerCase()];
  if (!icon) return "not-available";
  return typeof icon === "string" ? icon : night ? icon.night : icon.day;
}

const cache = new Map<string, string>();

/** Symbol als Data-URI. Als Bild eingebunden animiert es der Browser selbst und pausiert es außer Sicht. */
export function meteoconUri(
  name: string,
  style: IconStyle,
  animated: boolean,
  color = "#000"
): string {
  const set = METEOCONS[style] ?? METEOCONS.fill;
  const tint = style === "monochrome" ? color : "";
  const key = `${style}|${name}|${animated}|${tint}`;
  let uri = cache.get(key);
  if (!uri) {
    let svg = (set[name] ?? set["not-available"])[animated ? 0 : 1];
    if (tint) svg = svg.replace(/currentColor/g, tint);
    uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    if (cache.size > 200) cache.clear();
    cache.set(key, uri);
  }
  return uri;
}
