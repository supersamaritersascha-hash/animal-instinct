# Animal Instinct

Vier tierische Agenten arbeiten sich durch drei Stadtbezirke bis zum Syndikatsboss vor. Ein Durchlauf soll 60 bis 90 Minuten dauern. Aktuell sind das Terminal Ost und Pier 09 als Einzelgefechte spielbar. Am kleinen Pier gibt es außerdem das freie Training. Die Testkampagne Green Venom verbindet drei Missionen.

## Team und Entwicklung

Im Terminal Ost wird das Team vor dem Einsatz ausgewürfelt. Jede Spezies, Primärwaffe und Sekundärausrüstung kommt pro Team höchstens einmal vor. So gibt es 640 mögliche Kombinationen für einen einzelnen Agenten. Die Klasse setzt sich aus der Rolle der Waffe und dem Schwerpunkt des Zusatzgeräts zusammen. Die Spezies steuert Lebenspunkte, Schrittlänge und Instinkt bei.

| Agent | Spezies | LP | Felder pro AP | Bedingung für den Instinkt |
| --- | --- | --- | --- | --- |
| Rocco | Nashorn | 13 | 4 | Ziel in höchstens 3 Feldern |
| Finn | Hai | 10 | 5 | Ziel verwundet |
| Bruno | Nilpferd | 15 | 4 | selbst verwundet |
| Viktor | Krokodil | 11 | 4 | neben Deckung |
| Pip | Ratte | 8 | 6 | auf einem Dach |
| Jinx | Wiesel | 9 | 5 | Ziel ohne wirksame Deckung |
| Boris | Keiler | 14 | 4 | Angriff mit 2 AP begonnen |
| Lupo | Wolf | 11 | 5 | Verbündeter in höchstens 3 Feldern |

Der Instinkt gilt für Angriffe mit der Primärwaffe gegen Wachen. Er erhöht die Trefferchance um 10 Prozentpunkte bis maximal 98 %. Nahkampf erhält einen zusätzlichen Schadenspunkt pro Treffer. Flammenwerfer und Granatwerfer erhalten den Bonus nur gegen das anvisierte Hauptziel. Beim Aufstieg stehen je ein Perk für Spezies, Primärwaffe und Zusatzgerät zur Wahl.

Das Terminal bietet 400 Felder, 13 begehbare Container mit 17 Leitern und drei markierte Routen. Der Norden bietet erhöhte Stellungen, der direkte Weg am Kai kurze Sichtlinien und explosive Fässer, die Südflanke führt an der ersten Patrouille vorbei. Wie am kleinen Pier müssen alle Wachen besiegt werden.

Primärwaffen sind Sturmgewehr, Schrotflinte, Scharfschützengewehr, Maschinengewehr, Maschinenpistole, Granatwerfer, Armbrust, Flammenwerfer, Katana und Baseballschläger. Alle zehn Waffen sind im Training und im Gefecht verfügbar. Das Katana trifft zweimal. Der Schläger versetzt ein Ziel um ein freies Feld. Die Vorschau zeigt beide Treffer bzw. das Rückstoßfeld.

Als Sekundärausrüstung sind Pistole, Messer, Sanitätsausrüstung, Drohne, Schild, Sprengstoff, Enterhaken und Elektroschocker verfügbar. Kombinationen wie Enterhaken und Schrotflinte können später eigene Perks freischalten.

## Umgesetzt in v0.2.0

1. Zwei Aktionspunkte pro Agent und Runde. Bewegung kostet einen Punkt, Sprint zwei. Fernangriffe beenden im Regelfall den Zug. Die Nahkampfvorschau zeigt die Gesamtkosten für Weg und Schlag. Ungültige Aktionen verbrauchen keine Punkte.
2. Lebenspunkte, Schaden, Magazin und Nachladen. Ausgeschaltete Figuren können nicht mehr handeln.
3. Reichweite, Deckung und Trefferchance vor dem Angriff anzeigen. Die Ausführung verwendet dieselben Werte wie die Vorschau.
4. Eine Gegnerphase mit mindestens drei Verhaltensweisen. Ratten flankieren, Wiesel suchen den Nahkampf, Keiler rücken mit der Schrotflinte vor und der Wolf sucht eine gedeckte Position auf mittlere Distanz.
5. Sieg bei ausgeschaltetem Syndikatstrupp, Niederlage beim Verlust aller Agenten. Neustart setzt auch Munition und Zugstatus zurück. Freies Training für Animationstests erhalten.

## Regeln auf Pier 09

Finn läuft fünf, alle anderen Agenten vier Schritte pro AP. Nahkampf kostet zusätzlich einen AP, trifft sicher und kann bei zwei AP in direkter Nachbarschaft wiederholt werden. Die Schrotflinte fasst zwei Ladungen, das Gewehr drei Salven. Nachladen kostet einen AP. Fernangriffe mit der Primärwaffe verbrauchen alle verbliebenen AP, außer bei der Maschinenpistole (1 AP). Jeder der drei Treffer eines Feuerstoßes wird einzeln gewürfelt.

Kisten und Fässer geben auf der zugewandten Seite 22 Prozentpunkte Deckung. Ein Treffer zerstört sie und entfernt ihren Deckungsbonus. Container unterbrechen die direkte Sichtlinie. An einer Ecke mit freier Sicht können sie die Trefferchance um 40 Prozentpunkte senken.

Ein halber Schild zeigt die Hocke an niedriger Deckung, ein voller die angelehnte Haltung am Container. Die Markierungen an den Feldkanten zeigen die geschützten Seiten. Beim Anvisieren mit einer Schusswaffe zeigt das Zielsymbol die tatsächliche Wirkung aus Schussrichtung. Ein durchgestrichener Schild kennzeichnet eine offene Flanke. Beim Angriff richtet sich die Figur auf, anschließend kehrt sie in die Deckung zurück. Blickrichtung der Figur und Beleuchtung sind rein visuell.

## Phase 3 · Testwerte für v0.3.0

- Vier Containerdächer mit fünf gelben Leitern. Wechsel zwischen Dach und Boden sind nur an einer Leiter möglich. Ein Leiterabschnitt zählt als Schritt. Ein Schlag kann das Ziel von der Kante werfen und 3 zusätzliche LP kosten.
- Schusslinien berücksichtigen die Höhe. Von oben gibt es 15 Prozentpunkte Bonus gegen Bodenziele. Die Trefferchance bleibt auf 98 % begrenzt. Auf dem Dach gibt es keine Deckung durch Kisten am Boden.
- Feuerüberwachung verbraucht alle übrigen AP. Bis zum nächsten Teamzug löst der erste sichtbare gegnerische Schritt in Reichweite einen Fernangriff mit 15 Prozentpunkten Abzug aus. Munition wird erst beim Schuss verbraucht. Überlebt das Ziel, setzt es seine Aktion fort.
- Eine Splittergranate und eine Rauchgranate pro Gefecht für das ganze Team. Würfe kosten je einen AP, reichen sechs Felder weit und wirken in einem 3 × 3 Felder großen Bereich auf derselben Ebene. Rauch blockiert Schüsse beider Seiten bis zur nächsten Spielerrunde.
- Splitter verursachen 4 Schaden, explodierende Fässer 6. Benachbarte Fässer können eine Kettenreaktion auslösen. Pro Figur zählt nur der höchste Einzelschaden. Auch eigene Agenten und Kisten werden getroffen. Der Brand auf einem Fassfeld kostet beim Betreten 2 LP und erlischt nach der folgenden Syndikatsphase.

Zum Testen in Runde 1 Viktor auf das rote Dach links unten schicken. Von dort auf das untere der beiden roten Fässer zwischen Ratte und Keiler schießen, um beide zur Explosion zu bringen. In einem zweiten Durchgang stattdessen Feuerüberwachung aktivieren und das Protokoll nach der Gegnerphase ansehen.

## Green Venom · v0.5.2

In der Testkampagne steigen alle vier Agenten nach jedem der ersten beiden Einsätze um eine Stufe auf. Drei individuelle Angebote pro Stufe werden aus 26 Pools mit je drei Einträgen gezogen. Bereits erworbene Fähigkeiten sind ausgeschlossen. Die Reihenfolge in `src/perks.js` bestimmt die IDs der gespeicherten Perks. Es gibt keinen EP-Vorteil durch den letzten Treffer. Das Team regeneriert im Van die Hälfte der fehlenden LP, aufgerundet. Ausgeschaltete Agenten kommen mit einem Viertel ihrer maximalen LP zurück.

Mantis hat 45 LP, 3 AP und eine Sprungreichweite von 8 Feldern. Im Jagdmodus springt er in ungeraden Runden und greift bevorzugt aus der Distanz an. Ab 30 LP sucht er das Duell und springt jede Runde, sofern das Ziel frei bleibt. Ab 15 LP verursacht er einen zusätzlichen Schaden. Er wählt verletzte oder isolierte Beute für seine Sprünge. Der Klingensturm trifft alle angrenzenden Agenten auf derselben Ebene. Beim Kreuzfeuer kann er zwei Ziele angreifen. Die Trefferchance regulärer Schüsse gegen ihn ist um 15 Prozentpunkte reduziert. Ein Reflexsprung nach einem Treffer im Spielerzug ersetzt den angekündigten Sprung.

## Weitere Meilensteine

- Phase 4.1 (v0.4.1) bringt die freie Wahl aus 80 Ausrüstungspaaren zum Testen.
- Phase 4.2 (v0.4.3) führt zufällige Klassen ein. Die Aufgaben aus 4.3 und 4.4 wurden in Phase 5.1 und 5.2 integriert.
- Als Nächstes sollen eine verzweigte Karte, Händler und bleibende Verletzungen folgen.
- v0.6 bis v0.9 erweitern Bosse, Kartenmodule, Effekte und Balancing. Vor v1.0 soll ein kompletter Durchlauf einschließlich Speichern und Laden getestet sein.
