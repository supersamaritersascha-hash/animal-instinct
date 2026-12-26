# Animal Instinct

Isometrisches Taktikspiel im Browser. Der aktuelle Stand ist ein freies Training am Pier 09.

## Spielen und entwickeln

Mit Node.js 22 oder neuer im Projektordner `npm test` ausführen. Der Befehl erzeugt die eigenständige Offlineversion `dist/index.html` und prüft sie. Zum Spielen die Datei im Browser öffnen. Zum reinen Bauen genügt `npm run build`. Beide Befehle funktionieren ohne zusätzliche Pakete.

Agent mit 1–4 auswählen, auf Boden oder Gegner klicken. W wechselt die Waffe, die Leertaste greift das nächste Ziel an. G zeigt das Raster, R setzt das Training zurück.

## Orientierung

- `src/main.js` lädt die Grafiken und startet das Spiel. Die Dateien in `src/render` zeichnen Pier, Figuren und Effekte.
- `src/combat` enthält Wegsuche und Aktionen. Derzeit teilen sich die meisten Skripte einen Zustand in `src/state.js`. Die Ladereihenfolge steht in `build.js`.
- `maps/pier09.json` enthält Startfelder, Hindernisse und Lampen. In `data/catalog.json` stehen die Namen und Waffentexte. Die Reihenfolge entspricht den IDs in der Spiellogik.
- `assets` enthält die beiden Pixelgrafiken und die Schriften Barlow Condensed mit OFL-Lizenz.
- [Spielkonzept und nächste Schritte](docs/Design.md)

Der optionale Browsertest läuft nach dem Build mit Python, Playwright und Chromium über `python tests/browser.py`. Die Umgebungsvariable CHROMIUM kann auf einen vorhandenen Browser zeigen.

## Versionen

- v0.1.0 enthält den ursprünglichen HTML-Prototyp.
- v0.1.1 trennt Quellcode und Ressourcen und ergänzt Tests und Build. Die Spielregeln bleiben gleich.

Neue Funktionen auf separaten Branches entwickeln und nach erfolgreichem Test in main integrieren. Bei einem Meilenstein die Paketversion ändern und einen Git-Tag setzen. Der vorbereitete GitHub-Workflow prüft Änderungen und stellt die HTML-Datei als Artefakt bereit. Für eine spätere statische Bereitstellung ist der Ausgabeordner dist vorgesehen. Es erfolgt keine automatische Veröffentlichung.
