/* eslint-disable @typescript-eslint/no-explicit-any */
import { isEqual } from "lodash-es";
import { DEFAULT_CONFIG, migrateConfig } from "../config";
import {
  CURRENT_WEATHER_ATTRIBUTES,
  CurrentWeatherAttributeConfig,
  CurrentWeatherAttributes,
  WeatherMotionCardConfig,
} from "../types";

const isRecord = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export const isKnownAttribute = (
  name: unknown
): name is CurrentWeatherAttributes =>
  typeof name === "string" &&
  (CURRENT_WEATHER_ATTRIBUTES as ReadonlyArray<string>).includes(name);

export const extractCustomAttributes = (
  showAttributes: unknown
): CurrentWeatherAttributeConfig[] => {
  // A single object is shorthand for a list with one item
  const items = isRecord(showAttributes) ? [showAttributes] : showAttributes;
  if (!Array.isArray(items)) {
    return [];
  }

  const result: CurrentWeatherAttributeConfig[] = [];

  for (const item of items) {
    if (item == null) continue;

    if (typeof item === "string") {
      if (!isKnownAttribute(item)) {
        result.push({ name: item });
      }
    } else if (typeof item === "object") {
      const cfg = item as CurrentWeatherAttributeConfig;
      // Custom = no name OR name is not a known attribute
      if (!isKnownAttribute(cfg.name)) {
        result.push(cfg);
      }
    }
  }

  return result;
};

export const buildShowAttributes = (
  selectedKnownNames: string[],
  overrides: {
    entity: Record<string, string>;
    label: Record<string, string>;
    icon: Record<string, string>;
  },
  customItems: CurrentWeatherAttributeConfig[]
): true | (CurrentWeatherAttributes | CurrentWeatherAttributeConfig)[] => {
  const allKnownSelected = CURRENT_WEATHER_ATTRIBUTES.every((attr) =>
    selectedKnownNames.includes(attr)
  );
  const hasOverrides =
    Object.keys(overrides.entity).length > 0 ||
    Object.keys(overrides.label).length > 0 ||
    Object.keys(overrides.icon).length > 0;

  if (customItems.length === 0 && !hasOverrides && allKnownSelected) {
    return true;
  }

  const known: (CurrentWeatherAttributes | CurrentWeatherAttributeConfig)[] =
    selectedKnownNames.map((name) => {
      const e = overrides.entity[name];
      const l = overrides.label[name];
      const i = overrides.icon[name];
      if (e || l || i) {
        return {
          name: name as CurrentWeatherAttributes,
          ...(e ? { entity: e } : {}),
          ...(l ? { label: l } : {}),
          ...(i ? { icon: i } : {}),
        };
      }
      return name as CurrentWeatherAttributes;
    });

  return [...known, ...customItems];
};

// Returns the KNOWN items (verbatim) from a show_attributes config value.
// Complements extractCustomAttributes so the two together reconstruct the list.
export const extractKnownItems = (
  showAttributes: unknown
): (CurrentWeatherAttributes | CurrentWeatherAttributeConfig)[] => {
  if (showAttributes === true) {
    return [...CURRENT_WEATHER_ATTRIBUTES];
  }
  if (typeof showAttributes === "string") {
    return isKnownAttribute(showAttributes) ? [showAttributes] : [];
  }
  const items = isRecord(showAttributes) ? [showAttributes] : showAttributes;
  if (!Array.isArray(items)) {
    return [];
  }

  const result: (CurrentWeatherAttributes | CurrentWeatherAttributeConfig)[] =
    [];

  for (const item of items) {
    if (item == null) continue;

    if (typeof item === "string") {
      if (isKnownAttribute(item)) {
        result.push(item);
      }
    } else if (typeof item === "object") {
      const cfg = item as CurrentWeatherAttributeConfig;
      if (isKnownAttribute(cfg.name)) {
        result.push(cfg);
      }
    }
  }

  return result;
};

// Rebuilds show_attributes from the existing known items plus an edited set of
// custom items. Routes through buildShowAttributes so canonicalization (e.g.
// collapsing back to `true` when all known attributes remain with no overrides
// or custom items) stays consistent with the main form's update path.
export const rebuildShowAttributesWithCustom = (
  previousShowAttributes: unknown,
  custom: CurrentWeatherAttributeConfig[]
): true | (CurrentWeatherAttributes | CurrentWeatherAttributeConfig)[] => {
  const known = extractKnownItems(previousShowAttributes);
  const selectedKnownNames: string[] = [];
  const overrides = {
    entity: {} as Record<string, string>,
    label: {} as Record<string, string>,
    icon: {} as Record<string, string>,
  };

  for (const item of known) {
    if (typeof item === "string") {
      selectedKnownNames.push(item);
    } else if (item.name) {
      selectedKnownNames.push(item.name);
      if (item.entity) overrides.entity[item.name] = item.entity;
      if (item.label) overrides.label[item.name] = item.label;
      if (item.icon) overrides.icon[item.name] = item.icon;
    }
  }

  return buildShowAttributes(selectedKnownNames, overrides, custom);
};

/**
 * Groups the form shows as dotted keys (`forecast.mode`). Everything else that is an object, such
 * as an action, stays whole.
 */
const GROUPS = new Set([
  "current",
  "forecast",
  "forecast_action",
  "icons",
  "background",
  "background.colors",
  "animations",
  "animations.settings",
  "performance",
]);

const flatten = (
  obj: Record<string, any>,
  prefix = "",
  result: Record<string, any> = {}
): Record<string, any> => {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix + key;
    if (GROUPS.has(path)) {
      if (isRecord(value)) flatten(value, `${path}.`, result);
    } else {
      result[path] = value;
    }
  }
  return result;
};

const nest = (flat: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {};
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.split(".");
    const last = parts.pop()!;
    let target = result;
    for (const part of parts) target = target[part] ??= {};
    target[last] = value;
  }
  return result;
};

const DEFAULTS: Record<string, any> = flatten(DEFAULT_CONFIG);

/** Form data for a card config: legacy options moved, defaults filled in, nested keys dotted. */
export const denormalizeConfig = (
  config: Record<string, any>
): Record<string, any> => {
  const result = {
    ...DEFAULTS,
    ...flatten(migrateConfig(config as WeatherMotionCardConfig)),
  };

  const current = result.show_current !== false;
  const forecast = result.show_forecast !== false;
  result.forecast_mode =
    current && forecast
      ? "show_both"
      : current
        ? "show_current"
        : "show_forecast";

  // Known attributes fill the multiselect and the override fields. Custom items have their own
  // rows and are taken from the config itself when the form changes.
  const attributes = result["current.show_attributes"];
  if (attributes !== undefined) {
    result["current.show_attributes"] = extractKnownItems(attributes).map(
      (item) => {
        if (typeof item === "string") return item;
        for (const field of ["entity", "label", "icon"] as const) {
          if (item[field]) {
            result[`current.attribute_${field}_${item.name}`] = item[field];
          }
        }
        return item.name;
      }
    );
  }

  const secondary = result["current.secondary_info_attribute"];
  if (isRecord(secondary)) {
    result["current.secondary_info_attribute"] = secondary.name ?? "custom";
    for (const field of ["entity", "label", "icon"]) {
      if (secondary[field]) {
        result[`current.secondary_${field}`] = secondary[field];
      }
    }
  } else if (!secondary) {
    result["current.secondary_info_attribute"] = "auto";
  }
  result["forecast.extra_attribute"] ||= "none";

  return result;
};

/**
 * The card config for changed form data. Values equal to the default are left out unless the config
 * already spelled them out, so the YAML only holds what was really chosen.
 */
export const normalizeConfig = (
  data: Record<string, any>,
  previous: Record<string, any>
): WeatherMotionCardConfig => {
  const flat = { ...data };
  const before = flatten(migrateConfig(previous as WeatherMotionCardConfig));

  flat.show_current = flat.forecast_mode !== "show_forecast";
  flat.show_forecast = flat.forecast_mode !== "show_current";
  delete flat.forecast_mode;

  const overrides = {
    entity: {} as Record<string, string>,
    label: {} as Record<string, string>,
    icon: {} as Record<string, string>,
  };
  const secondary: Record<string, string> = {};
  for (const key of Object.keys(flat)) {
    const attribute = /^current\.attribute_(entity|label|icon)_(.+)$/.exec(key);
    const second = /^current\.secondary_(entity|label|icon)$/.exec(key);
    if (attribute) {
      const [, field, name] = attribute;
      if (flat[key])
        overrides[field as keyof typeof overrides][name] = flat[key];
      delete flat[key];
    } else if (second) {
      if (flat[key]) secondary[second[1]] = flat[key];
      delete flat[key];
    }
  }

  const selected = flat["current.show_attributes"];
  if (Array.isArray(selected)) {
    // An override of an attribute that is no longer selected must not come back later
    for (const values of Object.values(overrides)) {
      for (const name of Object.keys(values)) {
        if (!selected.includes(name)) delete values[name];
      }
    }
    const custom = extractCustomAttributes(
      flatten(previous)["current.show_attributes"]
    );
    const attributes = buildShowAttributes(selected, overrides, custom);
    flat["current.show_attributes"] =
      Array.isArray(attributes) && attributes.length === 0
        ? undefined
        : attributes;
  }

  const name = flat["current.secondary_info_attribute"];
  if (name === "auto") {
    delete flat["current.secondary_info_attribute"];
  } else if (name === "custom") {
    flat["current.secondary_info_attribute"] = { ...secondary };
  } else if (
    name !== "none" &&
    Object.keys(secondary).length > 0 &&
    // Overrides belong to the attribute they were made for
    name === denormalizeConfig(previous)["current.secondary_info_attribute"]
  ) {
    flat["current.secondary_info_attribute"] = { name, ...secondary };
  }
  if (flat["forecast.extra_attribute"] === "none") {
    delete flat["forecast.extra_attribute"];
  }

  for (const [key, value] of Object.entries(flat)) {
    const empty = value === undefined || value === null || value === "";
    const implied =
      key !== "type" && isEqual(value, DEFAULTS[key]) && !(key in before);
    if (empty || implied) delete flat[key];
  }
  return nest(flat) as WeatherMotionCardConfig;
};
