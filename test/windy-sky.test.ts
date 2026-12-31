import { describe, expect, it } from "vitest";
import { autoPicture, readEngineInputs, windySky } from "../src/fx/engine";
import type { HomeAssistant } from "../src/fx/types";

const cover = (sensor?: string, attribute?: number) =>
  readEngineInputs(
    {
      states: {
        "weather.home": {
          state: "windy",
          attributes: { cloud_coverage: attribute },
        },
        "sensor.clouds": { state: sensor, attributes: {} },
      },
    } as unknown as HomeAssistant,
    { entity: "weather.home", cloud_coverage_entity: "sensor.clouds" } as never
  ).cloud;

describe("windy sky", () => {
  it.each([
    [undefined, false, false],
    [0, true, false],
    [50, true, true],
    [100, false, true],
  ])("with a cover of %s: light %s, clouds %s", (value, light, clouds) =>
    expect(windySky(value)).toEqual({ light, clouds })
  );

  it("holds the sky while the cover wavers around a break", () => {
    const both = { light: true, clouds: true };
    expect(windySky(18, both).clouds).toBe(true);
    expect(windySky(77, both).light).toBe(true);
    expect(windySky(16, both).clouds).toBe(false);
    expect(windySky(79, both).light).toBe(false);
    expect(windySky(22, { light: true, clouds: false }).clouds).toBe(false);
    expect(windySky(73, { light: false, clouds: true }).light).toBe(false);
  });

  it("prefers the sensor, then the weather service", () => {
    expect(cover("35", 90)).toBe(35);
    expect(cover("unavailable", 90)).toBe(90);
    expect(cover("unknown")).toBeUndefined();
  });

  it("draws more clouds the more the sky is covered", () => {
    const total = (cloud: number) =>
      autoPicture("windy", { cloud }).clouds.reduce((sum, n) => sum + n, 0);
    expect(total(90)).toBeGreaterThan(total(25));
  });
});
