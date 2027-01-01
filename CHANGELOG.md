# Changelog

## 1.3.0

### Changed

- New Year's fireworks last longer with `seasonal: auto`: single rockets from 6 p.m., the big show from midnight to 1 a.m., then single rockets until 2 a.m.

## 1.2.0

### Added

- Cloud cover sensor (`animations.cloud_coverage_entity`), otherwise the value from the weather service is used
- When it is windy, clouds and the sun or moon are shown to match the cloud cover

## 1.1.1

### Changed

- The moon and a few stars now also appear on partly cloudy nights, in the place where the sun is during the day

### Fixed

- The moon is also visible when the system is set to reduce motion

## 1.1.0

### Added

- Clouds also drift by with rain, snow, thunderstorms and cloudy wind, can be turned off with `animations.weather_clouds`
- The current weather icon can be hidden, the text then starts at the left edge (`current.show_icon`)
- Adjustable space above and below the first row (`current.row_spacing`)
- Visual editor with picture tiles, icons, sliders and switches right on the sections

### Changed

- The first row has 10 pixels more space above and below, which makes the card slightly taller

## 1.0.0

First version, based on Weather Forecast Card 1.1.0.

### Added

- Animated sky and weather animations from Animated Weather Card 1.7.0
- Temperature gradient in the chart with freely selectable color stops
- Animated weather icons (Meteocons) in four styles
- Quality levels that adapt to the device automatically
- Reorganized editor in German and English that only shows relevant options
- Old Weather Forecast Card options are carried over

### Fixed

- The space to the card edge is the same at the top and bottom, regardless of the content shown
- If a fixed height is too small, the content can be scrolled and is not cut off
- The editor correctly recognizes unset display options and all notations of the weather values
- The editor offers "Automatic" and "Nothing" for the line below the temperature
- The chart applies changed settings and theme colors immediately
- The default chart value also takes effect after a change
- High and low temperatures also appear when the forecast is hidden
- The initial view always matches the loaded forecasts
- Night icons no longer depend on the option for sun times
- Temperatures just below zero no longer appear as "-0"
