// Entwicklungsseite ohne Home Assistant: npm run dev
//   ?config={...}      eine Karte mit dieser Konfiguration
//   ?state=rainy       Wetterlage    ?sun=-20   Sonnenhöhe    ?dark    dunkles Theme
import "../test/mocks";
import { MockHass } from "../test/mocks";

const params = new URLSearchParams(location.search);
const STATES = [
  "sunny", "clear-night", "partlycloudy", "cloudy", "fog", "rainy", "pouring", "hail",
  "snowy", "snowy-rainy", "lightning", "lightning-rainy", "windy", "exceptional",
];

interface CardElement extends HTMLElement {
  setConfig(config: unknown): void;
  hass: unknown;
}

const main = document.querySelector("main")!;
document.documentElement.classList.toggle("dark", params.has("dark"));

function hassFor(state: string, elevation: number) {
  const mock = new MockHass();
  mock.setDarkMode(params.has("dark"));
  mock.setCurrentConditions(state);
  const hass = mock.getHass() as unknown as {
    states: Record<string, unknown>;
    language: string;
  };
  hass.states["sun.sun"] = {
    entity_id: "sun.sun",
    state: elevation > -0.8 ? "above_horizon" : "below_horizon",
    attributes: { elevation, rising: false },
  };
  return hass;
}

function addCard(state: string, config: Record<string, unknown>) {
  const elevation = Number(params.get("sun") ?? (state === "clear-night" ? -25 : 40));
  const card = document.createElement("weather-motion-card") as CardElement;
  card.setConfig({ type: "custom:weather-motion-card", entity: "weather.demo", name: state, ...config });
  card.hass = hassFor(state, elevation);
  card.dataset.state = state;
  main.append(card);
  return card;
}

const own = params.get("config");
if (own) {
  addCard(params.get("state") ?? "sunny", JSON.parse(own));
} else {
  const states = params.get("state")?.split(",") ?? STATES;
  states.forEach((state, i) =>
    addCard(state, { forecast: { mode: i % 2 ? "simple" : "chart", extra_attribute: "wind_bearing" } })
  );
}
Object.assign(window, { addCard, hassFor });
