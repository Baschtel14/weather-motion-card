import { merge } from "lodash-es";
import { normalizeGradient } from "./gradient";
import {
  DEFAULT_CHART_ATTRIBUTE,
  ForecastMode,
  WeatherMotionCardConfig,
} from "./types";
import { ANIMATION_EFFECTS, AnimationEffect } from "./types-fx";

/** Zusätzlicher Abstand über und unter der ersten Zeile in Pixeln */
export const DEFAULT_ROW_SPACING = 10;

export const DEFAULT_CONFIG = {
  type: "custom:weather-motion-card",
  show_current: true,
  show_forecast: true,
  default_forecast: "daily",
  forecast_types: "both",
  current: {
    show_icon: true,
    row_spacing: DEFAULT_ROW_SPACING,
  },
  forecast: {
    mode: ForecastMode.Simple,
    show_sun_times: true,
    temperature_colors: "gradient",
    default_chart_attribute: DEFAULT_CHART_ATTRIBUTE,
    show_attribute_selector: false,
    hourly_group_size: 1,
    scroll_to_selected: true,
  },
  icons: {
    source: "meteocons",
    style: "fill",
    animate_current: true,
    animate_forecast: false,
  },
  background: {
    mode: "sky",
    day_night: "sun",
    sunrise_hour: 6,
    sunset_hour: 20,
  },
  animations: {
    enabled: true,
    effects: [...ANIMATION_EFFECTS] as AnimationEffect[],
    amount: "auto",
    // Nur bei `amount: manual`
    settings: {
      wind_speed: 2,
      rain_count: 1,
      snow_count: 1,
      leaf_count: 1,
      cloud_count: 3,
      cloud_size: 1,
      splash_bounce: 80,
    },
    weather_clouds: true,
    cloud_shapes: "varied",
    lightning_shake: false,
    spill_particles: false,
    seasonal: "off",
    seasonal_lights: true,
    seasonal_lights_style: "warm",
    seasonal_flyovers: true,
    seasonal_sky: true,
    seasonal_snow: true,
    show_flight_labels: true,
    flight_label: "flight",
    plane_speed: 1,
    planes_on_load: false,
  },
  performance: {
    quality: "auto",
    pause_unfocused: false,
    webgl: false,
  },
  forecast_action: {
    tap_action: { action: "toggle-forecast" },
    hold_action: { action: "select-forecast-attribute" },
  },
  tap_action: { action: "more-info" },
} satisfies Partial<WeatherMotionCardConfig>;

/** Effektnamen der Weather Forecast Card und ihre Entsprechung hier */
const LEGACY_EFFECTS: Record<string, AnimationEffect[]> = {
  rain: ["rain", "sleet"],
  snow: ["snow", "sleet"],
  lightning: ["lightning"],
  sky: ["stars"],
  moon: ["stars"],
  sun: ["sun"],
  cloud: ["clouds"],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Überträgt Optionen der Weather Forecast Card auf die neuen Gruppen, ohne etwas zu
 * überschreiben, das bereits in neuer Form angegeben ist. Liefert immer eine Kopie.
 */
export function migrateConfig(
  input: WeatherMotionCardConfig
): WeatherMotionCardConfig {
  const config = { ...input } as WeatherMotionCardConfig;

  // YAML-Schlüssel ohne Inhalt kommen als null an
  for (const [key, value] of Object.entries(config)) {
    if (value === null) delete (config as unknown as Record<string, unknown>)[key];
  }

  if (config.temperature_entity) {
    config.current = {
      ...config.current,
      temperature_entity:
        config.current?.temperature_entity || config.temperature_entity,
    };
  }
  delete config.temperature_entity;

  if (config.icons_path?.trim()) {
    config.icons = {
      source: "custom",
      ...config.icons,
      path: config.icons?.path ?? config.icons_path.trim(),
    };
  }
  delete config.icons_path;

  const legacy = config.show_condition_effects;
  if (legacy !== undefined) {
    if (legacy === false || (Array.isArray(legacy) && legacy.length === 0)) {
      config.animations = { enabled: false, ...config.animations };
      config.background = { mode: "theme", ...config.background };
    } else if (Array.isArray(legacy)) {
      const effects = legacy.flatMap((name) => LEGACY_EFFECTS[name] ?? []);
      config.animations = {
        effects: ANIMATION_EFFECTS.filter((name) => effects.includes(name)),
        ...config.animations,
      };
    }
  }
  delete config.show_condition_effects;
  delete config.show_moon_phase;

  const thresholds = config.forecast?.use_color_thresholds;
  if (config.forecast && thresholds !== undefined) {
    const forecast = { ...config.forecast };
    delete forecast.use_color_thresholds;
    forecast.temperature_colors ??= thresholds ? "thresholds" : "solid";
    config.forecast = forecast;
  }

  return config;
}

/** Vollständige Konfiguration mit Standardwerten, wie die Karte sie verwendet. */
export function resolveConfig(
  input: WeatherMotionCardConfig
): WeatherMotionCardConfig {
  const migrated = migrateConfig(input);
  const config = merge(
    {},
    DEFAULT_CONFIG,
    migrated
  ) as WeatherMotionCardConfig;

  // merge() mischt Listen elementweise; eine kürzere Auswahl bekäme sonst Standardwerte angehängt
  const effects = migrated.animations?.effects;
  if (Array.isArray(effects)) {
    config.animations!.effects = ANIMATION_EFFECTS.filter((name) =>
      effects.includes(name)
    );
  }
  config.temperature_gradient = normalizeGradient(migrated.temperature_gradient);

  // Die Startansicht muss zu den geladenen Vorhersagen passen
  if (config.forecast_types === "daily" || config.forecast_types === "hourly") {
    config.default_forecast = config.forecast_types;
  }
  if (!isRecord(config.forecast)) config.forecast = { ...DEFAULT_CONFIG.forecast };
  return config;
}
