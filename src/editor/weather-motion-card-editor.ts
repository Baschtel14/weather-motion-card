/* eslint-disable @typescript-eslint/no-explicit-any */
import { LitElement, css, html, nothing, TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
  mdiChartLine,
  mdiCreation,
  mdiDelete,
  mdiGestureTap,
  mdiPalette,
  mdiPlaylistPlus,
  mdiSpeedometer,
  mdiSunThermometer,
  mdiThermometer,
  mdiWeatherPartlyCloudy,
  mdiWeatherSunset,
} from "@mdi/js";
import memoizeOne from "memoize-one";
import { capitalize } from "lodash-es";
import { fireEvent, LovelaceCardEditor } from "custom-card-helpers";
import { migrateConfig } from "../config";
import {
  CHART_ATTRIBUTES,
  CURRENT_WEATHER_ATTRIBUTES,
  CurrentWeatherAttributeConfig,
  CurrentWeatherAttributes,
  ExtendedHomeAssistant,
  MAX_TEMPERATURE_PRECISION,
  WeatherMotionCardConfig,
} from "../types";
import {
  ANIMATION_EFFECTS,
  BackgroundColors,
  GradientStop,
  ICON_STYLES,
  SEASONAL_MODES,
} from "../types-fx";
import {
  denormalizeConfig,
  extractCustomAttributes,
  normalizeConfig,
  rebuildShowAttributesWithCustom,
} from "./config-form";
import "./gradient-editor";
import { translator, Translate } from "./translations";

export * from "./config-form";

/** Geräteklassen für die Auswahl eines Ersatzsensors; ohne Eintrag passt jeder Sensor */
const DEVICE_CLASSES: Partial<
  Record<CurrentWeatherAttributes, string | string[]>
> = {
  humidity: "humidity",
  pressure: ["pressure", "atmospheric_pressure"],
  wind_speed: "wind_speed",
  wind_gust_speed: "wind_speed",
  visibility: "distance",
  dew_point: "temperature",
  apparent_temperature: "temperature",
};

const COLORS: (keyof BackgroundColors)[] = [
  "sunny",
  "cloudy",
  "rainy",
  "stormy",
  "snowy",
  "windy",
  "text",
  "temperature",
  "sun",
  "rain",
  "snow",
];

type FormData = Record<string, any>;

interface FormSchema {
  name: string;
  selector?: Record<string, unknown>;
  required?: boolean;
  type?: "grid";
  schema?: FormSchema[];
}

const BOOLEAN = { boolean: {} };
const PRECISION = {
  number: { min: 0, max: MAX_TEMPERATURE_PRECISION, mode: "box" },
};

const number = (min: number, max?: number, step = 1, mode = "box") => ({
  number: { min, max, step, mode },
});
const sensor = (device_class?: string | string[]) => ({
  entity: { domain: "sensor", ...(device_class ? { device_class } : {}) },
});
const action = (default_action: string) => ({ ui_action: { default_action } });
const grid = (...schema: FormSchema[]): FormSchema => ({
  name: "",
  type: "grid",
  schema,
});
const when = <T,>(condition: unknown, ...items: T[]): T[] =>
  condition ? items : [];

@customElement("weather-motion-card-editor")
export class WeatherMotionCardEditor
  extends LitElement
  implements LovelaceCardEditor
{
  @property({ attribute: false }) public hass!: ExtendedHomeAssistant;
  @state() private _config?: WeatherMotionCardConfig;

  public setConfig(config: WeatherMotionCardConfig): void {
    this._config = config;
  }

  private _translator = memoizeOne(translator);
  private _data = memoizeOne(denormalizeConfig);

  private get _t(): Translate {
    return this._translator(this.hass.locale?.language ?? this.hass.language);
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) return nothing;

    const t = this._t;
    const data = this._data(this._config);
    const s = this._schemas(data, t, this.hass.states?.[data.entity]);
    const chart = data["forecast.mode"] === "chart";
    const current = data.forecast_mode !== "show_forecast";
    const forecast = data.forecast_mode !== "show_current";
    const animated = data["animations.enabled"] !== false;

    return html`
      ${this._form(s.general)}
      ${current
        ? this._group(
            "current",
            mdiThermometer,
            html`
              ${this._form(s.current)}
              ${s.overrides.length
                ? this._group("overrides", undefined, this._form(s.overrides))
                : nothing}
              ${this._group("custom", undefined, this._renderCustomAttributes())}
            `
          )
        : nothing}
      ${forecast
        ? this._group("forecast", mdiChartLine, this._form(s.forecast))
        : nothing}
      ${forecast && chart
        ? this._group(
            "gradient",
            mdiSunThermometer,
            html`
              ${this._form(s.gradient)}
              ${data["forecast.temperature_colors"] === "gradient"
                ? html`<wmc-gradient-editor
                    .t=${t}
                    .gradient=${data.temperature_gradient}
                    @gradient-changed=${this._gradientChanged}
                  ></wmc-gradient-editor>`
                : nothing}
            `
          )
        : nothing}
      ${this._group("icons", mdiWeatherPartlyCloudy, this._form(s.icons))}
      ${this._group(
        "background",
        mdiWeatherSunset,
        html`
          ${this._form(s.background)}
          ${data["background.mode"] === "sky"
            ? this._group("colors", mdiPalette, this._renderColors(data))
            : nothing}
        `
      )}
      ${this._group(
        "animations",
        mdiCreation,
        html`
          ${this._form(s.animations)}
          ${animated
            ? this._group("extras", undefined, this._form(s.extras))
            : nothing}
        `
      )}
      ${animated
        ? this._group("performance", mdiSpeedometer, this._form(s.performance))
        : nothing}
      ${this._group("interactions", mdiGestureTap, this._form(s.interactions))}
    `;
  }

  private _group(
    name: string,
    icon: string | undefined,
    content: TemplateResult
  ): TemplateResult {
    return html`
      <ha-expansion-panel outlined data-group=${name}>
        ${icon
          ? html`<ha-svg-icon slot="leading-icon" .path=${icon}></ha-svg-icon>`
          : nothing}
        <div slot="header" role="heading" aria-level="3">
          ${this._t(`group.${name}`)}
        </div>
        <div class="content">${content}</div>
      </ha-expansion-panel>
    `;
  }

  private _form(schema: FormSchema[]): TemplateResult {
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._data(this._config!)}
        .schema=${schema}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  // Nur neu bauen, wenn sich Konfiguration, Sprache oder Entität ändern, nicht bei jedem Zustand
  private _schemas = memoizeOne(
    (data: FormData, t: Translate, _entity: unknown) => {
      const select = (
        name: string,
        values: readonly string[],
        extra: Record<string, unknown> = {}
      ): FormSchema => ({
        name,
        selector: {
          select: {
            mode: "dropdown",
            ...extra,
            options: values.map((value) => ({
              value,
              label: t(`opt.${name}.${value}`) || this._attributeName(value),
            })),
          },
        },
      });
      const toggle = (name: string): FormSchema => ({ name, selector: BOOLEAN });

      const chart = data["forecast.mode"] === "chart";
      const current = data.forecast_mode !== "show_forecast";
      const forecast = data.forecast_mode !== "show_current";
      const types = data.forecast_types;
      const animated = data["animations.enabled"] !== false;
      const effects: string[] = data["animations.effects"] ?? [];
      const has = (...names: string[]) => names.some((n) => effects.includes(n));
      const manual = data["animations.amount"] === "manual";
      const seasonal =
        data["animations.seasonal"] === true
          ? "auto"
          : data["animations.seasonal"] || "off";
      const secondary = data["current.secondary_info_attribute"];
      const attributes: CurrentWeatherAttributes[] =
        data["current.show_attributes"] ?? [];

      return {
        general: [
          {
            name: "entity",
            required: true,
            selector: { entity: { domain: "weather" } },
          },
          { name: "name", selector: { text: {} } },
          select("forecast_mode", ["show_both", "show_current", "show_forecast"]),
        ],
        current: [
          { name: "current.temperature_entity", selector: sensor("temperature") },
          { name: "current.temperature_precision", selector: PRECISION },
          select("current.secondary_info_attribute", [
            "auto",
            "none",
            ...CURRENT_WEATHER_ATTRIBUTES,
            "custom",
          ]),
          ...when(
            secondary === "custom" ||
              data["current.secondary_entity"] ||
              data["current.secondary_label"] ||
              data["current.secondary_icon"],
            {
              name: "current.secondary_entity",
              selector: { entity: {} },
            },
            grid(
              { name: "current.secondary_label", selector: { text: {} } },
              { name: "current.secondary_icon", selector: { icon: {} } }
            )
          ),
          select("current.show_attributes", CURRENT_WEATHER_ATTRIBUTES, {
            multiple: true,
          }),
        ] as FormSchema[],
        overrides: attributes.flatMap((name): FormSchema[] => [
          {
            name: `current.attribute_entity_${name}`,
            selector: sensor(DEVICE_CLASSES[name]),
          },
          grid(
            {
              name: `current.attribute_label_${name}`,
              selector: { text: {} },
            },
            { name: `current.attribute_icon_${name}`, selector: { icon: {} } }
          ),
        ]),
        forecast: [
          select("forecast.mode", ["simple", "chart"]),
          select("forecast_types", ["both", "daily", "hourly"]),
          ...when(
            types === "both",
            select("default_forecast", ["daily", "hourly"])
          ),
          ...when(
            chart,
            select("forecast.default_chart_attribute", CHART_ATTRIBUTES),
            toggle("forecast.show_attribute_selector")
          ),
          select("forecast.extra_attribute", [
            "none",
            "wind_bearing",
            "wind_direction",
            "precipitation_probability",
            "uv_index",
          ]),
          { name: "forecast.temperature_precision", selector: PRECISION },
          ...when(types !== "daily", toggle("forecast.show_sun_times")),
          ...when(types === "both", toggle("forecast.scroll_to_selected")),
          grid(
            ...when(types !== "hourly", {
              name: "forecast.daily_slots",
              selector: number(1),
            }),
            ...when(
              types !== "daily",
              { name: "forecast.hourly_slots", selector: number(1) },
              { name: "forecast.hourly_group_size", selector: number(1, 4) }
            )
          ),
        ],
        gradient: [
          select("forecast.temperature_colors", [
            "gradient",
            "thresholds",
            "solid",
          ]),
        ],
        icons: [
          select("icons.source", ["meteocons", "builtin", "custom"]),
          ...when(
            data["icons.source"] === "meteocons",
            select("icons.style", ICON_STYLES),
            ...when(current, toggle("icons.animate_current")),
            ...when(forecast, toggle("icons.animate_forecast"))
          ),
          ...when(data["icons.source"] === "custom", {
            name: "icons.path",
            selector: { text: {} },
          }),
          grid(
            ...when(current, {
              name: "icons.current_size",
              selector: { number: { min: 24, max: 128, mode: "box", unit_of_measurement: "px" } },
            }),
            ...when(forecast, {
              name: "icons.forecast_size",
              selector: { number: { min: 16, max: 64, mode: "box", unit_of_measurement: "px" } },
            })
          ),
        ],
        background: [
          select("background.mode", ["sky", "theme"]),
          select("background.day_night", ["sun", "clock"]),
          ...(data["background.day_night"] === "clock"
            ? [
                grid(
                  { name: "background.sunrise_hour", selector: number(0, 23) },
                  { name: "background.sunset_hour", selector: number(0, 23) }
                ),
              ]
            : [
                {
                  name: "background.sun_entity",
                  selector: { entity: { domain: "sun" } },
                },
              ]),
          ...when(animated && has("stars"), {
            name: "background.moon_entity",
            selector: { entity: { domain: "sensor" } },
          }),
        ],
        animations: [
          toggle("animations.enabled"),
          ...(animated
            ? [
                select("animations.effects", ANIMATION_EFFECTS, {
                  multiple: true,
                }),
                select("animations.amount", ["auto", "manual"]),
                ...when(!manual && has("rain"), {
                  name: "animations.rain_rate_entity",
                  selector: sensor(),
                }),
                ...when(!manual, {
                  name: "animations.wind_speed_entity",
                  selector: sensor("wind_speed"),
                }),
                ...(manual ? this._amountSchema(has) : []),
                ...when(
                  has("clouds"),
                  select("animations.cloud_shapes", ["varied", "original"])
                ),
                ...when(has("lightning"), toggle("animations.lightning_shake")),
                ...when(
                  has("rain", "snow", "sleet"),
                  toggle("animations.spill_particles")
                ),
              ]
            : []),
        ],
        extras: [
          select("animations.seasonal", SEASONAL_MODES),
          ...when(
            ["auto", "christmas", "halloween"].includes(seasonal),
            toggle("animations.seasonal_lights"),
            ...when(
              data["animations.seasonal_lights"] !== false,
              select("animations.seasonal_lights_style", ["warm", "multi"])
            )
          ),
          ...when(
            ["auto", "christmas", "halloween", "fireflies"].includes(seasonal),
            toggle("animations.seasonal_flyovers")
          ),
          ...when(
            !["off", "halloween", "fireflies"].includes(seasonal),
            toggle("animations.seasonal_sky")
          ),
          ...when(
            ["auto", "christmas"].includes(seasonal),
            toggle("animations.seasonal_snow")
          ),
          ...when(["auto", "national_day"].includes(seasonal), {
            name: "animations.country",
            selector: { country: {} },
          }),
          ...when(data["background.mode"] === "sky", {
            name: "animations.aurora_entity",
            selector: { entity: { domain: ["binary_sensor", "sensor"] } },
          }),
          { name: "animations.flights_entity", selector: sensor() },
          ...when(
            data["animations.flights_entity"],
            toggle("animations.show_flight_labels"),
            ...when(
              data["animations.show_flight_labels"] !== false,
              select("animations.flight_label", ["flight", "route", "both"])
            ),
            {
              name: "animations.plane_speed",
              selector: number(0.25, 2, 0.25, "slider"),
            },
            toggle("animations.planes_on_load")
          ),
        ],
        performance: [
          select("performance.quality", ["auto", "high", "medium", "low"]),
          { name: "performance.max_fps", selector: number(10, 60) },
          toggle("performance.pause_unfocused"),
          toggle("performance.webgl"),
        ],
        interactions: [
          { name: "tap_action", selector: action("more-info") },
          { name: "hold_action", selector: action("none") },
          { name: "double_tap_action", selector: action("none") },
          ...when(
            forecast,
            {
              name: "forecast_action.tap_action",
              selector: action("toggle-forecast"),
            },
            {
              name: "forecast_action.hold_action",
              selector: action(chart ? "select-forecast-attribute" : "none"),
            },
            {
              name: "forecast_action.double_tap_action",
              selector: action("none"),
            }
          ),
        ],
      };
    }
  );

  private _amountSchema(has: (...names: string[]) => boolean): FormSchema[] {
    const slider = (name: string, min: number, max: number, step: number) => ({
      name: `animations.settings.${name}`,
      selector: number(min, max, step, "slider"),
    });
    return [
      slider("wind_speed", 0.1, 15, 0.1),
      ...when(
        has("rain"),
        slider("rain_count", 0.1, 10, 0.1),
        slider("splash_bounce", 40, 120, 5)
      ),
      ...when(has("snow", "sleet"), slider("snow_count", 0.1, 10, 0.1)),
      ...when(has("wind"), slider("leaf_count", 0.1, 10, 0.1)),
      ...when(
        has("clouds"),
        slider("cloud_count", 1, 20, 1),
        slider("cloud_size", 0.3, 2.5, 0.1)
      ),
    ];
  }

  // ── Farben ──────────────────────────────────────────────────────────────

  private _renderColors(data: FormData): TemplateResult {
    return html`
      <div class="colors">
        ${COLORS.map(
          (name) => html`
            <wmc-color-field
              .label=${this._t(`color.${name}`)}
              .placeholder=${this._t("color.default")}
              .value=${data[`background.colors.${name}`]}
              @color-changed=${(ev: CustomEvent<string | undefined>) => {
                ev.stopPropagation();
                this._commit({ [`background.colors.${name}`]: ev.detail });
              }}
            ></wmc-color-field>
          `
        )}
      </div>
    `;
  }

  private _gradientChanged = (
    ev: CustomEvent<GradientStop[] | undefined>
  ): void => {
    ev.stopPropagation();
    this._commit({ temperature_gradient: ev.detail });
  };

  // ── Weitere Entitäten ───────────────────────────────────────────────────

  private _renderCustomAttributes(): TemplateResult {
    const items = this._customAttributes();
    return html`
      <p>${this._t("group.custom.help")}</p>
      ${items.map(
        (item, index) => html`
          <div class="custom-row">
            <ha-form
              .hass=${this.hass}
              .data=${item}
              .schema=${CUSTOM_ROW}
              .computeLabel=${this._computeCustomLabel}
              @value-changed=${(ev: CustomEvent) => {
                ev.stopPropagation();
                this._commitCustom(
                  items.map((old, i) => (i === index ? ev.detail.value : old))
                );
              }}
            ></ha-form>
            <ha-icon-button
              .path=${mdiDelete}
              .label=${this._t("custom.remove")}
              @click=${() =>
                this._commitCustom(items.filter((_, i) => i !== index))}
            ></ha-icon-button>
          </div>
        `
      )}
      <ha-button
        size="small"
        appearance="filled"
        @click=${() => this._commitCustom([...items, {}])}
      >
        <ha-svg-icon slot="start" .path=${mdiPlaylistPlus}></ha-svg-icon>
        ${this._t("custom.add")}
      </ha-button>
    `;
  }

  private _customAttributes(): CurrentWeatherAttributeConfig[] {
    return extractCustomAttributes(this._config?.current?.show_attributes);
  }

  private _commitCustom(items: CurrentWeatherAttributeConfig[]): void {
    const config = migrateConfig(this._config!);
    const show_attributes = rebuildShowAttributesWithCustom(
      config.current?.show_attributes,
      items
    );
    fireEvent(this, "config-changed", {
      config: { ...config, current: { ...config.current, show_attributes } },
    });
  }

  // ── Änderungen ──────────────────────────────────────────────────────────

  private _valueChanged = (ev: CustomEvent): void => {
    ev.stopPropagation();
    this._emit(ev.detail.value);
  };

  private _commit(change: FormData): void {
    this._emit({ ...this._data(this._config!), ...change });
  }

  private _emit(data: FormData): void {
    fireEvent(this, "config-changed", {
      config: normalizeConfig(data, this._config!),
    });
  }

  // ── Beschriftung ────────────────────────────────────────────────────────

  private _computeLabel = (schema: FormSchema): string => {
    const override = /^current\.attribute_(entity|label|icon)_(.+)$/.exec(
      schema.name
    );
    if (override) {
      return `${this._attributeName(override[2])}: ${this._t(`attribute.${override[1]}`)}`;
    }
    return this._t(schema.name) || schema.name;
  };

  private _computeHelper = (schema: FormSchema): string | undefined =>
    (schema.name && this._t(`${schema.name}.help`)) || undefined;

  private _computeCustomLabel = (schema: FormSchema): string =>
    this._t(`custom.${schema.name}`);

  /** Name eines Wetterwerts, wie Home Assistant ihn für diese Entität anzeigt */
  private _attributeName(attribute: string): string {
    const entity = this.hass.states?.[this._config?.entity ?? ""];
    return (
      (entity && this.hass.formatEntityAttributeName?.(entity, attribute)) ||
      this.hass.localize(`ui.card.weather.attributes.${attribute}`) ||
      capitalize(attribute).replace(/_/g, " ")
    );
  }

  static styles = css`
    :host {
      display: block;
    }
    ha-expansion-panel {
      display: block;
      margin-top: 16px;
      --expansion-panel-content-padding: 0;
      --ha-card-border-radius: var(--ha-border-radius-md, 12px);
      border-radius: var(--ha-border-radius-md, 12px);
    }
    ha-svg-icon[slot="leading-icon"] {
      color: var(--secondary-text-color);
    }
    .content {
      padding: 12px;
    }
    .content ha-form + wmc-gradient-editor {
      margin-top: 16px;
    }
    .content p {
      margin: 0 0 16px;
      color: var(--secondary-text-color);
    }
    .colors {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
    }
    .custom-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 12px;
    }
    .custom-row ha-form {
      flex: 1;
      min-width: 0;
    }
    .custom-row ha-icon-button {
      --mdc-icon-button-size: 40px;
      margin-top: 4px;
      color: var(--secondary-text-color);
    }
  `;
}

const CUSTOM_ROW: FormSchema[] = [
  { name: "entity", selector: { entity: {} } },
  grid(
    { name: "label", selector: { text: {} } },
    { name: "icon", selector: { icon: {} } }
  ),
];

declare global {
  interface HTMLElementTagNameMap {
    "weather-motion-card-editor": WeatherMotionCardEditor;
  }
}
