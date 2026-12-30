# Changelog

## 1.1.0

### Neu

- Wolken ziehen auch bei Regen, Schnee, Gewitter und bewölktem Wind, abschaltbar mit `animations.weather_clouds`
- Das aktuelle Wettersymbol lässt sich ausblenden, der Text steht dann ganz links (`current.show_icon`)
- Abstand über und unter der ersten Zeile einstellbar (`current.row_spacing`)
- Grafischer Editor mit Bildkacheln, Symbolen, Reglern und Schaltern direkt an den Abschnitten

### Geändert

- Die erste Zeile hat oben und unten 10 Pixel mehr Platz, die Karte wird dadurch etwas höher

## 1.0.0

Erste Version auf Basis der Weather Forecast Card 1.1.0.

### Neu

- Animierter Himmel und Wetteranimationen aus der Animated Weather Card 1.7.0
- Temperatur-Farbverlauf im Diagramm mit frei wählbaren Farbpunkten
- Animierte Wettersymbole (Meteocons) in vier Stilen
- Qualitätsstufen mit automatischer Anpassung an das Gerät
- Neu gegliederter Editor auf Deutsch und Englisch, der nur passende Optionen zeigt
- Alte Optionen der Weather Forecast Card werden übernommen

### Behoben

- Der Abstand zum Kartenrand ist oben und unten gleich, unabhängig vom angezeigten Inhalt
- Bei zu kleiner fester Höhe lässt sich der Inhalt scrollen und wird nicht abgeschnitten
- Der Editor erkennt nicht gesetzte Anzeige-Optionen und alle Schreibweisen der Wetterwerte richtig
- Der Editor bietet „Automatisch“ und „Nichts anzeigen“ für die Zeile unter der Temperatur
- Das Diagramm übernimmt geänderte Einstellungen und Theme-Farben sofort
- Der voreingestellte Diagrammwert wirkt auch nach einer Änderung
- Höchst- und Tiefstwert erscheinen auch bei ausgeblendeter Vorhersage
- Die Startansicht passt immer zu den geladenen Vorhersagen
- Nachtsymbole hängen nicht mehr von der Option für Sonnenzeiten ab
- Temperaturen knapp unter null erscheinen nicht mehr als „-0“
