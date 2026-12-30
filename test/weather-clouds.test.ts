import { describe, expect, it } from "vitest";
import { autoPicture, hasWeatherClouds } from "../src/fx/engine";
import { getWeatherClass } from "../src/fx/utils";

const clouds = (state: string) =>
  hasWeatherClouds(getWeatherClass(state), state);
const total = (cls: string, cloud?: number) =>
  autoPicture(cls, { cloud }).clouds.reduce((sum, n) => sum + n, 0);

describe("clouds that come with the weather", () => {
  it.each([
    "rainy",
    "pouring",
    "lightning",
    "lightning-rainy",
    "snowy",
    "snowy-rainy",
    "hail",
    "windy-variant",
  ])("adds clouds to %s", (state) => expect(clouds(state)).toBe(true));

  it.each(["sunny", "clear-night", "windy", "fog", "exceptional"])(
    "adds none to %s",
    (state) => expect(clouds(state)).toBe(false)
  );

  it("keeps the sky covered in rain whatever the cloud cover says", () => {
    expect(total("rainy")).toBeGreaterThanOrEqual(5);
    expect(total("rainy", 0)).toBeGreaterThanOrEqual(5);
    expect(total("rainy", 100)).toBeLessThanOrEqual(8);
  });
});
