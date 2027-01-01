import { describe, expect, it } from "vitest";
import { seasonsOn } from "../src/fx/seasons";

const runs = (month: number, day: number, hour: number, minute = 0) =>
  seasonsOn("auto", { year: 2026, month, day, hour, minute }).includes("new_year");

describe("Feuerwerk zu Neujahr", () => {
  it("läuft an Silvester ab 18 Uhr", () => {
    expect(runs(12, 31, 17, 59)).toBe(false);
    expect(runs(12, 31, 18)).toBe(true);
    expect(runs(12, 31, 23, 59)).toBe(true);
  });

  it("läuft an Neujahr bis 2 Uhr", () => {
    expect(runs(1, 1, 0)).toBe(true);
    expect(runs(1, 1, 1, 59)).toBe(true);
    expect(runs(1, 1, 2)).toBe(false);
    expect(runs(1, 1, 19)).toBe(false);
  });

  it("läuft an anderen Tagen nicht", () => {
    expect(runs(12, 30, 20)).toBe(false);
    expect(runs(1, 2, 0, 30)).toBe(false);
  });
});
