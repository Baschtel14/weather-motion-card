/** Einstellungen für Symbole, Himmel, Animationen, Leistung und Farbverlauf. */

export const ANIMATION_EFFECTS = [
  "sun",
  "clouds",
  "rain",
  "snow",
  "sleet",
  "wind",
  "lightning",
  "fog",
  "stars",
] as const;
export type AnimationEffect = (typeof ANIMATION_EFFECTS)[number];

export type TemperatureColorMode = "gradient" | "thresholds" | "solid";

/** Farbe bei einer Temperatur in °C, unabhängig von der Anzeigeeinheit. */
export interface GradientStop {
  value: number;
  color: string;
}

export const ICON_STYLES = ["line", "fill", "flat", "monochrome"] as const;
export type IconStyle = (typeof ICON_STYLES)[number];

export interface IconsConfig {
  source?: "meteocons" | "builtin" | "custom";
  style?: IconStyle;
  animate_current?: boolean;
  animate_forecast?: boolean;
  /** Größe in Pixeln */
  current_size?: number;
  forecast_size?: number;
  /** Ordner mit eigenen SVG-Dateien, nur bei `source: custom` */
  path?: string;
}

export interface BackgroundColors {
  sunny?: string;
  cloudy?: string;
  rainy?: string;
  stormy?: string;
  snowy?: string;
  windy?: string;
  text?: string;
  temperature?: string;
  sun?: string;
  rain?: string;
  snow?: string;
}

export interface BackgroundConfig {
  /** `sky`: gemalter Himmel, `theme`: Hintergrund des HA-Themes */
  mode?: "sky" | "theme";
  /** `sun`: nach der Sonne-Entität, `clock`: nach festen Uhrzeiten */
  day_night?: "sun" | "clock";
  sunrise_hour?: number;
  sunset_hour?: number;
  sun_entity?: string;
  moon_entity?: string;
  colors?: BackgroundColors;
}

export interface EngineSettings {
  wind_speed?: number;
  rain_count?: number;
  snow_count?: number;
  leaf_count?: number;
  cloud_count?: number;
  cloud_size?: number;
  splash_bounce?: number;
}

export const SEASONAL_MODES = [
  "off",
  "auto",
  "christmas",
  "new_year",
  "halloween",
  "meteors",
  "national_day",
  "lanterns",
  "fireflies",
] as const;

export interface AnimationsConfig {
  enabled?: boolean;
  effects?: AnimationEffect[];
  /** `auto`: Stärke aus den Wetterdaten, `manual`: aus `settings` */
  amount?: "auto" | "manual";
  settings?: EngineSettings;
  /** Wolken auch bei Regen, Schnee, Gewitter und bewölktem Wind */
  weather_clouds?: boolean;
  cloud_shapes?: "varied" | "original";
  lightning_shake?: boolean;
  spill_particles?: boolean;
  rain_rate_entity?: string;
  cloud_coverage_entity?: string;
  wind_speed_entity?: string;
  seasonal?: (typeof SEASONAL_MODES)[number] | boolean;
  seasonal_lights?: boolean;
  seasonal_lights_style?: "warm" | "multi";
  seasonal_flyovers?: boolean;
  seasonal_sky?: boolean;
  seasonal_snow?: boolean;
  country?: string;
  aurora_entity?: string;
  flights_entity?: string;
  show_flight_labels?: boolean;
  flight_label?: "flight" | "route" | "both";
  plane_speed?: number;
  planes_on_load?: boolean;
}

export interface PerformanceConfig {
  quality?: "auto" | "high" | "medium" | "low";
  max_fps?: number;
  pause_unfocused?: boolean;
  webgl?: boolean;
}
