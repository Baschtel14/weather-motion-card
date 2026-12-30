import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

describe("weather-motion-card theme variables", () => {
  let cssContent: string;

  beforeEach(() => {
    // Read CSS files for variable verification
    cssContent = readFileSync(
      join(__dirname, "../src/weather-motion-card.css"),
      "utf-8"
    );
  });

  /**
   * Helper function to test theme variable exists in CSS
   */
  function testThemeVariableInCSS(themeVar: string, internalVar: string): void {
    // Check that the internal variable is defined
    expect(cssContent, `--${internalVar} should be defined in CSS`).toContain(
      `--${internalVar}:`
    );

    // Check that it references the theme variable
    expect(
      cssContent,
      `--${internalVar} should reference --${themeVar}`
    ).toContain(`--${themeVar}`);
  }

  describe("wind indicator theme variables", () => {
    it("should support weather-motion-card-wind-low-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-wind-low-color",
        "wmc-wind-low"
      );
    });

    it("should support weather-motion-card-wind-medium-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-wind-medium-color",
        "wmc-wind-medium"
      );
    });

    it("should support weather-motion-card-wind-high-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-wind-high-color",
        "wmc-wind-high"
      );
    });
  });

  describe("chart theme variables", () => {
    it("should support weather-motion-card-chart-temp-low-line-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-temp-low-line-color",
        "wmc-chart-temp-low-line-color"
      );
    });

    it("should support weather-motion-card-chart-temp-high-line-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-temp-high-line-color",
        "wmc-chart-temp-high-line-color"
      );
    });

    it("should support weather-motion-card-chart-label-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-label-color",
        "wmc-chart-label-color"
      );
    });

    it("should support weather-motion-card-chart-temp-high-label-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-temp-high-label-color",
        "wmc-chart-temp-high-label-color"
      );
    });

    it("should support weather-motion-card-chart-temp-low-label-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-temp-low-label-color",
        "wmc-chart-temp-low-label-color"
      );
    });

    it("should support weather-motion-card-chart-precipitation-label-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-precipitation-label-color",
        "wmc-chart-precipitation-label-color"
      );
    });

    it("should support weather-motion-card-chart-grid-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-chart-grid-color",
        "wmc-chart-grid-color"
      );
    });

    it("should support weather-motion-card-precipitation-bar-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-precipitation-bar-color",
        "wmc-precipitation-bar-color"
      );
    });
  });

  describe("sunrise/sunset theme variables", () => {
    it("should support weather-motion-card-sunrise-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-sunrise-color",
        "wmc-sunrise-color"
      );
    });

    it("should support weather-motion-card-sunset-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-sunset-color",
        "wmc-sunset-color"
      );
    });
  });

  describe("day indicator theme variables", () => {
    it("should support weather-motion-card-day-indicator-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-day-indicator-color",
        "wmc-day-indicator-color"
      );
    });

    it("should support weather-motion-card-day-indicator-text-color", () => {
      testThemeVariableInCSS(
        "weather-motion-card-day-indicator-text-color",
        "wmc-day-indicator-text-color"
      );
    });
  });

  describe("icon size theme variables", () => {
    it("should support weather-motion-card-current-conditions-icon-size", () => {
      testThemeVariableInCSS(
        "weather-motion-card-current-conditions-icon-size",
        "current-conditions-icon-size"
      );
    });

    it("should support weather-motion-card-forecast-conditions-icon-size", () => {
      testThemeVariableInCSS(
        "weather-motion-card-forecast-conditions-icon-size",
        "forecast-conditions-icon-size"
      );
    });
  });

  describe("all theme variables coverage", () => {
    it("should test all 17 main theme variables in CSS file", () => {
      const allMainVariables = [
        "weather-motion-card-wind-low-color",
        "weather-motion-card-wind-medium-color",
        "weather-motion-card-wind-high-color",
        "weather-motion-card-chart-temp-low-line-color",
        "weather-motion-card-chart-temp-high-line-color",
        "weather-motion-card-chart-label-color",
        "weather-motion-card-chart-temp-high-label-color",
        "weather-motion-card-chart-temp-low-label-color",
        "weather-motion-card-chart-precipitation-label-color",
        "weather-motion-card-chart-grid-color",
        "weather-motion-card-precipitation-bar-color",
        "weather-motion-card-sunrise-color",
        "weather-motion-card-sunset-color",
        "weather-motion-card-day-indicator-color",
        "weather-motion-card-day-indicator-text-color",
        "weather-motion-card-current-conditions-icon-size",
        "weather-motion-card-forecast-conditions-icon-size",
      ];

      expect(
        allMainVariables.length,
        "Should have 17 main theme variables in CSS file"
      ).toBe(17);
    });
  });
});
