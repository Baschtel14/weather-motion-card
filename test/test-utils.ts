import { expect } from "vitest";
import { WeatherMotionCard } from "../src/weather-motion-card";
import { html } from "lit";
import { WmcForecastChart } from "../src/components/wmc-forecast-chart";
import { Chart } from "chart.js";
import { fixture } from "@open-wc/testing";
import {
  ExtendedHomeAssistant,
  ForecastMode,
  WeatherMotionCardConfig,
} from "../src/types";

type TestFixtureOptions = {
  chartStyles?: Record<string, string>;
};

type TestFixtureResult = {
  card: WeatherMotionCard;
  chart?: Chart;
};

export const createWeatherMotionCardTestFixture = async (
  hass: ExtendedHomeAssistant,
  config: WeatherMotionCardConfig,
  options?: TestFixtureOptions
): Promise<TestFixtureResult> => {
  const card = await fixture<WeatherMotionCard>(html`
    <weather-motion-card
      .hass=${hass}
      .config=${config}
    ></weather-motion-card>
  `);

  expect(card).not.toBeNull();
  expect(card).toBeInstanceOf(WeatherMotionCard);

  card.setConfig(config);
  await card.updateComplete;

  await new Promise((resolve) => setTimeout(resolve, 150));

  let chart: WmcForecastChart | undefined;

  if (config.forecast?.mode === ForecastMode.Chart) {
    const chartElement = card.shadowRoot!.querySelector(
      "wmc-forecast-chart"
    ) as WmcForecastChart;

    expect(chartElement).not.toBeNull();

    Object.entries(options?.chartStyles ?? {}).forEach(([key, value]) => {
      chartElement.style.setProperty(key, value);
    });

    // Force chart initialization
    chartElement.itemWidth = 100;
    await chartElement.updateComplete;

    // @ts-expect-error: _chart is private
    chartElement.initChart();

    // @ts-expect-error: _chart is private
    chart = chartElement._chart as Chart;
  }

  return { card, chart };
};
