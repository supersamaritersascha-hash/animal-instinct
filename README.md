# Animal Instinct

Isometrisches Taktikspiel im Browser. Am Pier 09 treten vier Agenten gegen vier Wachen an. Im freien Training können alle Waffen ohne Rundenlimit getestet werden.

## Spielen und entwickeln

Mit Node.js 22 oder neuer im Projektordner `npm test` ausführen. Der Befehl erzeugt die eigenständige Offlineversion `dist/index.html` und prüft sie. Zum Spielen die Datei im Browser öffnen. Zum reinen Bauen genügt `npm run build`. Beide Befehle funktionieren ohne zusätzliche Pakete.

Agent mit 1–4 auswählen. Ein Klick auf ein Feld bewegt ihn sofort. Türkis kostet einen Aktionspunkt, Gold zwei. Ein Klick auf einen Gegner zeigt Trefferchancen, Schaden und Kosten. Ein zweiter Klick bestätigt, Esc bricht ab. Die Leertaste visiert automatisch ein erreichbares Ziel an oder bestätigt den gewählten Angriff.

- N lädt für einen AP nach. E beendet den Teamzug. G zeigt das Raster, C die Übersicht und R öffnet den Neustart.
- Im Training wechselt W die Waffe. Angriffe erfolgen direkt.
- Das Protokoll oben rechts listet die Angriffe und den tatsächlich verursachten Schaden auf.

## Orientierung

- `src/main.js` lädt die Grafiken und startet das Spiel. Die Dateien in `src/render` zeichnen Pier, Figuren und Effekte.
- `src/combat` enthält Wegsuche und Aktionen. Derzeit teilen sich die meisten Skripte einen Zustand in `src/state.js`. Die Ladereihenfolge steht in `build.js`.
- `maps/pier09.json` enthält Startfelder, Hindernisse und Lampen. In `data/catalog.json` stehen die Namen und Waffentexte. Die Reihenfolge entspricht den IDs in der Spiellogik.
- `assets` enthält die Hafenansicht, zwei Figurenbögen, neun geschnittene WAV-Effekte und die Schriften Barlow Condensed mit OFL-Lizenz.
- [Spielkonzept und nächste Schritte](docs/Design.md)

Der optionale Browsertest läuft nach dem Build mit Python, Playwright und Chromium über `python tests/browser.py`. Die Umgebungsvariable CHROMIUM kann auf einen vorhandenen Browser zeigen.

## Versionen

- v0.2.1 ergänzt Rückenansichten beim Schießen, kompaktere Armhaltungen, vier Stiefelgeräusche und animierte Deckung mit Schilden.
- v0.2.0 ergänzt das erste Rundengefecht, vier Gegnerprofile, neue Oberkörper und Waffengeräusche.

- v0.1.0 enthält den ursprünglichen HTML-Prototyp.
- v0.1.1 trennt Quellcode und Ressourcen und ergänzt Tests und Build. Die Spielregeln bleiben gleich.

Neue Funktionen auf separaten Branches entwickeln und nach erfolgreichem Test in main integrieren. Bei einem Meilenstein die Paketversion ändern und einen Git-Tag setzen. Der vorbereitete GitHub-Workflow prüft Änderungen und stellt die HTML-Datei als Artefakt bereit. Für eine spätere statische Bereitstellung ist der Ausgabeordner dist vorgesehen. Es erfolgt keine automatische Veröffentlichung.
