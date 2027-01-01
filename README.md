# Weather Motion Card

[![Build](https://github.com/Baschtel14/weather-motion-card/actions/workflows/build.yml/badge.svg)](https://github.com/Baschtel14/weather-motion-card/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Weather card for Home Assistant with a scrollable forecast, animated sky, temperature gradient and animated weather icons. All options can be set in the visual editor (German and English).

![Weather Motion Card in six weather conditions](docs/overview.png)

The card brings three projects together:

| Part | Origin |
| --- | --- |
| Layout, forecast, chart, actions | [Weather Forecast Card](https://github.com/troinine/ha-weather-forecast-card) |
| Sky and animations | [Animated Weather Card](https://github.com/alexsto1an/ha-ani-weather-card) |
| Temperature gradient, animated icons | [Clock Weather Card](https://github.com/pkissling/clock-weather-card) |

> [!NOTE]
> This project is mainly developed by AI.

## Installation

### Marketplace (Home Assistant 2026.11 or later)

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Baschtel14&repository=weather-motion-card&category=plugin)

1. Use the button, or open **Settings > Marketplace**, select **Add from link** and enter `https://github.com/Baschtel14/weather-motion-card` with the type **Dashboard**. The Marketplace has to be connected to GitHub for this.
2. Install the card and reload the browser.

### HACS (before Home Assistant 2026.11)

1. In HACS, open the menu in the top right corner and select **Custom repositories**.
2. Add `https://github.com/Baschtel14/weather-motion-card` with the type **Dashboard**.
3. Download the card and reload the browser.

### Manual

1. Copy `weather-motion-card.js` from the [latest release](https://github.com/Baschtel14/weather-motion-card/releases/latest) to `config/www/`.
2. Under **Settings > Dashboards > Resources**, add `/local/weather-motion-card.js?v=1.3.0` as a JavaScript module. When you update, change the number after `v=` so that the browser loads the new file.

## Quick start

```yaml
type: custom:weather-motion-card
entity: weather.home
forecast:
  mode: chart
```

## Switching from the Weather Forecast Card

Just change the type to `custom:weather-motion-card`. Both cards can be installed side by side. These old options are carried over:

| Old | New |
| --- | --- |
| `icons_path` | `icons.source: custom` and `icons.path` |
| `temperature_entity` | `current.temperature_entity` |
| `show_condition_effects` | `animations.effects`; `false` turns off the animations and the sky |
| `forecast.use_color_thresholds` | `forecast.temperature_colors` |
| `show_moon_phase` | removed, the moon is part of the `stars` effect |

CSS classes and variables start with `wmc-` instead of `wfc-`. Custom card-mod rules have to be adjusted accordingly.

## Options

![Visual editor with tiles, switches and sliders](docs/editor.png)

### General

| Option | Default | Description |
| --- | --- | --- |
| `entity` | required | Weather entity |
| `name` | entity name | Custom name |
| `show_current` | `true` | Show the current weather |
| `show_forecast` | `true` | Show the forecast |
| `forecast_types` | `both` | Forecasts to load: `both`, `daily`, `hourly` |
| `default_forecast` | `daily` | View when opened: `daily`, `hourly` |

### Current weather (`current`)

| Option | Default | Description |
| --- | --- | --- |
| `show_icon` | `true` | Show the weather icon; without it the text starts at the left edge |
| `row_spacing` | `10` | Extra space above and below the first row in pixels |
| `temperature_entity` | | Sensor to use instead of the weather service's temperature |
| `temperature_precision` | | Decimal places |
| `show_attributes` | | `true` for all values or a list, see the example |
| `secondary_info_attribute` | high/low | Line below the temperature: attribute, `none` or a custom entity |

```yaml
current:
  show_attributes:
    - humidity
    - name: wind_speed
      entity: sensor.garden_wind
    - entity: sensor.pv_power
      label: PV
      icon: mdi:solar-power
```

### Forecast (`forecast`)

| Option | Default | Description |
| --- | --- | --- |
| `mode` | `simple` | `simple` (columns) or `chart` |
| `extra_attribute` | | `wind_bearing`, `wind_direction`, `precipitation_probability`, `uv_index` |
| `temperature_precision` | | Decimal places |
| `temperature_colors` | `gradient` | Line color: `gradient`, `thresholds`, `solid` |
| `default_chart_attribute` | `temperature_and_precipitation` | Also `apparent_temperature`, `humidity`, `pressure`, `uv_index` |
| `show_attribute_selector` | `false` | Value selector above the chart |
| `show_sun_times` | `true` | Sunrise and sunset in the hourly view |
| `scroll_to_selected` | `true` | Jump to the tapped day when switching views |
| `hourly_group_size` | `1` | Group hours |
| `hourly_slots`, `daily_slots` | all | Number of entries |

### Temperature gradient (`temperature_gradient`)

A list of temperatures and colors. Values are always in °C, even if Home Assistant shows °F. Colors are blended between the stops. The gradient applies to the chart with `temperature_colors: gradient`.

```yaml
temperature_gradient:
  - { value: -10, color: "#78A2CC" }
  - { value: 0, color: "#A4C3D2" }
  - { value: 10, color: "#79D2B3" }
  - { value: 20, color: "#FCF570" }
  - { value: 30, color: "#FF964F" }
  - { value: 40, color: "#FFC09F" }
```

### Weather icons (`icons`)

| Option | Default | Description |
| --- | --- | --- |
| `source` | `meteocons` | `meteocons`, `builtin` (simple icons), `custom` (your own folder) |
| `style` | `fill` | Meteocons only: `fill`, `line`, `flat`, `monochrome` |
| `animate_current` | `true` | Animate the current weather icon |
| `animate_forecast` | `false` | Animate the forecast icons |
| `current_size`, `forecast_size` | | Size in pixels |
| `path` | | Folder with SVG files, for example `/local/img/weather` |

### Background (`background`)

| Option | Default | Description |
| --- | --- | --- |
| `mode` | `sky` | `sky` (sky matching the weather) or `theme` (theme colors) |
| `day_night` | `sun` | Day and night by the position of the sun (`sun`) or by time (`clock`) |
| `sunrise_hour`, `sunset_hour` | `6`, `20` | Only with `clock` |
| `sun_entity` | `sun.sun` | |
| `moon_entity` | | [Moon sensor](https://www.home-assistant.io/integrations/moon/); without it the moon phase is calculated |
| `colors` | | `sunny`, `cloudy`, `rainy`, `stormy`, `snowy`, `windy`, `text`, `temperature`, `sun`, `rain`, `snow` |

### Animations (`animations`)

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Show animations |
| `effects` | all | `sun`, `clouds`, `rain`, `snow`, `sleet`, `wind`, `lightning`, `fog`, `stars` |
| `amount` | `auto` | Intensity from weather data (`auto`) or from `settings` (`manual`) |
| `rain_rate_entity`, `wind_speed_entity` | | Your own sensors for the intensity |
| `cloud_coverage_entity` | | Cloud cover sensor in percent; without it the value from the weather service is used, if available |
| `weather_clouds` | `true` | Clouds also with rain, snow, thunderstorms and wind |
| `cloud_shapes` | `varied` | `varied` or `original` |
| `lightning_shake` | `false` | Shake the card when lightning strikes |
| `spill_particles` | `false` | Let rain and snow fall past the edge of the card |
| `seasonal` | `off` | `off`, `auto`, `christmas`, `new_year`, `halloween`, `meteors`, `national_day`, `lanterns`, `fireflies` |
| `seasonal_lights`, `seasonal_flyovers`, `seasonal_sky`, `seasonal_snow` | `true` | Parts of the seasonal effects |
| `seasonal_lights_style` | `warm` | `warm` or `multi` |
| `country` | | Country for the national day, for example `DE`; if not set, the country from Home Assistant is used |
| `aurora_entity` | | Sensor of the [Aurora integration](https://www.home-assistant.io/integrations/aurora/) |
| `flights_entity` | | Sensor of the [Flightradar24 integration](https://github.com/AlexandrErohin/home-assistant-flightradar24) |
| `show_flight_labels` | `true` | Label flights |
| `flight_label` | `flight` | `flight`, `route`, `both` |
| `plane_speed` | `1` | Speed of the planes |
| `planes_on_load` | `false` | Also show planes when the card opens |

With `seasonal: auto`, New Year's fireworks follow the clock. They need a night sky without fog, steady rain or thunderstorms:

| Time | Fireworks |
| --- | --- |
| December 31, from 6 p.m. | single rockets every few minutes, several volleys on the hour |
| January 1, midnight to 1 a.m. | continuous show |
| January 1, 1 to 2 a.m. | single rockets every few minutes |

When it is windy, the cloud cover decides what else is visible:

| Cloud cover | Sky |
| --- | --- |
| below 20% | sun or moon |
| 20 to 75% | sun or moon and clouds |
| above 75% | clouds only |
| unknown | wind only |

Values under `settings` with `amount: manual`:

| Option | Default | Range |
| --- | --- | --- |
| `wind_speed` | `2` | 0.1 to 15 |
| `rain_count`, `snow_count`, `leaf_count` | `1` | 0.1 to 10 |
| `cloud_count` | `3` | 1 to 20 |
| `cloud_size` | `1` | 0.3 to 2.5 |
| `splash_bounce` | `80` | 40 to 120 |

### Performance (`performance`)

| Option | Default | Description |
| --- | --- | --- |
| `quality` | `auto` | `auto`, `high`, `medium`, `low` |
| `max_fps` | by quality | Maximum frame rate |
| `pause_unfocused` | `false` | Pause when the window is not active |
| `webgl` | `false` | Draw rain and snow with the graphics card |

| Quality | Particles | Frames per second |
| --- | --- | --- |
| `high` | 100% | 60 |
| `medium` | 65% | 30 |
| `low` | 40% | 24 |

- `auto` picks the level for the device and steps down once if the animation stutters.
- Animations stop while the card is outside the visible area.
- The system setting for reduced motion is respected.
- On slow devices, `quality: low` and `animate_forecast: false` help the most.

### Interactions

`tap_action`, `hold_action` and `double_tap_action` apply to the card. The same three are available for the forecast under `forecast_action`, which also supports:

- `toggle-forecast`: switch between daily and hourly (default on tap)
- `select-forecast-attribute`: show the next value in the chart (default on hold)

## Development

Requires Node.js 20 or later.

```powershell
npm install
npm run dev
npm run check
```

`npm run dev` serves the card without Home Assistant at `http://localhost:8090/demo/`. `npm run check` checks types, code style and tests, and builds `dist/weather-motion-card.js`.

For a release, increase the version in `package.json` and `CHANGELOG.md` and push a matching tag, for example `v1.0.1`. The changelog entry becomes the release text.

## License

MIT, see [LICENSE](LICENSE). The licenses of the included parts and libraries are listed in [NOTICE.md](NOTICE.md). GSAP has its own free license.
