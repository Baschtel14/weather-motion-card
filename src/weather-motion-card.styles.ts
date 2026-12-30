import { css, unsafeCSS } from "lit";
// @ts-expect-error: loaded as a string by the bundler
import customStyles from "bundle-text:./weather-motion-card.css";
import { getFxStyles } from "./fx/fx-styles";

export const styles = css`
  ${unsafeCSS(getFxStyles())}
  ${unsafeCSS(customStyles)}
`;
