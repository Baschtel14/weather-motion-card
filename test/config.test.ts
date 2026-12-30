import { describe, expect, it } from "vitest";
import { migrateConfig, resolveConfig } from "../src/config";
import { WeatherMotionCardConfig } from "../src/types";

const base = (extra: object) =>
  ({
    type: "custom:weather-motion-card",
    entity: "weather.home",
    ...extra,
  }) as WeatherMotionCardConfig;

describe("config", () => {
  it("takes over options of the Weather Forecast Card", () => {
    const config = migrateConfig(
      base({
        icons_path: " /local/icons ",
        temperature_entity: "sensor.temp",
        show_condition_effects: ["rain", "sky"],
        show_moon_phase: true,
        forecast: { use_color_thresholds: true },
      })
    );

    expect(config).toEqual(
      base({
        icons: { source: "custom", path: "/local/icons" },
        current: { temperature_entity: "sensor.temp" },
        animations: { effects: ["rain", "sleet", "stars"] },
        forecast: { temperature_colors: "thresholds" },
      })
    );
  });

  it("turns off sky and animations when the old effects were off", () => {
    for (const value of [false, []]) {
      const config = resolveConfig(base({ show_condition_effects: value }));
      expect(config.animations?.enabled).toBe(false);
      expect(config.background?.mode).toBe("theme");
    }
  });

  it("does not modify the given config", () => {
    const input = Object.freeze(
      base({ icons_path: "/x", forecast: Object.freeze({ use_color_thresholds: false }) })
    );
    expect(() => resolveConfig(input)).not.toThrow();
  });

  it("keeps a shorter effect list as it is", () => {
    const config = resolveConfig(base({ animations: { effects: ["snow"] } }));
    expect(config.animations?.effects).toEqual(["snow"]);
  });

  it("starts with the only forecast type that is loaded", () => {
    const config = resolveConfig(
      base({ forecast_types: "hourly", default_forecast: "daily" })
    );
    expect(config.default_forecast).toBe("hourly");
  });

  it("treats empty YAML keys as not set", () => {
    const config = resolveConfig(base({ forecast: null, animations: null }));
    expect(config.forecast?.temperature_colors).toBe("gradient");
    expect(config.animations?.enabled).toBe(true);
  });
});
