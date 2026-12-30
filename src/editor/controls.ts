/** Bedienelemente des Editors: Kacheln mit Bild, Auswahlknöpfe und Schieberegler. */
import { css, html, nothing, svg, TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { getWeatherStateSVG } from "../components/wmc-weather-condition-icon-provider";
import { DEFAULT_GRADIENT } from "../gradient";
import { meteoconUri } from "../icons/icon-map";
import type { GradientStop, IconStyle } from "../types-fx";

export interface Option {
  value: string;
  label: string;
  /** mdi-Pfad oder Name wie `mdi:eye` */
  icon?: string;
  picture?: TemplateResult;
}

const icon = (name: string): TemplateResult =>
  name.startsWith("mdi:")
    ? html`<ha-icon .icon=${name}></ha-icon>`
    : html`<ha-svg-icon .path=${name}></ha-svg-icon>`;

const caption = (
  label: string,
  help: string | undefined,
  content: TemplateResult
): TemplateResult => html`
  <div class="control" role="group" aria-label=${label}>
    <div class="label">${label}</div>
    ${content} ${help ? html`<div class="help">${help}</div>` : nothing}
  </div>
`;

/** Eine Auswahl als Kacheln mit Bild oder Symbol */
export const tiles = (
  label: string,
  help: string | undefined,
  options: Option[],
  value: unknown,
  change: (value: string) => void
): TemplateResult =>
  caption(
    label,
    help,
    html`<div class="tiles ${options.length === 4 ? "four" : ""}">
      ${options.map(
        (o) => html`
          <button
            type="button"
            class="tile"
            data-value=${o.value}
            aria-pressed=${o.value === value ? "true" : "false"}
            @click=${() => o.value !== value && change(o.value)}
          >
            <span class="picture"
              >${o.picture ?? (o.icon ? icon(o.icon) : nothing)}</span
            >
            <span class="tile-label">${o.label}</span>
          </button>
        `
      )}
    </div>`
  );

/** Eine oder mehrere Angaben als Knöpfe; `values` behält die Reihenfolge der Auswahl */
export const chips = (
  label: string,
  help: string | undefined,
  options: Option[],
  values: readonly string[],
  toggle: (value: string) => void
): TemplateResult =>
  caption(
    label,
    help,
    html`<div class="chips">
      ${options.map(
        (o) => html`
          <button
            type="button"
            class="chip"
            data-value=${o.value}
            aria-pressed=${values.includes(o.value) ? "true" : "false"}
            @click=${() => toggle(o.value)}
          >
            ${o.icon ? icon(o.icon) : nothing}${o.label}
          </button>
        `
      )}
    </div>`
  );

export interface SliderOptions {
  min: number;
  max: number;
  step: number;
  unit?: string;
  fallback: number;
}

/** Schieberegler mit Wert und Rücksetzknopf; `undefined` steht für den Standardwert */
export const slider = (
  label: string,
  help: string | undefined,
  { min, max, step, unit, fallback }: SliderOptions,
  value: number | undefined,
  format: (value: number) => string,
  reset: { icon: string; label: string },
  drag: (value: number) => void,
  change: (value: number | undefined) => void
): TemplateResult => {
  const shown = value ?? fallback;
  return html`
    <div class="control">
      <div class="slider-head">
        <span class="label">${label}</span>
        <span class="value">${format(shown)}${unit ? ` ${unit}` : ""}</span>
        <button
          type="button"
          class="reset"
          title=${reset.label}
          aria-label=${`${label}: ${reset.label}`}
          ?disabled=${shown === fallback}
          @click=${() => change(undefined)}
        >
          ${icon(reset.icon)}
        </button>
      </div>
      <input
        type="range"
        min=${min}
        max=${max}
        step=${step}
        aria-label=${label}
        style=${`--fill:${((shown - min) / (max - min)) * 100}%`}
        .value=${live(String(shown))}
        @input=${(ev: Event) =>
          drag(Number((ev.target as HTMLInputElement).value))}
        @change=${(ev: Event) =>
          change(Number((ev.target as HTMLInputElement).value))}
      />
      ${help ? html`<div class="help">${help}</div>` : nothing}
    </div>
  `;
};

// ── Bilder der Kacheln ────────────────────────────────────────────────────

export const meteocon = (
  name: string,
  style: IconStyle,
  animated: boolean,
  color?: string
): TemplateResult =>
  html`<img
    class="symbol"
    src=${meteoconUri(name, style, animated, color)}
    alt=""
    draggable="false"
  />`;

export const builtinIcon = (): TemplateResult =>
  html`<span class="symbol builtin"
    >${getWeatherStateSVG("partlycloudy", false)}</span
  >`;

const COLUMNS = [16, 38, 60, 82];

/** Vorhersage in Spalten: Zeit, Symbol, Temperatur */
export const columnsPicture = (): TemplateResult => html`
  <svg class="sketch" viewBox="0 0 98 44" aria-hidden="true">
    ${COLUMNS.map(
      (x) => svg`
        <rect class="soft" x=${x - 6} y="4" width="12" height="3" rx="1.5" />
        <circle class="accent" cx=${x} cy="20" r="6.5" />
        <rect class="ink" x=${x - 7} y="33" width="14" height="4" rx="2" />`
    )}
  </svg>
`;

/** Vorhersage als Diagramm: Temperaturlinie über Niederschlagsbalken */
export const chartPicture = (): TemplateResult => html`
  <svg class="sketch" viewBox="0 0 98 44" aria-hidden="true">
    ${COLUMNS.map(
      (x, i) => svg`<rect class="soft" x=${x - 5} y=${[34, 28, 31, 37][i]}
        width="10" height=${[8, 14, 11, 5][i]} rx="1.5" />`
    )}
    <path class="line" d="M8 26C20 24 26 9 40 10S62 24 72 20 84 8 92 7" />
  </svg>
`;

export const skyPicture = (sky: boolean): TemplateResult =>
  sky
    ? html`<span class="scene sky"
        >${meteocon("partly-cloudy-day", "fill", false)}</span
      >`
    : html`<span class="scene theme"><i></i><i></i></span>`;

/** Die Temperaturlinie in der jeweiligen Färbung */
export const linePicture = (
  mode: string,
  gradient?: readonly GradientStop[]
): TemplateResult => {
  const stops = gradient?.length ? gradient : DEFAULT_GRADIENT;
  const last = stops.length - 1;
  const colors =
    mode === "gradient"
      ? stops.map((s, i) => [s.color, (i / last) * 100] as const)
      : mode === "thresholds"
        ? ["#2196f3", "#4caf50", "#ff9800"].flatMap((c, i) => [
            [c, i * 33.33] as const,
            [c, (i + 1) * 33.33] as const,
          ])
        : [];
  return html`
    <svg class="sketch" viewBox="0 0 98 44" aria-hidden="true">
      <defs>
        <linearGradient
          id=${`wmc-${mode}`}
          gradientUnits="userSpaceOnUse"
          x1="8"
          y1="0"
          x2="90"
          y2="0"
        >
          ${colors.map(
            ([color, at]) =>
              svg`<stop offset=${`${at}%`} stop-color=${color}></stop>`
          )}
        </linearGradient>
      </defs>
      <path
        class="line"
        style=${colors.length ? `stroke:url(#wmc-${mode})` : ""}
        d="M8 36C24 35 26 14 44 18S68 30 90 8"
      />
    </svg>
  `;
};

export const controlStyles = css`
  :host {
    --wmc-tint: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
  .control {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  .label {
    font-weight: 500;
  }
  .help {
    color: var(--secondary-text-color);
    font-size: 0.875em;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
    gap: 8px;
  }
  .tiles.four {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  @container (max-width: 370px) {
    .tiles.four {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .tile,
  .chip,
  .reset {
    font: inherit;
    color: var(--primary-text-color);
    background: none;
    border: 1px solid var(--divider-color);
    cursor: pointer;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 10px 6px;
    border-radius: 12px;
  }
  .picture {
    display: grid;
    place-items: center;
    width: 100%;
    height: 48px;
    color: var(--secondary-text-color);
    --mdc-icon-size: 32px;
  }
  .tile-label {
    max-width: 100%;
    font-size: 0.875em;
    line-height: 1.25;
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .tile:hover,
  .chip:hover {
    background: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }
  .tile[aria-pressed="true"],
  .chip[aria-pressed="true"] {
    border-color: var(--primary-color);
    background: var(--wmc-tint);
  }
  .tile[aria-pressed="true"] {
    box-shadow: inset 0 0 0 1px var(--primary-color);
  }
  .tile[aria-pressed="true"] ha-svg-icon,
  .chip[aria-pressed="true"] ha-svg-icon,
  .chip[aria-pressed="true"] ha-icon {
    color: var(--primary-color);
  }
  .tile:focus-visible,
  .chip:focus-visible,
  .reset:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 18px;
    font-size: 0.875em;
    text-align: start;
    --mdc-icon-size: 18px;
  }
  .chip ha-svg-icon,
  .chip ha-icon {
    flex: none;
    color: var(--secondary-text-color);
  }
  .slider-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .slider-head .label {
    flex: 1;
    min-width: 0;
  }
  .value {
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }
  .reset {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--secondary-text-color);
    --mdc-icon-size: 18px;
  }
  .reset:hover {
    background: var(--wmc-tint);
  }
  .reset:disabled {
    visibility: hidden;
  }
  input[type="range"] {
    --track: linear-gradient(
      to right,
      var(--primary-color) var(--fill),
      var(--divider-color) var(--fill)
    );
    appearance: none;
    width: 100%;
    height: 24px;
    margin: 0;
    background: var(--track) center / 100% 4px no-repeat;
    border-radius: 2px;
    cursor: pointer;
  }
  input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 50%;
    background: var(--primary-color);
  }
  input[type="range"]::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 50%;
    background: var(--primary-color);
  }
  input[type="range"]:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .symbol {
    width: 48px;
    height: 48px;
  }
  .symbol svg {
    width: 100%;
    height: 100%;
  }
  .builtin .sun {
    fill: var(--weather-icon-sun-color, #fdd93c);
  }
  .builtin .cloud-back {
    fill: var(--weather-icon-cloud-back-color, #d4d4d4);
  }
  .builtin .cloud-front {
    fill: var(--weather-icon-cloud-front-color, #f9f9f9);
  }
  .sketch {
    width: 98px;
    max-width: 100%;
    height: 44px;
  }
  .sketch .soft {
    fill: var(--secondary-text-color);
    opacity: 0.4;
  }
  .sketch .ink {
    fill: var(--secondary-text-color);
  }
  .sketch .accent {
    fill: var(--primary-color);
  }
  .sketch .line {
    fill: none;
    stroke: var(--primary-color);
    stroke-width: 3.5;
    stroke-linecap: round;
  }
  .scene {
    box-sizing: border-box;
    display: flex;
    width: 92px;
    max-width: 100%;
    height: 48px;
    border-radius: 8px;
    overflow: hidden;
  }
  .scene.sky {
    align-items: center;
    justify-content: center;
    background: linear-gradient(#2f6fb8, #8fc3ea);
  }
  .scene.theme {
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    padding: 0 12px;
    background: var(--card-background-color);
    border: 1px solid var(--divider-color);
  }
  .scene.theme i {
    height: 5px;
    width: 60%;
    border-radius: 3px;
    background: var(--primary-text-color);
  }
  .scene.theme i + i {
    width: 85%;
    background: var(--secondary-text-color);
    opacity: 0.6;
  }
`;
