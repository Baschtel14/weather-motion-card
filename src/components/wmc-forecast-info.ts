import { html, LitElement, nothing, TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import { getUvIndexColor } from "../data/uv-index";
import { ForecastAttribute, WeatherEntity } from "../data/weather";
import { ExtendedHomeAssistant, WeatherMotionCardConfig } from "../types";
import { logger } from "../logger";
import "./wmc-wind-indicator";

/**
 * Whether the extra attribute puts anything below the forecast at all. Without content no row
 * is rendered, otherwise the card would end in an empty strip.
 */
export function hasExtraInfo(
  forecast: ForecastAttribute[],
  attribute: string | undefined
): boolean {
  switch (attribute) {
    case "precipitation_probability":
      return forecast.some(
        (item) => Math.round(item.precipitation_probability || 0) > 0
      );
    case "uv_index":
      return forecast.some((item) => item.uv_index != null);
    case "wind_bearing":
    case "wind_direction":
      return forecast.some(
        (item) => item.wind_bearing != null || item.wind_speed != null
      );
    default:
      return false;
  }
}

@customElement("wmc-forecast-info")
export class WmcForecastInfo extends LitElement {
  @property({ attribute: false }) hass!: ExtendedHomeAssistant;
  @property({ attribute: false }) weatherEntity!: WeatherEntity;
  @property({ attribute: false }) forecast!: ForecastAttribute;
  @property({ attribute: false }) config!: WeatherMotionCardConfig;

  protected createRenderRoot() {
    return this;
  }

  render() {
    if (!this.forecast) {
      return nothing;
    }

    return html`
      <div class="wmc-forecast-slot-info">
        ${this.getExtraInfo() ?? nothing}
      </div>
    `;
  }

  private getExtraInfo(): TemplateResult | null {
    const attribute = this.config?.forecast?.extra_attribute;
    if (!attribute) {
      return null;
    }

    if (attribute === "precipitation_probability") {
      const probability = Math.round(
        this.forecast.precipitation_probability || 0
      );

      return probability > 0
        ? html`
            <span class="wmc-forecast-precip-probability wmc-secondary">
              ${probability < 10 ? `<10%` : `${probability}%`}
            </span>
          `
        : null;
    } else if (attribute === "uv_index") {
      const raw = this.forecast.uv_index;
      if (raw == null) {
        return null;
      }
      const rounded = Math.round(raw);
      const colorProp = getUvIndexColor(raw);
      return html`
        <span
          class="wmc-forecast-extra-uv-index wmc-secondary"
          style=${styleMap({ color: `var(${colorProp})` })}
          >${String(rounded)}</span
        >
      `;
    } else if (attribute === "wind_bearing" || attribute === "wind_direction") {
      return html`<wmc-wind-indicator
        .hass=${this.hass}
        .weatherEntity=${this.weatherEntity}
        .forecast=${this.forecast}
        .type="${attribute === "wind_direction" ? "direction" : "bearing"}"
      ></wmc-wind-indicator>`;
    } else {
      logger.warn(`Unsupported forecast.extra_attribute: ${attribute}`);
    }

    return null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "wmc-forecast-info": WmcForecastInfo;
  }
}
