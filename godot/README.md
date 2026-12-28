# Animal Instinct – Tactical Port 04

Native Godot 4.8 (GDScript, Compatibility). Paralleler Branch `godot-port`; die HTML-Version 0.8.1 bleibt im Hauptbranch. Der Windows-Export benötigt keine Godot-Installation.

## G4 · Sichtbarkeit im Hafen

Die Kamera projiziert Baukörper für jede Vierteldrehung neu. Container und Gebäude verdecken nur den überlappenden Teil einer Figur. Dort bleibt eine schwach eingefärbte Silhouette sichtbar. Kleinere Gegenstände hinter Baukörpern werden an der Kante abgeschnitten. Mit H wechselst du ins Erdgeschoss. Figuren auf der anderen Ebene bleiben als Silhouette sichtbar und sind dort nicht anklickbar. Ein Agent im Gebäude hält die Innenansicht auch bei einem Wechsel zu einem anderen Agenten offen. Eine aktive Figur auf einem Gebäudedach hat Vorrang.

Für den Vergleich mit der Browserfassung im Stammverzeichnis `node godot/tests/compare_depth.cjs` ausführen. Der Test vergleicht die Projektion und die ausgewählten Masken an 1.732 Positionen in vier Ansichten. `godot --headless --path godot --script res://tests/depth.gd` prüft zusätzlich Flächen, Ansichtswechsel und Zielauswahl. Diese Tests erfassen keine Unterschiede in der endgültigen Bildausgabe.

## Spielbarer Stand

Terminal Ost / Nachtschicht: vier Agenten, sechs Gegner, echte Bewegungs- und Kampf-AP, diagonale Bewegung, Höhenebenen/Leitern, Innenräume, Sicht/Nebel, Deckung, Waffen, Nachladen, Feuerreaktionen, Granaten, Status, Spezialausrüstung, Gegnerphase und Sieg/Niederlage. Die Gegnerlogik bildet Flug, Giftstachel, Chitinpanzer/Ansturm und Netzwerfer ab. Originalgrafik und Waffenposen, mit gebackenen Original-Animationsbildern für Laufen, Zielen, Angriffe, Nachladen und Klettern. Die native Welt zeichnet alle Elemente einzeln; keine Browser-Laufzeit. Die vorhandenen Audio-Dateien stammen aus dem Originalprojekt.

**Noch nicht vollständig auf Stand 0.8.1:** die weiteren Karten und Kampagne (inkl. Mantis und Käferwachen), freie Rekrutierung und Wahl von Bewaffnung/Ausrüstung, Perk-Entwicklung, Speicherstände sowie alle genauen Sonderregeln, Varianten und KI-Details. Diese Fassung ist ein spielbarer nativer Zwischenstand, kein vollständiger Ersatz der HTML-Version. Ein visueller Windows-Spieltest steht aus.

## Steuerung (an 0.8.1 orientiert)

- Linksklick: auswählen, laufen; Gegner/Ziel erfassen und durch zweiten Klick oder Leertaste bestätigen. Linkstaste ziehen: Kamera verschieben.
- Rechtsklick oder I: Gegnerprofil. A/D: Ansicht drehen, C: Übersicht, Mausrad: Zoom, H: Ebene.
- 1–4: Agenten, W: Team, G: Raster, V: Sicht, M: Musik.
- F/S: Splitter-/Rauchgranate, Q: Ausrüstung, N: Nachladen, O: Feuerschutz, U: Unterdrücken, B: Tür aufbrechen, J: Hilfe.
- E: Zug beenden, Z: Ziel, R: neu starten, Esc: abbrechen.

Beim normalen Laufen und Stehen wird die Frontpose entsprechend der horizontalen Bildschirmrichtung gespiegelt. Beim Zielen und Angriffen in die Tiefe wird die Rückansicht benutzt. Klettern verwendet die Rückseitenanimation.

## Struktur, Ausprobieren und Tests

- `scripts/battle_model.gd`: native Spielregeln und Zustand; `grid_model.gd`: ursprüngliche Karten- und Visualtestbasis.
- `scripts/board.gd`: Eingabe, Kamera, Angriffsablauf und Gegnerzüge.
- `scripts/actor.gd`, `prop.gd`, `battle_overlay.gd`, `hud.gd`: Darstellung und UI.
- `tools/bake_visuals.cjs`: reproduziert die Originalgrafiken aus der HTML-Renderlogik beim Build, nicht zur Laufzeit. `--gameplay-only` erzeugt die neuen Angriffs-/Innenraum-Atlanten.
- Quellprojekt: `godot/project.godot` in Godot 4.8 Standard öffnen, F5.
- Export: Windows-EXE direkt starten. Web benötigt WebGL2 und HTTP-Server.

```sh
godot --headless --path godot --editor --import --quit
godot --headless --path godot --script res://tests/smoke.gd
godot --headless --path godot --script res://tests/battle_smoke.gd
mkdir -p godot/build/web godot/build/windows
godot --headless --path godot --export-release Web build/web/index.html
godot --headless --path godot --export-release "Windows Desktop" build/windows/Animal_Instinct.exe
```
Die Tests prüfen Projektion, originale Grafikregionen, echte Aktionen, AP-Verbräuche, Zielmarkierung, Nachladen, Feuerschutz, Granate, Gegnerphase und Reset. Für Exporte sind passende Godot-Exportvorlagen nötig.
