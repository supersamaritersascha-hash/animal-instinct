# Animal Instinct

Isometrisches Taktikspiel im Browser. „Kampagne starten“ beginnt Operation Green Venom. Das Terminal Ost und der klassische Pier bleiben einzeln spielbar. Im freien Training können alle Waffen ohne Rundenlimit getestet werden.

## Version 0.7.4 · Phase 7.1 · Kriegsnebel und Aufklärung

Alle drei Missionen verwenden Dots’ Insekten, Käfer und Mantis aus Version 0.7.3. In der Kampagne teilen die Agenten ihr Sichtfeld. Dunkelblaue Gebiete sind unerforscht. Bereits erkundete Bereiche bleiben gedimmt sichtbar. Missionsziele bleiben zur Orientierung markiert. Im Testmodus lässt sich der Nebel abschalten.

- **V oder Auge** zeigt das Sichtfeld des gewählten Agenten mit Punkten. Türkise Linien bedeuten freie Sicht, gelbe eine freie Ecke und rote ein Hindernis. Waffenreichweiten und AP werden beim Zielen separat geprüft. **H** wechselt zwischen Dach und Innenraum.
- Die Sicht reicht 8 Felder, mit Scharfschützengewehr 11. Eine erhöhte Position bringt 2 zusätzliche Felder. Rauch schirmt die Sicht ab. Direkt benachbarte Gegner auf derselben Ebene bleiben bei offenem Durchgang erkennbar. Ein gesichteter Gegner kann vom ganzen Team anvisiert werden. Für den Schuss braucht der Schütze eine gültige Schussbahn.
- **Q mit Drohne** und zweimal auf ein Feld klicken. Der Scan kostet 1 AP und eine Ladung, reicht 10 Felder weit und erfasst bis zum nächsten eigenen Zug beide Ebenen im Radius von 3 Feldern, auch durch Wände. Ein direkt gewählter Feind wird zusätzlich markiert (+15 Prozentpunkte, ignoriert Deckungsabzug). Weitwinkel erhöht den Radius auf 5 und markiert Gegner im inneren Radius von 3 Feldern.
- Eine Silhouette mit Fragezeichen und Rundenzahl zeigt den letzten bekannten Ort für bis zu zwei Runden. Orange Kreise grenzen Schüsse und Schritte grob ein. Beides dient als Hinweis. Granaten lassen sich auch in den Nebel werfen.
- Wachen teilen Beobachtungen und suchen bei Sichtverlust am letzten bekannten Ort. Im Gewächshaus bleibt die Besatzung ab Start alarmiert. Mantis behält ihre eigene Jagdlogik. Ihre Sprungwarnung bleibt auch im Nebel sichtbar.

`npm test` baut die eigenständige HTML-Datei und prüft die Spielregeln. `python tests/recon.py` testet Sicht, Kamera und Drohne in Chromium.

## Version 0.7.0 · Testmodus und Einsatzvarianten

In der Rekrutierung öffnet „Testmodus“ eine einzelne Probemission. Wähle die Karte, dann den Kartencode und die Gegner. „Neue Variante“ würfelt die Aufstellung samt Gegnern erneut aus. Die kleine Draufsicht zeigt die Startfelder und das Ziel. Bei Nachtschicht sind alle Gegner das Ziel.

- Klicke auf die vier Porträts, um Spezies, Primärwaffe, Zusatzgerät und bis zu drei der neun passenden Perks pro Agent festzulegen. Ein erneuter Klick entfernt einen Perk. Ein Ausrüstungswechsel entfernt unpassende Perks.
- Bei den Gegnern lassen sich Spezies und Waffen einzeln wählen. Mantis und ihre vier Käfer bleiben im Gewächshaus fest eingeplant. Dort kann man die Käferarten und Bewaffnung ändern. „Probelauf“ gibt dem Team einen zusätzlichen AP und zu Beginn drei Schildpunkte.
- W oder R öffnet im Test die Möglichkeit zum Bearbeiten. Ein Neustart wiederholt die Aufstellung. Der Test endet nach einer Mission und lässt den Kampagnenspeicher unverändert.

Der Kartencode ist im Teamfenster (W) sichtbar. Er bestimmt die Ausgangslage pro Mission, einschließlich der gegnerischen Besetzung, der Positionen von Kisten und Fässern und der geparkten Fahrzeuge. Gebäude, Ziele und Leitern bleiben am selben Ort. Der Code legt keine Trefferwürfe fest. Alte Spielstände ohne Code verwenden die ursprüngliche Geometrie, im Test wählbar mit 0.

Mantis wird von vier bereits alarmierten Käfern begleitet. Der türkise Laufkäfer trägt eine Maschinenpistole, der orange Hirschkäfer ein Sturmgewehr und der violette Panzerkäfer eine Schrotflinte. Eine der drei Arten kommt doppelt vor. Für den Sieg genügt es, Mantis auszuschalten.

`npm test` prüft unter anderem 120 Varianten. `python tests/lab.py` prüft im Browser Konfiguration, Neustart, Alarm und die Trennung vom Kampagnenspeicher.

## Version 0.6.8

- Das Menü unter den vier Agenten legt die Startmission fest. Bei einem späteren Einstieg erhält jeder Agent zusätzlich zum gewählten Startperk je einen zufälligen Perk für die übersprungenen Aufstiege. Auch ein Direkteinstieg ersetzt den Kontrollpunkt.
- Im Einsatzvan regeneriert das gesamte Team alle LP. Das gilt auch für ausgefallene Agenten.
- Für einen Absprung ein freies Bodenfeld direkt neben dem Dach oder Container wählen. Beim Aufstieg sucht das Team eine Leiter. Rückseitige Leitern werden ausgeblendet.
- Beim Zielen mit einer Schusswaffe oder Pistole prüft das Spiel automatisch freie Seitenfelder neben der Volldeckung. Der Agent kehrt nach dem Schuss zurück. Das gilt auch für Gegner. Flammenwerfer und Granatwerfer bleiben ausgenommen.
- Die Aktionsleiste enthält Bewegung, Angriff, Ausrüstung, Nachladen, Feuerschutz und Granaten. Mit F oder S eine Granate auswählen, den Wirkungsbereich prüfen und den Wurf per zweitem Klick bestätigen.
- Der Browser-Test `python tests/entry.py` prüft Direkteinstieg, Granatenansicht und Heilung.

## Phase 6 · Stadt, Gewächshaus und Hafen

Pro Agent wird beim Rekrutieren genau einer von drei Startperks gewählt. Die Kampagne beginnt nach dem vierten Häkchen mit dem gelben Startknopf.

- A und D drehen die Karte. H zeigt das Erdgeschoss und senkt vordere Wände ab. Ein weiterer Druck zeigt wieder die Dächer. Beim Betreten eines Gebäudes öffnet sich die Ansicht automatisch.
- Für ein Dach das Ziel auf der Dachfläche anklicken. Die Wegsuche führt über die gelbe Leiter. Ein Innenraum und das darüberliegende Dach können gleichzeitig besetzt sein.
- Türen öffnen sich automatisch beim Durchgang. Fenster bieten Halbdeckung und erlauben Schüsse. Explosionen schaffen dort neue Durchgänge. Transporter bieten Volldeckung, nach zwei Explosionstreffern bleibt ein Wrack mit Halbdeckung.
- Der Test `python tests/architecture.py` prüft per Maus und Tastatur die Leiter, die vier Ansichten sowie den Weg ins Büro, den Hack und die Flucht. `python tests/briefing.py` prüft Rekrutierung und Kontrollpunkte.

## Green Venom

- Nachtschicht (20 × 20). Besiege sechs Wachen am Terminal Ost.
- Neon Alley (24 × 24). Drücke Z für die Innenansicht von RELAY. Gehe auf das pinke Terminal oder ein direkt angrenzendes Feld im Büro. Kopiere mit X die Daten für 1 AP. Erreiche dann mit einem Agenten die türkise Fluchtzone. Gegner dürfen überleben.
- The Greenhouse (26 × 26). Besiege den vierarmigen Sub-Agenten Mantis. Die vier Begleiter müssen nicht besiegt werden. Verlasse die rote Sprungzone und rechne nach dem ersten Treffer mit einem Reflexsprung.

Mit Z oder Klick auf das Missionsziel springt die Kamera zum Ziel. X öffnet auch gelb markierte Vorräte auf dem eigenen Feld oder direkt daneben. Sie füllen das aktuelle Magazin, geben dem Team eine Splittergranate und dem Agenten eine zusätzliche Ladung für begrenzte Geräte. W zeigt die erworbenen Perks.

Der optionale Probelauf gibt jedem Agenten pro Zug 3 statt 2 AP und zu Missionsbeginn 3 Schildpunkte. Im Van gibt es nach den ersten beiden Einsätzen je 100 EP und eine Fähigkeit pro Agent. Wähle in jeder Zeile eine der drei Karten aus. Bis zur Abfahrt kannst du die Wahl ändern.

Der Browser speichert einen Kontrollpunkt am Missionsbeginn und im Van nach jeder Auswahl. Eine neue Kampagne ersetzt ihn. Für andere Geräte oder eine neue HTML-Datei kannst du im Van und im Teammenü eine JSON-Datei exportieren und im Startbildschirm wieder laden. Während des Gefechts enthält die Datei den Missionsanfang. Bei gesperrtem Browserspeicher nutze den Export.

Der zusätzliche Test `python tests/campaign.py` spielt zwei vollständige Probeläufe in Chromium und prüft das Laden im Browser sowie den JSON-Export und -Import.

## Phase 4.2 · Terminal Ost

Fixiere im Rekrutierungsbildschirm einzelne Agenten und würfle den Rest neu. „Einzelgefecht“ führt auf das 20 × 20 Felder große Terminal. W zeigt die Klasse und den Instinkt jedes Agenten. C zeigt die Gesamtkartenansicht. Mit 1–4 springt die Kamera zum jeweiligen Agenten. R erlaubt einen neuen Versuch mit demselben Team oder eine neue Rekrutierung.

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

- v0.6.6 bündelt die sechs Kartenschritte, die Innenansicht und die Verdeckung von Figuren.

- v0.5.4 führt je einen Startperk pro Agent, drei Funksprüche von Mr. Pibbles und größere Dächer mit gerichteter Halbdeckung ein. Ältere Spielstände behalten ihre bisherigen Perks.
- v0.5.3 ergänzt vier Kamerawinkel (A/D oder Drehpfeile), bei unverändertem taktischem Spielfeld. Während einer Aktion ist die Drehung gesperrt.
- v0.5.2 bündelt Levelaufstiege, 78 Perks, drei Einsätze, Kontrollpunkte und den ersten Bosskampf.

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
