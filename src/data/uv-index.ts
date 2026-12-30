/**
 * Custom property name for UV bar / text color (--...), matching the forecast chart scale.
 * The value is rounded before bucketing so the color always matches the displayed
 * (rounded) UV index, consistent with the chart bar height.
 * Use `var(${getUvIndexColor(...)})` in CSS, or `getComputedStyle(...).getPropertyValue(getUvIndexColor(...))` for canvas.
 */
export function getUvIndexColor(value: number | null): string {
  if (value === null) {
    return "--wmc-chart-uv-bar-color";
  }
  const index = Math.round(value);
  if (index >= 11) {
    return "--wmc-uv-extreme";
  }
  if (index >= 8) {
    return "--wmc-uv-very-high";
  }
  if (index >= 6) {
    return "--wmc-uv-high";
  }
  if (index >= 3) {
    return "--wmc-uv-moderate";
  }
  return "--wmc-uv-low";
}
