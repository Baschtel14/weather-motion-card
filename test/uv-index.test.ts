import { describe, expect, it } from "vitest";
import { getUvIndexColor } from "../src/data/uv-index";

describe("getUvIndexColor", () => {
  it("returns default property name when value is null", () => {
    expect(getUvIndexColor(null)).toBe("--wmc-chart-uv-bar-color");
  });

  it.each([
    [0, "--wmc-uv-low"],
    [2, "--wmc-uv-low"],
    [3, "--wmc-uv-moderate"],
    [5, "--wmc-uv-moderate"],
    [6, "--wmc-uv-high"],
    [7, "--wmc-uv-high"],
    [8, "--wmc-uv-very-high"],
    [10, "--wmc-uv-very-high"],
    [11, "--wmc-uv-extreme"],
    [15, "--wmc-uv-extreme"],
  ] as const)("maps UV %i to %s", (value, expected) => {
    expect(getUvIndexColor(value)).toBe(expected);
  });

  it.each([
    [2.4, "--wmc-uv-low"],
    [2.6, "--wmc-uv-moderate"],
    [5.5, "--wmc-uv-high"],
    [7.5, "--wmc-uv-very-high"],
    [10.5, "--wmc-uv-extreme"],
  ] as const)("buckets fractional UV %f by its rounded value to %s", (value, expected) => {
    expect(getUvIndexColor(value)).toBe(expected);
  });
});
