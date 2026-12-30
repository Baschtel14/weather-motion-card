# Weather Motion Card

[![Build](https://github.com/Baschtel14/weather-motion-card/actions/workflows/build.yml/badge.svg)](https://github.com/Baschtel14/weather-motion-card/actions/workflows/build.yml)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-blue.svg)](LICENSE)

Wetterkarte für Home Assistant mit scrollbarer Vorhersage, animiertem Himmel, Temperatur-Farbverlauf und animierten Wettersymbolen. Alle Optionen lassen sich im grafischen Editor einstellen (Deutsch und Englisch).

![Weather Motion Card in sechs Wetterlagen](docs/uebersicht.png)

Die Karte führt drei Projekte zusammen:

| Teil | Herkunft |
| --- | --- |
| Aufbau, Vorhersage, Diagramm, Aktionen | [Weather Forecast Card](https://github.com/troinine/ha-weather-forecast-card) |
| Himmel und Animationen | [Animated Weather Card](https://github.com/alexsto1an/ha-ani-weather-card) |
| Farbverlauf der Temperatur, animierte Symbole | [Clock Weather Card](https://github.com/pkissling/clock-weather-card) |

> [!NOTE]
> This project is mainly developed by AI.

## Installation

### HACS

HACS kann nur öffentliche Repositories laden.

1. In HACS das Menü oben rechts öffnen und **Benutzerdefinierte Repositories** wählen.
2. `https://github.com/Baschtel14/weather-motion-card` mit dem Typ **Dashboard** hinzufügen.
3. Die Karte herunterladen und den Browser neu laden.

### Von Hand

1. `weather-motion-card.js` aus dem [neuesten Release](https://github.com/Baschtel14/weather-motion-card/releases/latest) nach `config/www/` kopieren.
2. Unter **Einstellungen > Dashboards > Ressourcen** `/local/weather-motion-card.js?v=1.1.0` als JavaScript-Modul eintragen. Bei einem Update die Zahl hinter `v=` ändern, damit der Browser die neue Datei lädt.

## Schnellstart

```yaml
type: custom:weather-motion-card
entity: weather.home
forecast:
  mode: chart
```

## Umstieg von der Weather Forecast Card

Es reicht, den Typ auf `custom:weather-motion-card` zu ändern. Beide Karten können nebeneinander installiert sein. Diese alten Optionen werden übernommen:

| Alt | Neu |
| --- | --- |
| `icons_path` | `icons.source: custom` und `icons.path` |
| `temperature_entity` | `current.temperature_entity` |
| `show_condition_effects` | `animations.effects`; `false` schaltet Animationen und Himmel ab |
| `forecast.use_color_thresholds` | `forecast.temperature_colors` |
| `show_moon_phase` | entfällt, der Mond gehört zum Effekt `stars` |

CSS-Klassen und Variablen beginnen mit `wmc-` statt `wfc-`. Eigene card-mod-Regeln müssen entsprechend angepasst werden.

## Optionen

![Grafischer Editor mit Kacheln, Schaltern und Reglern](docs/editor.png)

### Allgemein

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `entity` | Pflicht | Wetter-Entität |
| `name` | Name der Entität | Eigener Name |
| `show_current` | `true` | Aktuelles Wetter anzeigen |
| `show_forecast` | `true` | Vorhersage anzeigen |
| `forecast_types` | `both` | Geladene Vorhersagen: `both`, `daily`, `hourly` |
| `default_forecast` | `daily` | Ansicht beim Öffnen: `daily`, `hourly` |

### Aktuelles Wetter (`current`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `show_icon` | `true` | Wettersymbol anzeigen; ohne Symbol steht der Text ganz links |
| `row_spacing` | `10` | Zusätzlicher Abstand über und unter der ersten Zeile in Pixeln |
| `temperature_entity` | | Sensor statt der Temperatur des Wetterdienstes |
| `temperature_precision` | | Nachkommastellen |
| `show_attributes` | | `true` für alle Werte oder eine Liste, siehe Beispiel |
| `secondary_info_attribute` | Höchst-/Tiefstwert | Zeile unter der Temperatur: Attribut, `none` oder eigene Entität |

```yaml
current:
  show_attributes:
    - humidity
    - name: wind_speed
      entity: sensor.wind_garten
    - entity: sensor.pv_leistung
      label: PV
      icon: mdi:solar-power
```

### Vorhersage (`forecast`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `mode` | `simple` | `simple` (Spalten) oder `chart` (Diagramm) |
| `extra_attribute` | | `wind_bearing`, `wind_direction`, `precipitation_probability`, `uv_index` |
| `temperature_precision` | | Nachkommastellen |
| `temperature_colors` | `gradient` | Farbe der Linie: `gradient`, `thresholds`, `solid` |
| `default_chart_attribute` | `temperature_and_precipitation` | Auch `apparent_temperature`, `humidity`, `pressure`, `uv_index` |
| `show_attribute_selector` | `false` | Auswahl des Werts über dem Diagramm |
| `show_sun_times` | `true` | Sonnenauf- und -untergang in der Stundenansicht |
| `scroll_to_selected` | `true` | Beim Wechsel zum angetippten Tag springen |
| `hourly_group_size` | `1` | Stunden zusammenfassen |
| `hourly_slots`, `daily_slots` | alle | Anzahl der Einträge |

### Temperatur-Farbverlauf (`temperature_gradient`)

Liste aus Temperatur und Farbe. Die Werte sind immer in °C, auch wenn Home Assistant °F anzeigt. Zwischen den Punkten wird gemischt. Der Verlauf gilt für das Diagramm mit `temperature_colors: gradient`.

```yaml
temperature_gradient:
  - { value: -10, color: "#78A2CC" }
  - { value: 0, color: "#A4C3D2" }
  - { value: 10, color: "#79D2B3" }
  - { value: 20, color: "#FCF570" }
  - { value: 30, color: "#FF964F" }
  - { value: 40, color: "#FFC09F" }
```

### Wettersymbole (`icons`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `source` | `meteocons` | `meteocons`, `builtin` (einfache Symbole), `custom` (eigener Ordner) |
| `style` | `fill` | Nur Meteocons: `fill`, `line`, `flat`, `monochrome` |
| `animate_current` | `true` | Symbol beim aktuellen Wetter animieren |
| `animate_forecast` | `false` | Symbole der Vorhersage animieren |
| `current_size`, `forecast_size` | | Größe in Pixeln |
| `path` | | Ordner mit SVG-Dateien, zum Beispiel `/local/img/weather` |

### Hintergrund (`background`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `mode` | `sky` | `sky` (Himmel passend zum Wetter) oder `theme` (Farben des Themes) |
| `day_night` | `sun` | Tag und Nacht nach Sonnenstand (`sun`) oder Uhrzeit (`clock`) |
| `sunrise_hour`, `sunset_hour` | `6`, `20` | Nur bei `clock` |
| `sun_entity` | `sun.sun` | |
| `moon_entity` | | [Mond-Sensor](https://www.home-assistant.io/integrations/moon/); ohne ihn wird die Mondphase berechnet |
| `colors` | | `sunny`, `cloudy`, `rainy`, `stormy`, `snowy`, `windy`, `text`, `temperature`, `sun`, `rain`, `snow` |

### Animationen (`animations`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `enabled` | `true` | Animationen anzeigen |
| `effects` | alle | `sun`, `clouds`, `rain`, `snow`, `sleet`, `wind`, `lightning`, `fog`, `stars` |
| `amount` | `auto` | Stärke nach Wetterdaten (`auto`) oder nach `settings` (`manual`) |
| `rain_rate_entity`, `wind_speed_entity` | | Eigene Sensoren für die Stärke |
| `weather_clouds` | `true` | Wolken auch bei Regen, Schnee, Gewitter und bewölktem Wind |
| `cloud_shapes` | `varied` | `varied` oder `original` |
| `lightning_shake` | `false` | Karte bei Blitzen wackeln lassen |
| `spill_particles` | `false` | Regen und Schnee über den Kartenrand |
| `seasonal` | `off` | `off`, `auto`, `christmas`, `new_year`, `halloween`, `meteors`, `national_day`, `lanterns`, `fireflies` |
| `seasonal_lights`, `seasonal_flyovers`, `seasonal_sky`, `seasonal_snow` | `true` | Teile der Jahreszeiten-Effekte |
| `seasonal_lights_style` | `warm` | `warm` oder `multi` |
| `country` | | Land für den Nationalfeiertag, zum Beispiel `DE`; ohne Angabe gilt das Land aus Home Assistant |
| `aurora_entity` | | Sensor der [Aurora-Integration](https://www.home-assistant.io/integrations/aurora/) |
| `flights_entity` | | Sensor der [Flightradar24-Integration](https://github.com/AlexandrErohin/home-assistant-flightradar24) |
| `show_flight_labels` | `true` | Flüge beschriften |
| `flight_label` | `flight` | `flight`, `route`, `both` |
| `plane_speed` | `1` | Geschwindigkeit der Flugzeuge |
| `planes_on_load` | `false` | Flugzeuge auch beim Öffnen zeigen |

Werte unter `settings` bei `amount: manual`:

| Option | Standard | Bereich |
| --- | --- | --- |
| `wind_speed` | `2` | 0,1 bis 15 |
| `rain_count`, `snow_count`, `leaf_count` | `1` | 0,1 bis 10 |
| `cloud_count` | `3` | 1 bis 20 |
| `cloud_size` | `1` | 0,3 bis 2,5 |
| `splash_bounce` | `80` | 40 bis 120 |

### Leistung (`performance`)

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `quality` | `auto` | `auto`, `high`, `medium`, `low` |
| `max_fps` | nach Qualität | Höchste Bildrate |
| `pause_unfocused` | `false` | Pausieren, wenn das Fenster nicht aktiv ist |
| `webgl` | `false` | Regen und Schnee mit der Grafikkarte zeichnen |

| Qualität | Teilchen | Bilder pro Sekunde |
| --- | --- | --- |
| `high` | 100 % | 60 |
| `medium` | 65 % | 30 |
| `low` | 40 % | 24 |

- `auto` wählt die Stufe nach dem Gerät und schaltet einmal zurück, wenn es ruckelt.
- Außerhalb des sichtbaren Bereichs stehen die Animationen still.
- Die Systemeinstellung „Bewegung reduzieren“ wird beachtet.
- Bei schwachen Geräten helfen `quality: low` und `animate_forecast: false` am meisten.

### Interaktionen

`tap_action`, `hold_action` und `double_tap_action` gelten für die Karte. Unter `forecast_action` stehen dieselben drei für die Vorhersage. Dort gibt es zusätzlich:

- `toggle-forecast`: zwischen täglich und stündlich wechseln (Standard beim Tippen)
- `select-forecast-attribute`: nächsten Wert im Diagramm zeigen (Standard beim Halten)

## Entwicklung

Benötigt Node.js ab Version 20.

```powershell
npm install
npm run dev
npm run check
```

`npm run dev` öffnet die Karte ohne Home Assistant unter `http://localhost:8090/demo/`. `npm run check` prüft Typen, Stil und Tests und baut `dist/weather-motion-card.js`.

Für ein Release die Version in `package.json` und `CHANGELOG.md` erhöhen und einen passenden Tag pushen, zum Beispiel `v1.0.1`. Der Eintrag aus dem Changelog wird zum Release-Text.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Die Lizenzen der übernommenen Teile und Bibliotheken stehen in [NOTICE.md](NOTICE.md). GSAP hat eine eigene, kostenlose Lizenz.
