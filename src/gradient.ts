import type { GradientStop } from "./types-fx";

/** Farbverlauf nach Temperatur (°C), übernommen aus der Clock Weather Card. */
export const DEFAULT_GRADIENT: readonly GradientStop[] = [
  { value: -10, color: "#78A2CC" },
  { value: 0, color: "#A4C3D2" },
  { value: 10, color: "#79D2B3" },
  { value: 20, color: "#FCF570" },
  { value: 30, color: "#FF964F" },
  { value: 40, color: "#FFC09F" },
];

export type Rgb = [number, number, number];

/** Liest Hex- (#rgb, #rrggbb) und rgb()-Farben; alles andere ergibt null. */
export function toRgb(color: unknown): Rgb | null {
  if (typeof color !== "string") return null;
  const value = color.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)?.[1];
  if (hex) {
    const full =
      hex.length === 3 ? hex.replace(/./g, (char) => char + char) : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
  }
  const rgb = /^rgba?\s*\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(value);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

export function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((n) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

/**
 * Bringt die Stützpunkte in eine sortierte Liste. Nimmt neben der Listenform auch die
 * Schreibweise der Clock Weather Card an (`{ "-10": "#78A2CC", ... }`).
 * Weniger als zwei gültige Punkte ergeben keinen Verlauf, dann gilt der Standard.
 */
export function normalizeGradient(input: unknown): GradientStop[] {
  const raw: { value: unknown; color: unknown }[] = Array.isArray(input)
    ? input.filter((stop) => stop && typeof stop === "object")
    : input && typeof input === "object"
      ? Object.entries(input).map(([value, color]) => ({ value, color }))
      : [];

  const byValue = new Map<number, string>();
  for (const { value, color } of raw) {
    if (value === "" || value === null || value === undefined) continue;
    const number = Number(value);
    const rgb = toRgb(color);
    if (Number.isFinite(number) && rgb) byValue.set(number, toHex(rgb));
  }

  const stops = [...byValue]
    .map(([value, color]) => ({ value, color }))
    .sort((a, b) => a.value - b.value);
  return stops.length >= 2 ? stops : DEFAULT_GRADIENT.map((s) => ({ ...s }));
}

export function interpolateColor(
  stops: readonly GradientStop[],
  celsius: number
): string {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) return "#888888";
  // Verneint, damit auch NaN auf den ersten Punkt fällt
  if (!(celsius > first.value)) return first.color;
  if (celsius >= last.value) return last.color;

  const i = stops.findIndex((stop) => celsius <= stop.value);
  const a = stops[i - 1];
  const b = stops[i];
  const rgbA = toRgb(a.color);
  const rgbB = toRgb(b.color);
  if (!rgbA || !rgbB) return a.color;
  const t = (celsius - a.value) / (b.value - a.value);
  return toHex(rgbA.map((n, k) => n + (rgbB[k] - n) * t) as Rgb);
}

/** Verlaufspunkte von 0 bis 1 für einen Ausschnitt; die Ränder sind interpoliert, nicht abgeschnitten. */
export function gradientForRange(
  stops: readonly GradientStop[],
  low: number,
  high: number
): { offset: number; color: string }[] {
  if (!(high > low)) {
    const color = interpolateColor(stops, low);
    return [
      { offset: 0, color },
      { offset: 1, color },
    ];
  }
  return [
    { offset: 0, color: interpolateColor(stops, low) },
    ...stops
      .filter((stop) => stop.value > low && stop.value < high)
      .map((stop) => ({
        offset: (stop.value - low) / (high - low),
        color: stop.color,
      })),
    { offset: 1, color: interpolateColor(stops, high) },
  ];
}
