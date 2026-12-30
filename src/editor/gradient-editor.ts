import { LitElement, css, html, nothing, TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { mdiClose, mdiPlus, mdiRestore } from "@mdi/js";
import { DEFAULT_GRADIENT, normalizeGradient, toHex, toRgb } from "../gradient";
import type { GradientStop } from "../types-fx";
import { Translate } from "./translations";

// fireEvent() aus custom-card-helpers macht aus undefined ein leeres Objekt
const emit = (target: HTMLElement, type: string, detail: unknown): void => {
  target.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, composed: true })
  );
};

const fieldStyles = css`
  input {
    box-sizing: border-box;
    min-width: 0;
    height: 40px;
    padding: 0 10px;
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    background: none;
    color: var(--primary-text-color);
    font: inherit;
  }
  input:focus-visible {
    outline: none;
    border-color: var(--primary-color);
  }
  input[type="color"] {
    flex: none;
    width: 40px;
    padding: 4px;
    cursor: pointer;
  }
`;

/** Farbfeld mit Auswahl und Textfeld; das Textfeld nimmt auch Theme-Variablen an. */
@customElement("wmc-color-field")
export class WmcColorField extends LitElement {
  @property() public label = "";
  @property() public value?: string;
  @property() public placeholder = "";
  /** Nur Hex- und rgb()-Farben zulassen, weil daraus gerechnet wird */
  @property({ type: Boolean }) public plain = false;
  @property({ type: Boolean }) public hideLabel = false;

  protected render(): TemplateResult {
    const rgb = toRgb(this.value);
    return html`
      ${this.hideLabel ? nothing : html`<div class="label">${this.label}</div>`}
      <div class="field">
        <input
          type="color"
          aria-label=${this.label}
          .value=${rgb ? toHex(rgb) : "#808080"}
          @change=${(ev: Event) =>
            this._emit((ev.target as HTMLInputElement).value)}
        />
        <input
          type="text"
          spellcheck="false"
          aria-label=${this.label}
          placeholder=${this.placeholder}
          .value=${this.value ?? ""}
          @change=${this._textChanged}
        />
      </div>
    `;
  }

  private _textChanged(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const value = input.value.trim();
    if (this.plain && !toRgb(value)) {
      input.value = this.value ?? "";
      return;
    }
    this._emit(value || undefined);
  }

  private _emit(value: string | undefined): void {
    emit(this, "color-changed", value);
  }

  static styles = [
    fieldStyles,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .label {
        margin-bottom: 4px;
        color: var(--secondary-text-color);
        font-size: 0.875em;
      }
      .field {
        display: flex;
        gap: 8px;
      }
      .field input[type="text"] {
        flex: 1;
      }
    `,
  ];
}

/** Stützpunkte des Temperaturverlaufs, nach dem Editor der Clock Weather Card. */
@customElement("wmc-gradient-editor")
export class WmcGradientEditor extends LitElement {
  @property({ attribute: false }) public gradient?: GradientStop[];
  @property({ attribute: false }) public t!: Translate;

  protected render(): TemplateResult {
    const stops = normalizeGradient(this.gradient);
    const min = stops[0].value;
    const span = stops[stops.length - 1].value - min;
    const at = (value: number) => ((value - min) / span) * 100;
    const replace = (index: number, change: Partial<GradientStop>) =>
      this._emit(
        stops.map((stop, i) => (i === index ? { ...stop, ...change } : stop))
      );

    return html`
      <div
        class="bar"
        style="background: linear-gradient(to right, ${stops
          .map((stop) => `${stop.color} ${at(stop.value)}%`)
          .join(", ")})"
      ></div>
      ${stops.map(
        (stop, index) => html`
          <div class="stop">
            <input
              type="number"
              step="any"
              aria-label=${`${this.t("gradient.temperature")} ${index + 1}`}
              .value=${String(stop.value)}
              @change=${(ev: Event) => {
                const input = ev.target as HTMLInputElement;
                const value = input.valueAsNumber;
                // Zwei Farben bei derselben Temperatur ergeben keinen Verlauf
                const taken = stops.some(
                  (other, i) => i !== index && other.value === value
                );
                if (Number.isFinite(value) && !taken) replace(index, { value });
                else input.value = String(stop.value);
              }}
            />
            <span class="unit">°C</span>
            <wmc-color-field
              plain
              hideLabel
              .label=${`${this.t("gradient.color")} ${stop.value} °C`}
              .value=${stop.color}
              @color-changed=${(ev: CustomEvent<string | undefined>) => {
                ev.stopPropagation();
                if (ev.detail) replace(index, { color: ev.detail });
              }}
            ></wmc-color-field>
            <ha-icon-button
              .path=${mdiClose}
              .label=${this.t("gradient.remove")}
              .disabled=${stops.length <= 2}
              @click=${() =>
                stops.length > 2 &&
                this._emit(stops.filter((_, i) => i !== index))}
            ></ha-icon-button>
          </div>
        `
      )}
      <div class="actions">
        <ha-button
          size="small"
          appearance="filled"
          @click=${() => {
            const last = stops[stops.length - 1];
            this._emit([
              ...stops,
              { value: last.value + 10, color: last.color },
            ]);
          }}
        >
          <ha-svg-icon slot="start" .path=${mdiPlus}></ha-svg-icon>
          ${this.t("gradient.add")}
        </ha-button>
        ${this.gradient
          ? html`<ha-button
              size="small"
              appearance="plain"
              @click=${() => emit(this, "gradient-changed", undefined)}
            >
              <ha-svg-icon slot="start" .path=${mdiRestore}></ha-svg-icon>
              ${this.t("gradient.reset")}
            </ha-button>`
          : nothing}
      </div>
    `;
  }

  private _emit(stops: GradientStop[]): void {
    const sorted = [...stops].sort((a, b) => a.value - b.value);
    const standard =
      sorted.length === DEFAULT_GRADIENT.length &&
      sorted.every(
        (stop, i) =>
          stop.value === DEFAULT_GRADIENT[i].value &&
          stop.color.toLowerCase() === DEFAULT_GRADIENT[i].color.toLowerCase()
      );
    emit(this, "gradient-changed", standard ? undefined : sorted);
  }

  static styles = [
    fieldStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .bar {
        height: 12px;
        margin-bottom: 6px;
        border-radius: 6px;
      }
      .stop {
        display: grid;
        grid-template-columns: 72px auto minmax(0, 1fr) 40px;
        align-items: center;
        gap: 8px;
      }
      .unit {
        color: var(--secondary-text-color);
      }
      ha-icon-button {
        --mdc-icon-button-size: 40px;
        color: var(--secondary-text-color);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    `,
  ];
}
