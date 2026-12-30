import { describe, expect, it } from "vitest";
import { WeatherMotionCard } from "../src/weather-motion-card";
import { ForecastMode, WeatherMotionCardConfig } from "../src/types";

import "../src/index";

function createCard(
  config: Partial<WeatherMotionCardConfig> = {}
): WeatherMotionCard {
  const card = document.createElement(
    "weather-motion-card"
  ) as WeatherMotionCard;

  card.setConfig({
    type: "custom:weather-motion-card",
    entity: "weather.demo",
    ...config,
  } as WeatherMotionCardConfig);

  return card;
}

describe("weather-motion-card grid options", () => {
  it("is as tall as its content, so the margins are equal on all sides", () => {
    const options = createCard().getGridOptions();

    expect(options.columns).toBe(12);
    expect(options.rows).toBe("auto");
    expect(Number.isInteger(options.min_rows)).toBe(true);
  });

  it("never reports a minimum larger than the card size", () => {
    const configs: Partial<WeatherMotionCardConfig>[] = [
      {},
      { show_current: false },
      { show_forecast: false },
      { forecast: { mode: ForecastMode.Chart } },
      { current: { show_attributes: true } },
    ];

    for (const config of configs) {
      const card = createCard(config);
      expect(card.getGridOptions().min_rows).toBeLessThanOrEqual(
        card.getCardSize()
      );
    }
  });

  it("requires more rows for the taller chart forecast than the simple forecast", () => {
    const simple = createCard({
      forecast: { mode: ForecastMode.Simple },
    }).getCardSize();
    const chart = createCard({
      forecast: { mode: ForecastMode.Chart },
    }).getCardSize();

    expect(chart).toBeGreaterThan(simple);
  });

  it("reserves extra height when current attributes are shown", () => {
    const without = createCard({
      current: { show_attributes: false },
    }).getCardSize();
    const withAttrs = createCard({
      current: { show_attributes: true },
    }).getCardSize();

    expect(withAttrs).toBeGreaterThan(without);
  });

  it("drops a block's rows when that block is hidden", () => {
    const both = createCard().getCardSize();
    const currentOnly = createCard({ show_forecast: false }).getCardSize();
    const forecastOnly = createCard({ show_current: false }).getCardSize();

    expect(currentOnly).toBeLessThan(both);
    expect(forecastOnly).toBeLessThan(both);
  });

  it("widens the minimum columns only when both blocks are shown", () => {
    expect(createCard().getGridOptions().min_columns).toBe(6);
    expect(
      createCard({ show_forecast: false }).getGridOptions().min_columns
    ).toBe(4);
    expect(
      createCard({ show_current: false }).getGridOptions().min_columns
    ).toBe(4);
  });
});
