# Animal Instinct

Isometrisches Taktikspiel im Browser. Wähle zwischen dem Terminal Ost mit sechs Wachen und dem klassischen Pier 09 mit vier Wachen. Im freien Training können alle Waffen ohne Rundenlimit getestet werden.

## Phase 4.2 · Terminal Ost

Fixiere im Rekrutierungsbildschirm einzelne Agenten und würfle den Rest neu. „Einsatz starten“ führt auf das 20 × 20 Felder große Terminal. W zeigt die Klasse und den Instinkt jedes Agenten. C zeigt die Gesamtkartenansicht. Mit 1–4 springt die Kamera zum jeweiligen Agenten. R erlaubt einen neuen Versuch mit demselben Team oder eine neue Rekrutierung.

Die erste Patrouille ist sofort aktiv. R 3 und R 5 markieren die beiden Reserven. Sie greifen in der jeweiligen Gegnerphase ein. Die Reserven patrouillieren vor ihrem Einsatz. Nach einer Aktion lösen Nähe (höchstens sechs Felder), Beschuss oder Drohnenmarkierung früher Alarm aus. Ein Doppelton, rote Ausrufezeichen und das Protokoll zeigen die Alarmierung. Die Wachen suchen in einem Bewegungsradius Deckung und meiden Feuer. Eine Deckungsbewegung in der eigenen Phase kostet einen AP, im Spielerzug ist sie eine einmalige freie Reaktion.

„Pier 09“ und „Training“ behalten das alte Spielfeld und die freie Waffenkammer. Für die neuen Spielabläufe gibt es zusätzlich den Browsertest `python tests/terminal.py`.

## Spielen und entwickeln

Mit Node.js 22 oder neuer im Projektordner `npm test` ausführen. Der Befehl erzeugt die eigenständige Offlineversion `dist/index.html` und prüft sie. Zum Spielen die Datei im Browser öffnen. Zum reinen Bauen genügt `npm run build`. Beide Befehle funktionieren ohne zusätzliche Pakete.

Agent mit 1–4 auswählen. Ein Klick auf ein Feld bewegt ihn sofort. Türkis kostet einen Aktionspunkt, Gold zwei. Ein Klick auf einen Gegner zeigt Trefferchancen, Schaden und Kosten. Ein zweiter Klick bestätigt, Esc bricht ab. Die Leertaste visiert automatisch ein erreichbares Ziel an oder bestätigt den gewählten Angriff.

- Bei Fernkampfwaffen zeigt der Nachladeknopf den Magazinstand. N lädt für einen AP nach, auch bei halbvollem Magazin. Ein Schuss beendet den Agentenzug außer bei der Maschinenpistole. E beendet den Teamzug. G zeigt das Raster, C die Übersicht und R öffnet den Neustart.
- O aktiviert Feuerüberwachung und beendet den Agentenzug. Ein Auge markiert die Wache. Der erste laufende Gegner in Sicht und Reichweite löst einen Schuss aus.
- F wählt die Splittergranate und S die Rauchgranate. Je eine pro Team und Gefecht. Ziel anklicken und Wurf bestätigen. Die Vorschau warnt auch vor eigenen Treffern.
- Dächer mit gelben Leitern sind begehbar. Klicke das Dach an. H blendet die Dächer aus, damit du Felder dahinter auswählen kannst.
- Kisten und rote Fässer sind direkt angreifbar. Fässer explodieren und hinterlassen Feuer.
- Im Training wechselt W die Waffe. Angriffe erfolgen direkt mit unbegrenzter Munition. Granaten, Feuerüberwachung und Nachladen gibt es nur im Gefecht.
- Das Protokoll oben rechts listet die Angriffe und den tatsächlich verursachten Schaden auf.

Die instrumentale Synthwave-Musik „Nachtschicht“ startet nach der ersten Eingabe. M oder das Notensymbol schaltet die Musik unabhängig von den Effekten ein und aus. Die Lautstärke lässt sich in der Hilfe (?) einstellen.

## Orientierung

- `src/main.js` lädt die Grafiken und startet das Spiel. Die Dateien in `src/render` zeichnen Pier, Figuren und Effekte.
- `src/combat` enthält Wegsuche und Aktionen. Derzeit teilen sich die meisten Skripte einen Zustand in `src/state.js`. Die Ladereihenfolge steht in `build.js`.
- `maps/pier09.json` enthält Startfelder, Hindernisse und Lampen. In `data/catalog.json` stehen die Namen und Waffentexte. Die Reihenfolge entspricht den IDs in der Spiellogik.
- `assets` enthält die Hafenansicht, zwei Figurenbögen, 18 WAV-Effekte, einen 80 Sekunden langen Synthwave-Loop und die Schriften Barlow Condensed mit OFL-Lizenz.
- [Spielkonzept und nächste Schritte](docs/Design.md)

Der optionale Browsertest läuft nach dem Build mit Python, Playwright und Chromium über `python tests/browser.py`. Die Umgebungsvariable CHROMIUM kann auf einen vorhandenen Browser zeigen.

## Waffenkammer

Auf dem kleinen Pier öffnet W die Auswahl für alle vier Agenten. Im Training kannst du jederzeit wechseln. Im Gefecht beginnt nach der ersten Aktion beim Übernehmen ein neuer Kampf. Die Auswahl bleibt bei einem Neustart innerhalb der Sitzung erhalten. Q aktiviert das Zusatzgerät für 1 AP. Ziel anklicken und bestätigen. Der Schild wählt den Träger automatisch. Die Teamgranaten bleiben separat verfügbar.

Zum Testen mit Rocco das Wiesel per Enterhaken heranziehen und danach mit dem Schläger zurückstoßen. Weitere Browsertests für alle 18 Animationen laufen mit `python tests/gear.py`.

## Versionen

- v0.4.4 bringt Patrouillen, Alarm und die Deckungsreaktion. Die Spielfläche berücksichtigt die Pixeldichte des Displays, die Figuren werden in dreifacher Auflösung gezeichnet. C zeigt die Übersicht, 1–4 fokussiert wieder einen Agenten.

- v0.4.3 ergänzt die Rekrutierung, acht spielbare Spezies mit Instinkten und das Terminal Ost mit drei Wachgruppen.

- v0.4.2 überarbeitet die Pistolenhaltung und den Rückstoß. Die Drohne fliegt langsamer und markiert erst im Schwebeflug. Die Musik ist direkt in die Offline-Datei eingebettet.

- v0.4.1 ergänzt die Waffenkammer, sechs neue Primärwaffen, acht Sekundärausrüstungen und sieben neue Sounds.

- v0.3.0 bringt vier begehbare Containerdächer, Leitern, Reaktionsfeuer, zerstörbare Deckung, Kettenreaktionen, Feuer, Splitter und Rauch. Die Aktionsleiste zeigt die Nachladekosten. Die Figuren haben kürzere Oberarme und sichtbare Schulterpolster.
- v0.2.1 ergänzt Rückenansichten beim Schießen, kompaktere Armhaltungen, vier Stiefelgeräusche und animierte Deckung mit Schilden.
- v0.2.0 ergänzt das erste Rundengefecht, vier Gegnerprofile, neue Oberkörper und Waffengeräusche.

- v0.1.0 enthält den ursprünglichen HTML-Prototyp.
- v0.1.1 trennt Quellcode und Ressourcen und ergänzt Tests und Build. Die Spielregeln bleiben gleich.

Neue Funktionen auf separaten Branches entwickeln und nach erfolgreichem Test in main integrieren. Bei einem Meilenstein die Paketversion ändern und einen Git-Tag setzen. Der vorbereitete GitHub-Workflow prüft Änderungen und stellt die HTML-Datei als Artefakt bereit. Für eine spätere statische Bereitstellung ist der Ausgabeordner dist vorgesehen. Es erfolgt keine automatische Veröffentlichung.
