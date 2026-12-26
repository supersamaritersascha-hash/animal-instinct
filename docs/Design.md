# Animal Instinct

Vier tierische Agenten arbeiten sich durch drei Stadtbezirke bis zum Syndikatsboss vor. Ein Durchlauf soll 60 bis 90 Minuten dauern. Aktuell ist Pier 09 als Einzelgefecht oder freies Training spielbar. Die Kampagne bleibt ein späterer Meilenstein.

## Team und Entwicklung

Rocco (Nashorn) soll Deckung durchbrechen, Finn (Hai) verwundete Gegner verfolgen, Bruno (Nilpferd) Treffer abfangen und Viktor (Krokodil) aus dem Hinterhalt angreifen. Die Spezies bleibt fest. Jeder Agent würfelt beim Start je eine Primär- und Sekundärausrüstung. Bei jedem Aufstieg wählt er einen Perk aus drei Angeboten, je eines pro Entwicklungsbereich.

Primärwaffen sind Sturmgewehr, Schrotflinte, Scharfschützengewehr, Maschinengewehr, Maschinenpistole, Granatwerfer, Armbrust, Flammenwerfer, Katana und Baseballschläger. Im Training funktionieren Sturmgewehr, Schrotflinte, Katana und Schläger. Das Katana trifft zweimal. Der Schläger versetzt ein Ziel um ein freies Feld. Für die spätere Balance soll die Vorschau beide Treffer bzw. das Rückstoßfeld zeigen.

Als Sekundärausrüstung sind Pistole, Messer, Sanitätsausrüstung, Drohne, Schild, Sprengstoff, Enterhaken und Elektroschocker geplant. Kombinationen wie Enterhaken und Schrotflinte können später eigene Perks freischalten.

## Umgesetzt in v0.2.0

1. Zwei Aktionspunkte pro Agent und Runde. Bewegung kostet einen Punkt, Sprint zwei. Fernangriffe beenden im Regelfall den Zug. Die Nahkampfvorschau zeigt die Gesamtkosten für Weg und Schlag. Ungültige Aktionen verbrauchen keine Punkte.
2. Lebenspunkte, Schaden, Magazin und Nachladen. Ausgeschaltete Figuren können nicht mehr handeln.
3. Reichweite, Deckung und Trefferchance vor dem Angriff anzeigen. Die Ausführung verwendet dieselben Werte wie die Vorschau.
4. Eine Gegnerphase mit mindestens drei Verhaltensweisen. Ratten flankieren, Wiesel suchen den Nahkampf, Keiler rücken mit der Schrotflinte vor und der Wolf sucht eine gedeckte Position auf mittlere Distanz.
5. Sieg bei ausgeschaltetem Syndikatstrupp, Niederlage beim Verlust aller Agenten. Neustart setzt auch Munition und Zugstatus zurück. Freies Training für Animationstests erhalten.

## Regeln auf Pier 09

Finn läuft fünf, alle anderen Agenten vier Schritte pro AP. Nahkampf kostet zusätzlich einen AP, trifft sicher und kann bei zwei AP in direkter Nachbarschaft wiederholt werden. Die Schrotflinte fasst zwei Ladungen, das Gewehr drei Salven. Nachladen kostet einen AP. Jeder Schuss oder Feuerstoß verbraucht alle verbliebenen AP. Jeder der drei Treffer eines Feuerstoßes wird einzeln gewürfelt.

Kisten und Fässer geben auf der zugewandten Seite 22 Prozentpunkte Deckung. Ein Treffer zerstört sie und entfernt ihren Deckungsbonus. Container unterbrechen die direkte Sichtlinie. An einer Ecke mit freier Sicht können sie die Trefferchance um 40 Prozentpunkte senken.

Ein halber Schild zeigt die Hocke an niedriger Deckung, ein voller die angelehnte Haltung am Container. Die Markierungen an den Feldkanten zeigen die geschützten Seiten. Beim Anvisieren mit einer Schusswaffe zeigt das Zielsymbol die tatsächliche Wirkung aus Schussrichtung. Ein durchgestrichener Schild kennzeichnet eine offene Flanke. Beim Angriff richtet sich die Figur auf, anschließend kehrt sie in die Deckung zurück. Blickrichtung der Figur und Beleuchtung sind rein visuell.

## Phase 3 · Testwerte für v0.3.0

- Vier Containerdächer mit fünf gelben Leitern. Wechsel zwischen Dach und Boden sind nur an einer Leiter möglich. Ein Leiterabschnitt zählt als Schritt. Ein Schlag kann das Ziel von der Kante werfen und 3 zusätzliche LP kosten.
- Schusslinien berücksichtigen die Höhe. Von oben gibt es 15 Prozentpunkte Bonus gegen Bodenziele. Die Trefferchance bleibt auf 98 % begrenzt. Auf dem Dach gibt es keine Deckung durch Kisten am Boden.
- Feuerüberwachung verbraucht alle übrigen AP. Bis zum nächsten Teamzug löst der erste sichtbare gegnerische Schritt in Reichweite einen Fernangriff mit 15 Prozentpunkten Abzug aus. Munition wird erst beim Schuss verbraucht. Überlebt das Ziel, setzt es seine Aktion fort.
- Eine Splittergranate und eine Rauchgranate pro Gefecht für das ganze Team. Würfe kosten je einen AP, reichen sechs Felder weit und wirken in einem 3 × 3 Felder großen Bereich auf derselben Ebene. Rauch blockiert Schüsse beider Seiten bis zur nächsten Spielerrunde.
- Splitter verursachen 4 Schaden, explodierende Fässer 6. Benachbarte Fässer können eine Kettenreaktion auslösen. Pro Figur zählt nur der höchste Einzelschaden. Auch eigene Agenten und Kisten werden getroffen. Der Brand auf einem Fassfeld kostet beim Betreten 2 LP und erlischt nach der folgenden Syndikatsphase.

Zum Testen in Runde 1 Viktor auf das rote Dach links unten schicken. Von dort auf das untere der beiden roten Fässer zwischen Ratte und Keiler schießen, um beide zur Explosion zu bringen. In einem zweiten Durchgang stattdessen Feuerüberwachung aktivieren und das Protokoll nach der Gegnerphase ansehen.

## Weitere Meilensteine
- v0.4 ergänzt die zufälligen Klassen, Perks und Waffenvarianten.
- v0.5 verbindet Missionen über eine verzweigte Karte mit Beute, Händlern, Verletzungen und Speicherständen.
- v0.6 bis v0.9 erweitern Bosse, Kartenmodule, Effekte und Balancing. Vor v1.0 soll ein kompletter Durchlauf einschließlich Speichern und Laden getestet sein.
