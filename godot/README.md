# Animal Instinct – Godot-Technikprototyp 01

Diese Version läuft in **Godot 4.8 Standard**, mit GDScript und dem Compatibility-Renderer. Sie ist eine parallele Entwicklung auf dem Branch `godot-port`. Die HTML-Version 0.8.1 bleibt im bestehenden Hauptbranch; keine Kampagnendaten werden verändert.

## Ausprobieren

- Windows: Das exportierte Spiel (Animal_Instinct.exe) starten; Godot muss nicht installiert sein.
- Quellprojekt: `godot/project.godot` in Godot 4.8 importieren, mit F5 starten.
- Web: `godot/build/web/index.html` über einen HTTP-Server bereitstellen (WebGL2 nötig).

### Steuerung

| Kontrolle | Funktion |
| --- | --- |
| 1–4 / Teamleiste / Mausklick auf Figur | Agent wählen |
| Gegner anklicken | Gegner ansehen, ohne die eigene Figur abzuwählen |
| Maus über Feld | Kürzesten freien Bodenweg anzeigen |
| Linksklick auf freies Feld | Weg mit Schrittablauf gehen |
| Linksklick auf Hindernis | Keine Aktion |
| A / D | Ansicht jeweils 90° drehen; unveränderte Weltkoordinaten |
| Mausrad / + und − | Zoomen |
| Rechte/Mittlere Maustaste ziehen | Kamera verschieben |
| F / Fokus | Gewählten Agenten vergrößern |
| Home / Übersicht | Gesamtkarte einpassen |
| R / Reset | Testzustand wiederherstellen |

## Was bereits übertragen wurde?

Die 20×20-Karte des Terminal Ost mit allen originalen Startpositionen, Eigenschaftsdaten der Hindernisse und Gebäuden, vier tierischen Agenten, sechs sichtbaren Insekten, bisherigen Front- und Rückseiten-Sprites, einem bewusst vereinfachten Gelenk- und Schrittmodell sowie der isometrischen Darstellung. Trennung von Kartenkoordinaten und Ansicht, Bodenwegfindung und Kollision mit Figuren und Kulisse funktionieren bereits. Die Kamera kann vier Ansichten darstellen.

Noch **nicht** übertragen: Höhenebenen/Leitern und Innenräume, kampfbezogene Aktionspunkte, Waffen, Gegnerphase, Sichtlinien/Nebel, Perks, Kampagne, vollständige Animationen, Spezialfähigkeiten und Audio. Das ist eine Technikbasis und kein Ersatz für die volle HTML-Version. In diesem Meilenstein gibt es absichtlich freie Bodenbewegung und keine Gegneraktionen. Taktische Tests sind noch keine Tests der alten Kampfregeln.

## Struktur

- `scenes/terminal.tscn`: Spielwelt, Kamera, UI und Hintergrund.
- `scenes/actor.tscn`, `scenes/prop.tscn`: separate wiederverwendbare Szenen.
- `scripts/grid_model.gd`: unveränderliche Karte, Weltzustand, Wegfindung und Bewegungsvalidierung.
- `scripts/iso.gd`: Projektion und Umkehrung, unabhängig vom Zustand.
- `scripts/board.gd`: Scene-Controller, Navigation und Maus-/Tastaturinteraktion.
- `scripts/actor.gd`, `scripts/prop.gd`: rein visuelle Darstellung mit tiefenabhängiger Reihenfolge.
- `scripts/hud.gd`: UI und Auswahl.
- `assets/maps/terminal.json`: Kopie der Ausgangskarte aus HTML 0.8.1; `tools/prepare_assets.py` reproduziert alle übernommenen visuellen Assets (Python/Pillow).
- `tests/smoke.gd`: automatisierte Godot-Tests zu Karte, Wege, vier Ansichten, laufender Szene, Auswahl, Animation und Neustart.

## Cloud-Tests und Exporte

Vom Repository-Root aus:
```sh
godot --headless --path godot --editor --import --quit
godot --headless --path godot --script res://tests/smoke.gd
mkdir -p godot/build/web godot/build/windows
godot --headless --path godot --export-release Web build/web/index.html
godot --headless --path godot --export-release "Windows Desktop" build/windows/Animal_Instinct.exe
```
Für Exporte müssen die passenden 4.8-Exportvorlagen vorliegen. Build-Verzeichnisse und Godots lokale Caches bleiben außerhalb von Git.

Nächster sinnvoller Schritt: Höhenebenen, Leitern, Türen, Innenräume und eine erste abgesicherte Runde mit echten Bewegungs-AP. Danach erst die Kampfregeln und Speziesfähigkeiten Stück für Stück portieren.
