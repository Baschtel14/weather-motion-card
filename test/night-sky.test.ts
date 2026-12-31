import { describe, expect, it } from "vitest";
import { autoPicture, hasNightSky } from "../src/fx/engine";
import { getWeatherClass } from "../src/fx/utils";

const moon = (state: string, night: boolean) =>
  hasNightSky(getWeatherClass(state), night);

describe("moon and stars", () => {
  it("take the sun's place on a partly cloudy night", () => {
    expect(moon("partlycloudy", true)).toBe(true);
    expect(moon("partlycloudy", false)).toBe(false);
  });

  it("stay on a clear night", () => {
    expect(moon("clear-night", true)).toBe(true);
    expect(moon("clear-night", false)).toBe(true);
  });

  it.each(["cloudy", "rainy", "fog", "windy-variant", "snowy"])(
    "stay hidden behind %s",
    (state) => expect(moon(state, true)).toBe(false)
  );

  it("shows fewer stars between clouds than on a clear night", () => {
    const stars = (cls: string) => autoPicture(cls, {}).stars;
    expect(stars("partly-cloudy")).toBeLessThan(stars("clear-night"));
    expect(stars("partly-cloudy")).toBeGreaterThan(0);
  });
});
