import { html, LitElement, nothing, TemplateResult } from "lit";
import {
  formatTemperature,
  ForecastAttribute,
  hasPrecipitation,
  WeatherEntity,
} from "../data/weather";
import { ExtendedHomeAssistant, WeatherMotionCardConfig } from "../types";
import { customElement, property } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";

@customElement("wmc-forecast-details")
export class WmcForecastDetails extends LitElement {
  @property({ attribute: false }) hass!: ExtendedHomeAssistant;
  @property({ attribute: false }) weatherEntity?: WeatherEntity;
  @property({ attribute: false }) forecast!: ForecastAttribute;
  @property({ attribute: false }) config!: WeatherMotionCardConfig;
  @property({ attribute: false }) maxPrecipitation?: number;
  /** false: no item in this forecast has precipitation, so no row is reserved */
  @property({ attribute: false }) showPrecipitation = true;

  protected createRenderRoot() {
    return this;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this.forecast) {
      return nothing;
    }

    const precipitation = this.forecast.precipitation || 0;
    const barHeightPct = this.computePrecipitationBarHeight(precipitation);
    const precipitationAvailable = hasPrecipitation(this.forecast);

    return html`
      <div class="wmc-forecast-slot-temperature">
        <span class="wmc-forecast-temperature-high wmc-small">
          ${this.formatTemperature(this.forecast.temperature)}°</span
        >${this.forecast.templow != null
          ? html`<span
              class="wmc-forecast-temperature-low wmc-secondary wmc-small"
              >/${this.formatTemperature(this.forecast.templow)}°</span
            >`
          : nothing}
      </div>
      ${this.showPrecipitation
        ? html`<div
        class=${classMap({
          "wmc-forecast-precip-amount-container": true,
          "wmc-not-available": !precipitationAvailable,
        })}
      >
        <div
          class="wmc-forecast-precip-amount-bar"
          style="--forecast-precipitation-bar-height-pct: ${barHeightPct}%;"
        ></div>
        <span class="wmc-forecast-precip-amount">
          ${precipitation.toFixed(1)}
        </span>
      </div>`
        : nothing}
    `;
  }

  private formatTemperature(value: number): string {
    const precision = this.config?.forecast?.temperature_precision;
    // Without a configured precision the compact view keeps whole degrees
    return this.weatherEntity && precision != null
      ? `${formatTemperature(this.hass, this.weatherEntity, value, precision, true)}`
      : `${Math.round(value)}`;
  }

  /**
   * Computes the height of the precipitation bar based on the precipitation amount.
   *
   * Larger amounts result in taller bars, capped at the maximum height defined. Minimal
   * precipitation values result in very small or zero-height bars.
   *
   * @param precipitation The precipitation amount.
   * @returns The height of the precipitation bar in percent.
   */
  private computePrecipitationBarHeight(precipitation: number): number {
    if (precipitation < 0.1) {
      return 0;
    } else if (precipitation < 0.2) {
      return 10;
    }

    const maxPrecip = this.maxPrecipitation || 10;

    // Calculate bar height as a percentage (0-100), rounded to integer
    const percent = (precipitation / maxPrecip) * 100;
    return Math.round(Math.min(percent, 100));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "wmc-forecast-details": WmcForecastDetails;
  }
}
