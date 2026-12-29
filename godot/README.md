# Animal Instinct – Tactical Port 13

Native Godot-Fassung der Operation Green Venom auf dem Branch `godot-port`. Die HTML-Version 0.8.1 bleibt die Referenz. Die Windows-Ausgabe läuft nach dem Entpacken direkt über `Animal_Instinct.exe`.

## G13 · Modulare Einsatzorte

Die Kampagne beginnt zufällig am Hafen, in der Lagerhalle oder im Park. Der Direkteinstieg legt den Ort fest. In allen drei Fällen gilt das bisherige Ziel mit sechs Wachen. Anschließend kommen das Vergnügungsviertel mit dem RELAY-Hack und das Gewächshaus mit Mantis. Die Missionsziele sind unabhängig vom Aufbau des ersten Einsatzes. Alte Kontrollpunkte laden zunächst mit ihrem bisherigen Layout.

Die Kombination aus Einsatzort und Kartencode bestimmt den Aufbau, die Gegneraufstellung und die Vorräte. Teste z. B. Park 481902 und 207711. Die Teamwürfe und die Trefferwürfe sind davon unabhängig. Die drei Eröffnungsgebiete verwenden neun Bauplätze mit versetzten Verbindungen. Häuser bringen ihre Türen, Einrichtung, Leitern und Dachdeckung mit. Das Vergnügungsviertel hält Straße, Zebrastreifen, RELAY und Fluchtzone fest und tauscht Geschäfte, Markt, Vorplatz und Parkbuchten aus. Der Parkpavillon ist begehbar, Kioske und WC-Häuschen bieten volle Deckung von außen.

Neue Bauteile werden über `scripts/blocks.gd` angeordnet. `tools/block_art.cjs` zeichnet die zusätzlichen Ansichten. Der reguläre Kampagnen-Build erzeugt sie automatisch. Nur die neuen Grafiken lassen sich unter Linux mit `ANIMAL_MAPS=1 node godot/tools/bake_visuals.cjs --campaign --blocks-only` neu erzeugen.

## G12.1 · Waffen, Treffer und Aktionsleiste

Die Maschinenpistole schießt zwei kurze Impulse mit Rückstoß. Mantis feuert beim Kreuzfeuer zeitversetzt aus beiden Läufen. Die Soundeffekte für MP, Revolver und drei männliche Trefferlaute wurden für das Spiel generiert, geschnitten und als Mono-PCM in `assets/foley` abgelegt. Das Spiel wählt die Reaktion nach LP-Verlust und variiert die Tonhöhe. Geländer nutzen vorn einen Ausschnitt der Originalgrafik im Tiefensortiersystem. Ausrüstung und aktive Perks haben eigene Symbole in der unteren Aktionsleiste.

## G11.2 · Eckenschüsse und Trefferwirkung

Am Boden können Agenten an voller Deckung seitlich hervortreten und mit Primärwaffe oder Pistole schießen. Dafür muss ein freies, erreichbares Seitenfeld eine freie Schusslinie bieten. Rauch blockiert den Ausweichpunkt. Sichtkontakt alarmiert die Gegnergruppe. Der Drohnenperk „Satellitenbild“ erlaubt lautlose Fernaufklärung, solange kein anderer Alarmgrund vorliegt.

Splitter- und Rauchgranaten haben eigene Fluganimationen. Bei Explosionen breiten sich Druckwelle und Trümmer aus. Der Baseballschläger holt weit aus und hält beim Aufprall kurz inne. Das Katana führt zwei gegenläufige Schnitte aus.

## G11.1 · Deckung, Drohne und Menü

Figuren verlagern in voller Deckung ihr Gewicht nur leicht. Das Schild sitzt neben der Lebensleiste. An Ecken entscheidet bei gleichwertiger Deckung die Blickrichtung. Die Drohne fliegt mit zwei animierten Rotoren zum Ziel. Ein Lichtkegel tastet es ab, anschließend zeigt eine Welle den tatsächlichen Scanradius. Mit M lässt sich die durchgehende Musik ab der Einsatzzentrale pausieren und fortsetzen. Die Bediengeräusche bleiben dabei aktiv.

## G11 · Gefechte und aktive Perks

Die Kampfkamera fasst Angreifer und Ziel gemeinsam ins Bild. Mit K lassen sich diese Kamerafahrten und Erschütterungen abschalten. Die normale Gegnerverfolgung bleibt erhalten. Sichtlinien liegen unter den Figuren. Das Team orientiert sich an sichtbaren Gegnern oder den letzten bekannten Positionen aus zwei Runden. Die Kamera ändert nur die Ansicht.

Die Sprünge von Mantis, der Giftstachel der Wespe und die Sprungfähigkeiten des Teams haben eigene Posen. Flammenstrahl, brennende Felder und aufsteigender Rauch sind animiert. Geschosshülsen, Funken, Staub, Nahkampfschwünge und unterschiedliche synthetische Trefferlaute ergänzen die Aktionen.

### Aktive Fähigkeiten

Beim ersten Wurf bieten mindestens zwei Agenten einen aktiven Perk in der Speziesspalte an. Weitere Angebote sind zufällig. Aktive Perks kosten je 1 AP, sind einmal pro Einsatz nutzbar und werden vor dem nächsten Einsatz wieder aufgeladen. Mit T oder der Schaltfläche unter dem Missionsziel aktivieren. Dann Ziel anklicken und nochmals klicken oder die Leertaste drücken. Esc bricht ab.

| Spezies | Perk | Ziel und Wirkung |
| --- | --- | --- |
| Nashorn | Beben | Freies Feld innerhalb von 3 Feldern. Der Aufprall verursacht 3 Schaden und stößt Gegner zurück. |
| Hai | Blutsprung | Gegner innerhalb von 4 Feldern. Der Hai landet daneben, verursacht 4 Schaden und Blutung. |
| Nilpferd | Bollwerk | Eigene Figur. Verbündete im Radius 3 erhalten bis zur nächsten Runde 4 Schildpunkte. |
| Krokodil | Kiefergriff | Gegner innerhalb von 2 Feldern. 4 Schaden und Betäubung. |
| Ratte | Nebelsatz | Freies Feld innerhalb von 4 Feldern. Rauch bleibt am Absprungort zurück. |
| Wiesel | Blitzkapsel | Feld innerhalb von 5 Feldern. Gegner in der Fläche verlieren 1 AP und Präzision. |
| Keiler | Keilerstoß | Freies Feld innerhalb von 4 Feldern. Der Aufprall zerstört Kisten und verursacht 3 Schaden bei Gegnern im Bereich. |
| Wolf | Rudelruf | Eigene Figur. Markiert Gegner im Radius 6 bis zur nächsten Runde, auch durch Wände. |

## Änderungen in G10

- Pro Agent liegt die Spezies über dem runden Porträt. Die Primärwaffe steht unten links und die Sekundärausrüstung unten rechts. Beim Überfahren erscheint die Wirkung. Nach der Wahl bleibt der gewählte Effekt sichtbar.
- Die Projektilspuren folgen den Mündungspunkten der einzelnen Animationsbilder. Ein leerer Abzug erzeugt einen kurzen mechanischen Klick ohne AP-Verbrauch.
- Flucht- und Sprungmarkierungen werden auf Boden oder Dach gezeichnet. Dadurch liegen Objekte im Vordergrund wieder vor der Markierung.
- Besiegte Gegner fallen vor dem Missionsbericht. Mantis bewegt im Stand Körper, Waffen und Klingen.
- Für vorhandene G9-Kontrollpunkte bleibt der interne Godot-Projektname erhalten. Der Fenstertitel zeigt die neue Version an.

## Spielen

Wähle die Kampagne oder einen der drei Einsätze. Fixiere bei Bedarf einzelne Agenten vor dem nächsten Wurf. Jeder Agent lernt einen von drei angebotenen Perks. Nach jedem der ersten beiden Einsätze wird das Team geheilt und steigt zweimal auf. Beim Einstieg in einen späteren Einsatz werden fehlende Stufen nach der ersten Wahl zufällig ergänzt.

1. **Nachtschicht** – sechs Wachen ausschalten.
2. **Neon Alley** – im RELAY-Büro mit X die Daten kopieren und mit einem Agenten die Fluchtzone erreichen.
3. **The Greenhouse** – Mantis besiegen. Die Käferwachen sind bereits alarmiert. Vor dem Zugende die rote Sprungzone verlassen.

Der Kartencode bei der Rekrutierung steuert die Aufstellung, Gegnerwaffen und Geländevarianten. Der Probelauf gibt jedem Agenten drei AP pro Runde und drei zusätzliche Schildpunkte zum Start. Standard ist voreingestellt.

Die Kampagne speichert unter `user://green-venom.save` den Stand am Missionsbeginn sowie die Entscheidungen im Van. Ein bestätigtes neues Team ersetzt den bisherigen Kontrollpunkt. Einzelne Gefechtszüge werden nicht gespeichert.

## Steuerung

| Eingabe | Wirkung |
| --- | --- |
| Linksklick | Agent auswählen, laufen oder Ziel markieren |
| Erneuter Klick oder Leertaste | Markierte Aktion bestätigen |
| Leertaste ohne Markierung | Erreichbares Ziel erfassen |
| Links ziehen, Mausrad, A/D, C | Verschieben, zoomen, drehen, Übersicht |
| H, G, V | Ebene, Raster, Sicht |
| 1–4, W, Rechtsklick oder I | Auswahl, Team, Gegnerprofil |
| F, S, Q | Splittergranate, Rauchgranate, Sekundärausrüstung |
| N, O, U | Nachladen, Feuerschutz, Unterdrücken |
| B, J, X, Z | Tür aufbrechen, wiederbeleben, interagieren, Missionsziel |
| Esc, E, M, R | Auswahl abbrechen, Zug beenden, Musik, Einsatz sofort neu starten |

## Quellprojekt und Export

Aus dem Stammverzeichnis des vollständigen Branches ausführen. Godot 4.8 Standard, Node.js und für den Export die passenden Godot-Exportvorlagen verwenden. Nach einer Aktualisierung auf G11 und vor dem ersten Öffnen die zusätzlichen Kampagnendaten aus den Grafiken und dem Renderer des Browserprojekts erzeugen. Das Skript verarbeitet die Karten und dann die 16 Figuren getrennt, um den Speicherbedarf zu begrenzen. Die generierten Daten in `godot/assets/campaign/` sind im Windows-Paket enthalten. Für das Spielen ist kein JavaScript nötig.

```sh
npm install --no-save @napi-rs/canvas@0.1.100
node godot/tools/bake_visuals.cjs --campaign
godot --headless --path godot --editor --import --quit
godot --path godot
mkdir -p godot/build/windows
godot --headless --path godot --export-release "Windows Desktop" build/windows/Animal_Instinct.exe
```

Alternativ nach dem Erzeugen der Grafiken `godot/project.godot` öffnen und F5 drücken.

## Prüfungen

```sh
node godot/tests/compare_depth.cjs
node godot/tests/compare_variants.cjs
for test in smoke depth atlas presentation scout g11 action_icons corners impact blocks district_save battle_smoke districts operation run_campaign; do
  godot --headless --path godot --script "res://tests/$test.gd" || exit 1
done
```

Der Test blocks prüft je 100 Karten pro Gebiet auf erreichbare Boden- und Dachfelder, Leitern, Startfelder, Vorräte und Deckung. district_save prüft Drehungen, Neustart und Laden. Die Vergleichstests für die klassischen Karten prüfen Projektion und Verdeckungsmasken an 1.732 Positionen sowie 120 Varianten der drei Karten gegen die Browserfassung. Der Atlas-Test prüft Bildgrenzen und dekodiert die Seiten. Der Präsentationstest bewegt die Maus über die zwölf Perks und prüft Zonen, Klickgeräusch, Fallanimation und Mantis. Der G11-Test prüft unter anderem die acht aktiven Perks, Blickrichtungen, Rauch, Feuer und synthetische Audiodaten. Der Operationstest setzt gezielt Sieg- und Niederlagebedingungen. Der separate Kampagnentest spielt alle drei Karten über reguläre Aktionen mit einem festgelegten Team im Probelauf. Er kennt die Gegnerpositionen zur Navigation und verwendet feste Zufallswerte. Er misst keine Spielbalance.

## Abgrenzung

Die Windows-Ausgabe wurde über das eingebettete Spielpaket in Godot ohne Bildausgabe geprüft. Ein visueller Abgleich unter Windows, Ton, alle Kombinationen der Perks und das exakte Verhalten der KI sind noch offen. Posen werden aus diskreten Animationsbildern zusammengesetzt. Die Fassung konzentriert sich auf die Kampagne. Browser-Spielstände, Labor und freie Trainingsmodi sind nicht übernommen.

## Bild- und Tonprüfung auf GitHub

Der Workflow [Godot media review](../.github/workflows/godot-review.yml) startet bei Änderungen am Godot-Projekt, an Spielressourcen oder am Workflow auf `godot-port`. Er baut die Kampagnengrafiken neu und startet Godot unter Linux mit Xvfb und Software-OpenGL. Das Spiel auf dem eigenen Rechner und die lokalen Spielstände bleiben unberührt.

Unter Actions den Lauf zum jeweiligen Commit öffnen. Das Archiv `godot-review-<Commit>` bleibt sieben Tage verfügbar. Es enthält den Film `play.mp4` mit 30 Bildern pro Sekunde, den unkomprimierten Stereomix `mix.wav`, vier Kamerabilder, Effektbilder, Bildnummern, Protokoll und Messbericht. Die erste Einstellung enthält Musik. Bei Schläger, Katana, Splittergranate, Rauchgranate, Schuss und Drohne ist die Musik stumm. Im Gewächshaus folgen vier Ansichten am Geländer, eine MP-Salve, beide Fernangriffe von Mantis und drei Trefferstärken. Für diese Aufnahme sind die Sprünge von Mantis ausgesetzt. Die Pegel gelten für das jeweilige Zeitfenster einschließlich Treffer- und Bediengeräuschen.

Die Prüfung erkennt fehlende Effekte, leere oder zu ähnliche Ansichten und stumme oder abgeschnittene Tonspuren. Bei Vollaussteuerung gibt es eine Warnung. Für die Beurteilung von Posen, Überdeckungen und Timing den Film und die Einzelbilder ansehen. Der Test misst keine Windows-Bildrate.
