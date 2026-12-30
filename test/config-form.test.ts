import { describe, expect, it } from "vitest";
import {
  denormalizeConfig,
  normalizeConfig,
} from "../src/editor/config-form";

const base = { type: "custom:weather-motion-card", entity: "weather.demo" };
const edit = (config: object, change: object) =>
  normalizeConfig({ ...denormalizeConfig(config), ...change }, config);

describe("editor form data", () => {
  it("shows both sections when neither flag is set", () => {
    expect(denormalizeConfig(base).forecast_mode).toBe("show_both");
    expect(
      denormalizeConfig({ ...base, show_forecast: false }).forecast_mode
    ).toBe("show_current");
    expect(
      denormalizeConfig({ ...base, show_current: false }).forecast_mode
    ).toBe("show_forecast");
  });

  it("fills in defaults so toggles show what the card does", () => {
    const data = denormalizeConfig(base);
    expect(data["animations.enabled"]).toBe(true);
    expect(data["forecast.temperature_colors"]).toBe("gradient");
    expect(data["animations.settings.cloud_count"]).toBe(3);
  });

  it("accepts show_attributes as a string and as a single object", () => {
    expect(
      denormalizeConfig({ ...base, current: { show_attributes: "humidity" } })[
        "current.show_attributes"
      ]
    ).toEqual(["humidity"]);
    const single = denormalizeConfig({
      ...base,
      current: { show_attributes: { name: "humidity", label: "Feuchte" } },
    });
    expect(single["current.show_attributes"]).toEqual(["humidity"]);
    expect(single["current.attribute_label_humidity"]).toBe("Feuchte");
  });

  it("moves options of the weather forecast card into their groups", () => {
    const data = denormalizeConfig({
      ...base,
      icons_path: "/local/icons",
      temperature_entity: "sensor.temp",
      show_condition_effects: ["rain"],
      forecast: { use_color_thresholds: true },
    });
    expect(data["icons.source"]).toBe("custom");
    expect(data["icons.path"]).toBe("/local/icons");
    expect(data["current.temperature_entity"]).toBe("sensor.temp");
    expect(data["animations.effects"]).toEqual(["rain", "sleet"]);
    expect(data["forecast.temperature_colors"]).toBe("thresholds");
  });
});

describe("editor output", () => {
  it("adds nothing that was not chosen", () => {
    expect(edit(base, {})).toEqual(base);
  });

  it("writes only the changed option", () => {
    expect(edit(base, { "background.mode": "theme" })).toEqual({
      ...base,
      background: { mode: "theme" },
    });
    expect(
      edit(base, { "animations.settings.rain_count": 3 })
    ).toEqual({ ...base, animations: { settings: { rain_count: 3 } } });
  });

  it("keeps defaults the user spelled out and removes cleared values", () => {
    const config = { ...base, name: "Zuhause", icons: { style: "fill" } };
    expect(edit(config, { name: "" })).toEqual({
      ...base,
      icons: { style: "fill" },
    });
  });

  it("can hide and show a section again", () => {
    const hidden = edit(base, { forecast_mode: "show_current" });
    expect(hidden).toEqual({ ...base, show_forecast: false });
    const shown = edit(hidden, { forecast_mode: "show_both" });
    expect(shown.show_forecast).toBe(true);
  });

  it("supports none, automatic and custom secondary info", () => {
    const key = "current.secondary_info_attribute";
    const none = edit(base, { [key]: "none" });
    expect(none.current).toEqual({ secondary_info_attribute: "none" });
    expect(edit(none, { [key]: "auto" })).toEqual(base);

    const custom = edit(edit(base, { [key]: "custom" }), {
      "current.secondary_entity": "sensor.pv",
    });
    expect(custom.current).toEqual({
      secondary_info_attribute: { entity: "sensor.pv" },
    });
  });

  it("keeps the object form of secondary info when something else changes", () => {
    const secondary_info_attribute = {
      name: "humidity",
      entity: "sensor.hum",
      icon: "mdi:water",
    };
    const config = { ...base, current: { secondary_info_attribute } };
    expect(edit(config, { name: "X" }).current).toEqual({
      secondary_info_attribute,
    });
    expect(
      edit(config, { "current.secondary_info_attribute": "pressure" }).current
    ).toEqual({ secondary_info_attribute: "pressure" });
  });

  it("drops overrides of attributes that are no longer selected", () => {
    const config = {
      ...base,
      current: {
        show_attributes: [
          { name: "humidity", entity: "sensor.hum" },
          "pressure",
          { entity: "sensor.pv" },
        ],
      },
    };
    expect(
      edit(config, { "current.show_attributes": ["pressure"] }).current
    ).toEqual({ show_attributes: ["pressure", { entity: "sensor.pv" }] });
  });

  it("keeps actions whole", () => {
    const tap = { action: "navigate", navigation_path: "/lovelace/wetter" };
    const config = { ...base, forecast_action: { tap_action: tap } };
    expect(edit(config, { name: "X" }).forecast_action).toEqual({
      tap_action: tap,
    });
  });
});

describe("options for clouds, icon and row spacing", () => {
  it("shows the defaults without writing them", () => {
    const data = denormalizeConfig(base);
    expect(data["animations.weather_clouds"]).toBe(true);
    expect(data["current.show_icon"]).toBe(true);
    expect(data["current.row_spacing"]).toBe(10);
    expect(edit(base, {})).toEqual(base);
  });

  it("writes only what was changed and removes it on reset", () => {
    const changed = edit(base, {
      "current.show_icon": false,
      "current.row_spacing": 0,
      "animations.weather_clouds": false,
    });
    expect(changed).toEqual({
      ...base,
      current: { show_icon: false, row_spacing: 0 },
      animations: { weather_clouds: false },
    });
    expect(
      edit(changed, { "current.row_spacing": undefined }).current
    ).toEqual({ show_icon: false });
  });
});
