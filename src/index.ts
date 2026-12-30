import { WeatherMotionCard } from "./weather-motion-card";
import { version } from "../package.json";
import "./editor/weather-motion-card-editor";

declare global {
  interface Window {
    customCards: Array<object>;
  }
}

customElements.define("weather-motion-card", WeatherMotionCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "weather-motion-card",
  name: "Weather Motion Card",
  description:
    "Animierte Wetterkarte mit Vorhersage, Temperatur-Farbverlauf und animierten Symbolen",
  preview: true,
  documentationURL: "https://github.com/Baschtel14/weather-motion-card",
});

console.info(
  `%cWEATHER-MOTION-CARD %c${version}`,
  "color: orange; font-weight: bold; background: black",
  "color: white; font-weight: bold; background: dimgray"
);
