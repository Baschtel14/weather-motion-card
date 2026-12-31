/* eslint-disable @typescript-eslint/no-explicit-any */
import { LitElement, css, html, nothing, TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
  mdiAirplane,
  mdiArrowDecision,
  mdiAutoFix,
  mdiBat,
  mdiCalendarClock,
  mdiCalendarStar,
  mdiCalendarWeek,
  mdiChevronDown,
  mdiClockOutline,
  mdiCloud,
  mdiCloudOutline,
  mdiCreation,
  mdiDelete,
  mdiFirework,
  mdiFlag,
  mdiFlash,
  mdiFolderImage,
  mdiGestureTap,
  mdiLightbulbOutline,
  mdiMinusCircleOutline,
  mdiNavigationVariant,
  mdiPalette,
  mdiPineTree,
  mdiPlaylistPlus,
  mdiRestore,
  mdiSnowflake,
  mdiSpeedometer,
  mdiSpeedometerMedium,
  mdiSpeedometerSlow,
  mdiStarShooting,
  mdiSunThermometer,
  mdiSwapHorizontal,
  mdiTextBoxOutline,
  mdiThermometer,
  mdiTuneVariant,
  mdiUmbrellaOutline,
  mdiViewWeek,
  mdiWeatherFog,
  mdiWeatherNight,
  mdiWeatherPartlyCloudy,
  mdiWeatherRainy,
  mdiWeatherSnowyRainy,
  mdiWeatherSunny,
  mdiWeatherSunnyAlert,
  mdiWeatherSunset,
  mdiWeatherWindy,
} from "@mdi/js";
import memoizeOne from "memoize-one";
import { capitalize, mapValues } from "lodash-es";
import { fireEvent, LovelaceCardEditor } from "custom-card-helpers";
import { DEFAULT_ROW_SPACING, DEFAULT_CONFIG, migrateConfig } from "../config";
import { WEATHER_ATTRIBUTE_ICON_MAP } from "../data/weather";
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
  IconStyle,
  SEASONAL_MODES,
} from "../types-fx";
import {
  denormalizeConfig,
  extractCustomAttributes,
  normalizeConfig,
  rebuildShowAttributesWithCustom,
} from "./config-form";
import {
  builtinIcon,
  chartPicture,
  chips,
  columnsPicture,
  controlStyles,
  linePicture,
  meteocon,
  Option,
  skyPicture,
  slider,
  SliderOptions,
  tiles,
} from "./controls";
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

/** Ein eigenes Bedienelement; alles andere in einem Abschnitt zeichnet ha-form */
interface Control {
  control: "tiles" | "chips" | "slider";
  name: string;
  values?: readonly string[];
  /** Mehrfachauswahl */
  multiple?: boolean;
  slider?: SliderOptions;
}
type Field = FormSchema | Control;
type Segment = FormSchema[] | Control;

interface Section {
  name: string;
  icon: string;
  summary: string;
  content: () => TemplateResult;
  /** Nur bei Abschnitten, die sich abschalten lassen */
  on?: boolean;
  locked?: boolean;
  toggle?: (on: boolean) => void;
}

/** Symbole der Auswahlwerte, Schlüssel wie bei den Texten */
const OPTION_ICONS: Record<string, string> = {
  "forecast_types.both": mdiCalendarClock,
  "forecast_types.daily": mdiCalendarWeek,
  "forecast_types.hourly": mdiClockOutline,
  "default_forecast.daily": mdiCalendarWeek,
  "default_forecast.hourly": mdiClockOutline,
  "forecast.extra_attribute.none": mdiMinusCircleOutline,
  "forecast.extra_attribute.wind_bearing": mdiNavigationVariant,
  "forecast.extra_attribute.wind_direction": mdiWeatherWindy,
  "forecast.extra_attribute.precipitation_probability": mdiUmbrellaOutline,
  "forecast.extra_attribute.uv_index": mdiWeatherSunnyAlert,
  "icons.source.custom": mdiFolderImage,
  "background.day_night.sun": mdiWeatherSunset,
  "background.day_night.clock": mdiClockOutline,
  "animations.effects.sun": mdiWeatherSunny,
  "animations.effects.clouds": mdiCloud,
  "animations.effects.rain": mdiWeatherRainy,
  "animations.effects.snow": mdiSnowflake,
  "animations.effects.sleet": mdiWeatherSnowyRainy,
  "animations.effects.wind": mdiWeatherWindy,
  "animations.effects.lightning": mdiFlash,
  "animations.effects.fog": mdiWeatherFog,
  "animations.effects.stars": mdiWeatherNight,
  "animations.amount.auto": mdiAutoFix,
  "animations.amount.manual": mdiTuneVariant,
  "animations.cloud_shapes.varied": mdiCloudOutline,
  "animations.cloud_shapes.original": mdiCloud,
  "animations.seasonal.off": mdiMinusCircleOutline,
  "animations.seasonal.auto": mdiCalendarStar,
  "animations.seasonal.christmas": mdiPineTree,
  "animations.seasonal.new_year": mdiFirework,
  "animations.seasonal.halloween": mdiBat,
  "animations.seasonal.meteors": mdiStarShooting,
  "animations.seasonal.national_day": mdiFlag,
  "animations.seasonal.lanterns": mdiLightbulbOutline,
  "animations.seasonal.fireflies": mdiCreation,
  "animations.flight_label.flight": mdiAirplane,
  "animations.flight_label.route": mdiArrowDecision,
  "animations.flight_label.both": mdiTextBoxOutline,
  "performance.quality.auto": mdiAutoFix,
  "performance.quality.high": mdiSpeedometer,
  "performance.quality.medium": mdiSpeedometerMedium,
  "performance.quality.low": mdiSpeedometerSlow,
};

/** Aufeinanderfolgende Formularfelder teilen sich ein ha-form */
const segments = (fields: Field[]): Segment[] => {
  const result: Segment[] = [];
  for (const field of fields) {
    const last = result[result.length - 1];
    if ("control" in field) result.push(field);
    else if (Array.isArray(last)) last.push(field);
    else result.push([field]);
  }
  return result;
};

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
const range = (
  name: string,
  min: number,
  max: number,
  step: number,
  fallback: number,
  unit?: string
): Control => ({
  control: "slider",
  name,
  slider: { min, max, step, fallback, unit },
});
const when = <T>(condition: unknown, ...items: T[]): T[] =>
  condition ? items : [];

@customElement("weather-motion-card-editor")
export class WeatherMotionCardEditor
  extends LitElement
  implements LovelaceCardEditor
{
  @property({ attribute: false }) public hass!: ExtendedHomeAssistant;
  @state() private _config?: WeatherMotionCardConfig;
  @state() private _open?: string;
  /** Wert eines Reglers, solange er gezogen wird */
  @state() private _drag?: { name: string; value: number };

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

    const data = this._data(this._config);
    const s = this._schemas(data, this._t, this.hass.states?.[data.entity]);

    return html`
      ${this._fields(s.general)}
      <div class="sections">
        ${this._sections(data, s).map((section) =>
          this._renderSection(section)
        )}
      </div>
    `;
  }

  private _sections(data: FormData, s: Record<string, Segment[]>): Section[] {
    const t = this._t;
    const option = (name: string) => t(`opt.${name}.${data[name]}`);
    const join = (...parts: (string | false | undefined)[]) =>
      parts.filter(Boolean).join(" · ");
    const chart = data["forecast.mode"] === "chart";
    const current = data.forecast_mode !== "show_forecast";
    const forecast = data.forecast_mode !== "show_current";
    const animated = data["animations.enabled"] !== false;
    const effects: string[] = data["animations.effects"] ?? [];
    const values =
      (data["current.show_attributes"]?.length ?? 0) +
      this._customAttributes().length;
    const seasonal = this._seasonal(data);

    return [
      {
        name: "current",
        icon: mdiThermometer,
        summary: join(
          t(
            data["current.show_icon"] === false
              ? "summary.no_icon"
              : "summary.icon"
          ),
          values === 1
            ? t("summary.value")
            : t("summary.values").replace("{n}", String(values))
        ),
        on: current,
        locked: current && !forecast,
        toggle: (on) =>
          this._commit({ forecast_mode: on ? "show_both" : "show_forecast" }),
        content: () => html`
          ${this._fields(s.current)}
          ${s.overrides.length
            ? this._group(
                "overrides",
                mdiSwapHorizontal,
                this._fields(s.overrides)
              )
            : nothing}
          ${this._group(
            "custom",
            mdiPlaylistPlus,
            this._renderCustomAttributes()
          )}
        `,
      },
      {
        name: "forecast",
        icon: mdiViewWeek,
        summary: join(option("forecast.mode"), option("forecast_types")),
        on: forecast,
        locked: forecast && !current,
        toggle: (on) =>
          this._commit({ forecast_mode: on ? "show_both" : "show_current" }),
        content: () => this._fields(s.forecast),
      },
      ...when(forecast && chart, {
        name: "gradient",
        icon: mdiSunThermometer,
        summary: option("forecast.temperature_colors"),
        content: () => html`
          ${this._fields(s.gradient)}
          ${data["forecast.temperature_colors"] === "gradient"
            ? html`<wmc-gradient-editor
                .t=${t}
                .gradient=${data.temperature_gradient}
                @gradient-changed=${this._gradientChanged}
              ></wmc-gradient-editor>`
            : nothing}
        `,
      }),
      {
        name: "icons",
        icon: mdiWeatherPartlyCloudy,
        summary: join(
          option("icons.source"),
          data["icons.source"] === "meteocons" && option("icons.style")
        ),
        content: () => this._fields(s.icons),
      },
      {
        name: "background",
        icon: mdiPalette,
        summary: join(
          option("background.mode"),
          option("background.day_night")
        ),
        content: () => html`
          ${this._fields(s.background)}
          ${data["background.mode"] === "sky"
            ? this._group("colors", mdiPalette, this._renderColors(data))
            : nothing}
        `,
      },
      {
        name: "animations",
        icon: mdiCreation,
        summary: join(
          t("summary.effects")
            .replace("{n}", String(effects.length))
            .replace("{all}", String(ANIMATION_EFFECTS.length)),
          `${t("animations.amount")}: ${option("animations.amount")}`
        ),
        on: animated,
        toggle: (on) => this._commit({ "animations.enabled": on }),
        content: () => this._fields(s.animations),
      },
      ...when(
        animated,
        {
          name: "extras",
          icon: mdiCalendarStar,
          summary: join(
            t(`opt.animations.seasonal.${seasonal}`),
            data["animations.aurora_entity"] && t("summary.aurora"),
            data["animations.flights_entity"] && t("summary.planes")
          ),
          content: () => this._fields(s.extras),
        },
        {
          name: "performance",
          icon: mdiSpeedometer,
          summary: `${t("performance.quality")}: ${option("performance.quality")}`,
          content: () => this._fields(s.performance),
        }
      ),
      {
        name: "interactions",
        icon: mdiGestureTap,
        summary: t("summary.interactions"),
        content: () => this._fields(s.interactions),
      },
    ];
  }

  private _renderSection(section: Section): TemplateResult {
    const { name, icon, toggle } = section;
    const off = section.on === false;
    const open = !off && this._open === name;
    const title = this._t(`group.${name}`);
    const flip = () => {
      if (!off) this._open = open ? undefined : name;
    };
    return html`
      <div
        class="section ${open ? "open" : ""} ${off ? "off" : ""}"
        data-section=${name}
      >
        <div class="section-head">
          <button
            type="button"
            class="section-button"
            aria-expanded=${open ? "true" : "false"}
            ?disabled=${off}
            @click=${flip}
          >
            <span class="section-icon"
              ><ha-svg-icon .path=${icon}></ha-svg-icon
            ></span>
            <span class="section-titles">
              <span class="section-name">${title}</span>
              <span class="section-summary"
                >${off ? this._t("summary.off") : section.summary}</span
              >
            </span>
          </button>
          ${toggle
            ? html`<ha-switch
                .checked=${!off}
                .disabled=${!!section.locked}
                aria-label=${title}
                title=${section.locked ? this._t("summary.locked") : ""}
                @change=${(ev: Event) => {
                  ev.stopPropagation();
                  const on = (ev.target as HTMLInputElement).checked;
                  if (on) this._open = name;
                  else if (open) this._open = undefined;
                  toggle(on);
                }}
              ></ha-switch>`
            : nothing}
          <ha-svg-icon
            class="chevron"
            .path=${mdiChevronDown}
            @click=${flip}
          ></ha-svg-icon>
        </div>
        ${open
          ? html`<div class="section-body">${section.content()}</div>`
          : nothing}
      </div>
    `;
  }

  private _fields(list: Segment[]): TemplateResult {
    return html`${list.map((segment) =>
      Array.isArray(segment) ? this._form(segment) : this._control(segment)
    )}`;
  }

  private _control(field: Control): TemplateResult {
    const { name, values = [] } = field;
    const t = this._t;
    const data = this._data(this._config!);
    const label = t(name);
    const help = t(`${name}.help`) || undefined;
    const value =
      name === "animations.seasonal" ? this._seasonal(data) : data[name];

    if (field.control === "slider") {
      return slider(
        label,
        help,
        field.slider!,
        this._drag?.name === name ? this._drag.value : value,
        this._number,
        { icon: mdiRestore, label: t("gradient.reset") },
        (dragged) => (this._drag = { name, value: dragged }),
        (changed) => {
          this._drag = undefined;
          this._commit({ [name]: changed });
        }
      );
    }

    const options = values.map(
      (option): Option => ({
        value: option,
        label: t(`opt.${name}.${option}`) || this._attributeName(option),
        icon:
          OPTION_ICONS[`${name}.${option}`] ??
          (name === "current.show_attributes"
            ? WEATHER_ATTRIBUTE_ICON_MAP[option as CurrentWeatherAttributes]
            : undefined),
        picture: this._picture(name, option, data),
      })
    );
    if (field.control === "tiles") {
      return tiles(label, help, options, value, (v) =>
        this._commit({ [name]: v })
      );
    }
    const selected: string[] = field.multiple ? (value ?? []) : [value];
    return chips(label, help, options, selected, (v) => {
      if (!field.multiple) {
        if (v !== value) this._commit({ [name]: v });
        return;
      }
      const next = selected.includes(v)
        ? selected.filter((old) => old !== v)
        : [...selected, v];
      this._commit({
        // Die Effekte haben eine feste Reihenfolge, die Wetterwerte die der Auswahl
        [name]:
          name === "animations.effects"
            ? values.filter((option) => next.includes(option))
            : next,
      });
    });
  }

  private _picture(
    name: string,
    option: string,
    data: FormData
  ): TemplateResult | undefined {
    const style = data["icons.style"] ?? "fill";
    switch (name) {
      case "forecast.mode":
        return option === "chart" ? chartPicture() : columnsPicture();
      case "background.mode":
        return skyPicture(option === "sky");
      case "forecast.temperature_colors":
        return linePicture(option, data.temperature_gradient);
      case "icons.style":
        return meteocon(
          "thunderstorms-rain",
          option as IconStyle,
          false,
          this._textColor()
        );
      case "icons.source":
        if (option === "meteocons") {
          return meteocon("partly-cloudy-day", style, true, this._textColor());
        }
        return option === "builtin" ? builtinIcon() : undefined;
    }
    return undefined;
  }

  private _textColor(): string {
    return getComputedStyle(this).color || "#888";
  }

  private _number = (value: number): string =>
    value.toLocaleString(this.hass.locale?.language ?? this.hass.language, {
      maximumFractionDigits: 2,
    });

  private _seasonal(data: FormData): string {
    const value = data["animations.seasonal"];
    return value === true ? "auto" : value || "off";
  }

  private _group(
    name: string,
    icon: string,
    content: TemplateResult
  ): TemplateResult {
    return html`
      <ha-expansion-panel outlined data-group=${name}>
        <ha-svg-icon slot="leading-icon" .path=${icon}></ha-svg-icon>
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
      const toggle = (name: string): FormSchema => ({
        name,
        selector: BOOLEAN,
      });
      const pick = (name: string, values: readonly string[]): Field => ({
        control: "tiles",
        name,
        values,
      });
      const chip = (
        name: string,
        values: readonly string[],
        multiple = false
      ): Field => ({ control: "chips", name, values, multiple });

      const chart = data["forecast.mode"] === "chart";
      const current = data.forecast_mode !== "show_forecast";
      const forecast = data.forecast_mode !== "show_current";
      const types = data.forecast_types;
      const animated = data["animations.enabled"] !== false;
      const effects: string[] = data["animations.effects"] ?? [];
      const has = (...names: string[]) =>
        names.some((n) => effects.includes(n));
      const manual = data["animations.amount"] === "manual";
      const seasonal = this._seasonal(data);
      const showIcon = data["current.show_icon"] !== false;
      const secondary = data["current.secondary_info_attribute"];
      const attributes: CurrentWeatherAttributes[] =
        data["current.show_attributes"] ?? [];

      const fields: Record<string, Field[]> = {
        general: [
          {
            name: "entity",
            required: true,
            selector: { entity: { domain: "weather" } },
          },
          { name: "name", selector: { text: {} } },
        ],
        current: [
          toggle("current.show_icon"),
          range("current.row_spacing", 0, 40, 1, DEFAULT_ROW_SPACING, "px"),
          chip("current.show_attributes", CURRENT_WEATHER_ATTRIBUTES, true),
          {
            name: "current.temperature_entity",
            selector: sensor("temperature"),
          },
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
        ],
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
          pick("forecast.mode", ["simple", "chart"]),
          pick("forecast_types", ["both", "daily", "hourly"]),
          ...when(
            types === "both",
            chip("default_forecast", ["daily", "hourly"])
          ),
          ...when(
            chart,
            select("forecast.default_chart_attribute", CHART_ATTRIBUTES),
            toggle("forecast.show_attribute_selector")
          ),
          chip("forecast.extra_attribute", [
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
          pick("forecast.temperature_colors", [
            "gradient",
            "thresholds",
            "solid",
          ]),
        ],
        icons: [
          pick("icons.source", ["meteocons", "builtin", "custom"]),
          ...when(
            data["icons.source"] === "meteocons",
            pick("icons.style", ICON_STYLES),
            ...when(current && showIcon, toggle("icons.animate_current")),
            ...when(forecast, toggle("icons.animate_forecast"))
          ),
          ...when(data["icons.source"] === "custom", {
            name: "icons.path",
            selector: { text: {} },
          }),
          ...when(
            current && showIcon,
            range("icons.current_size", 24, 128, 2, 64, "px")
          ),
          ...when(forecast, range("icons.forecast_size", 16, 64, 2, 36, "px")),
        ],
        background: [
          pick("background.mode", ["sky", "theme"]),
          pick("background.day_night", ["sun", "clock"]),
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
          ...(animated
            ? [
                chip("animations.effects", ANIMATION_EFFECTS, true),
                ...when(has("clouds"), toggle("animations.weather_clouds")),
                pick("animations.amount", ["auto", "manual"]),
                ...when(!manual && has("rain"), {
                  name: "animations.rain_rate_entity",
                  selector: sensor(),
                }),
                ...when(!manual, {
                  name: "animations.wind_speed_entity",
                  selector: sensor("wind_speed"),
                }),
                ...when(has("clouds", "sun", "stars"), {
                  name: "animations.cloud_coverage_entity",
                  selector: sensor(),
                }),
                ...(manual ? this._amountSchema(has) : []),
                ...when(
                  has("clouds"),
                  chip("animations.cloud_shapes", ["varied", "original"])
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
          chip("animations.seasonal", SEASONAL_MODES),
          ...when(
            ["auto", "christmas", "halloween"].includes(seasonal),
            toggle("animations.seasonal_lights"),
            ...when(
              data["animations.seasonal_lights"] !== false,
              chip("animations.seasonal_lights_style", ["warm", "multi"])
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
              chip("animations.flight_label", ["flight", "route", "both"])
            ),
            range("animations.plane_speed", 0.25, 2, 0.25, 1),
            toggle("animations.planes_on_load")
          ),
        ],
        performance: [
          pick("performance.quality", ["auto", "high", "medium", "low"]),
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
      return mapValues(fields, segments);
    }
  );

  private _amountSchema(has: (...names: string[]) => boolean): Field[] {
    const setting = (
      name: keyof typeof DEFAULT_CONFIG.animations.settings,
      min: number,
      max: number,
      step: number
    ) =>
      range(
        `animations.settings.${name}`,
        min,
        max,
        step,
        DEFAULT_CONFIG.animations.settings[name]
      );
    return [
      setting("wind_speed", 0.1, 15, 0.1),
      ...when(
        has("rain"),
        setting("rain_count", 0.1, 10, 0.1),
        setting("splash_bounce", 40, 120, 5)
      ),
      ...when(has("snow", "sleet"), setting("snow_count", 0.1, 10, 0.1)),
      ...when(has("wind"), setting("leaf_count", 0.1, 10, 0.1)),
      ...when(
        has("clouds"),
        setting("cloud_count", 1, 20, 1),
        setting("cloud_size", 0.3, 2.5, 0.1)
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

  static styles = [
    controlStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      ha-form {
        display: block;
      }
      .sections {
        border: 1px solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
      }
      .section + .section {
        border-top: 1px solid var(--divider-color);
      }
      .section-head {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-inline-end: 12px;
      }
      .section:first-child .section-head {
        border-start-start-radius: 11px;
        border-start-end-radius: 11px;
      }
      .section:last-child:not(.open) .section-head {
        border-end-start-radius: 11px;
        border-end-end-radius: 11px;
      }
      .section-head:hover {
        background: color-mix(in srgb, var(--primary-color) 6%, transparent);
      }
      .section-button {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 0 12px 16px;
        border: none;
        background: none;
        color: var(--primary-text-color);
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .section-button:disabled {
        cursor: default;
      }
      .section-button:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
      }
      .section-icon {
        display: grid;
        place-items: center;
        flex: none;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        color: var(--primary-color);
        background: var(--wmc-tint);
      }
      .off .section-icon {
        color: var(--secondary-text-color);
        background: var(--secondary-background-color);
      }
      .section-titles {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .section-name {
        font-weight: 500;
      }
      .off .section-name {
        color: var(--secondary-text-color);
      }
      .section-summary {
        color: var(--secondary-text-color);
        font-size: 0.875em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .chevron {
        flex: none;
        color: var(--secondary-text-color);
        cursor: pointer;
        transition: transform 150ms ease;
      }
      .open .chevron {
        transform: rotate(180deg);
      }
      .off .chevron {
        visibility: hidden;
      }
      .section-body {
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding: 8px 16px 20px;
      }
      ha-expansion-panel {
        display: block;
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
    `,
  ];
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
