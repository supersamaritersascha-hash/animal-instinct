# Animal Instinct

Isometrisches Taktikspiel im Browser. „Kampagne starten“ beginnt Operation Green Venom. Das Terminal Ost und der klassische Pier bleiben einzeln spielbar. Im freien Training können alle Waffen ohne Rundenlimit getestet werden.

## Version 0.12.4 · Maritime Gegner

Schiffsdeck-Testmodus: Vier leichte Fischsoldaten (Barrakuda, Barsch und Rotfeuerfisch mit zufälliger Variante) und zwei schwere Krabbenwachen. Alle drei Fischsoldaten können sämtliche zehn regulären Primärwaffen führen; Krabben verwenden ihre animierten Panzerscheren. Fischinfanterie hat 7 LP, 5 Felder pro AP und keine natürliche Rüstung. Krabbenwachen haben 15 LP, 3 Felder pro AP, 2 Rüstung, Standfestigkeit und eine Schutzstellung, die sie und einen Verbündeten direkt hinter ihnen schützt. Die bestehenden Green-Venom-Karten behalten ihren Gegnerpool; auch im Testmodus lassen sich die neuen Gegner einzeln wählen.

Die acht generierten Vorder-/Rückansichten liegen als transparenter Sprite-Atlas in assets/characters/maritime.webp. Gliedmaßen und alle Waffen werden im bestehenden Animationssystem gerendert.

## Version 0.12.3 · Schiffsdeck, Taktik und Figuren

**Rekrutierung → ⚓ Schiffsdeck testen**: Ein prozeduraler Frachter bildet den Prototyp für den kommenden maritimen Kampagnenabschnitt. Die bestehende Green-Venom-Kampagne und der Godot-Port bleiben eigenständig.

- Sechs variable Frachtbereiche, durchgängige Gänge, Reling als Deckung, Rettungsboote und begehbare Schiffsbrücke mit Steuerstand, Kartentisch und Funkanlage. Wasser ist kein Spielfeld. Panoramafenster und transparente Vorderwände erhalten den Überblick bei Kameradrehungen.
- HD-Schiffsobjekte und getrennte Kistenstapel; korrigierte Schulter-, Arm- und Handgelenke in den Front- und Rückansichten. Der Marienkäfer schlägt abwechselnd mit beiden Armen, ohne Änderung des mechanischen Treffers.
- Blau bedeutet nach der Bewegung verbleibende AP, Gelb das Ende des Agentenzugs. Erhöhte Flächen behalten ihren eigenen Bewegungsbereich; Zielinformationen stehen seitlich. Spezialaktionen werden mit einem Klick auf das Ziel ausgelöst.
- Beutebeschriftungen bleiben im Vordergrund; Geräuschhinweise verschwinden beim Entdecken ihres jeweiligen Gegners. Pibbles liefert vor den Einsätzen eine erzählerische Einweisung in Mantis' Netzwerk.
- Rutschenplattform mit drei Deckungsseiten und Leiter; verbesserte Tiefensortierung in Lagerhallen.

## Version 0.11.0 · Hahn, Ente und drei neue Gegner

**Testmodus → Hahn & Ente testen → Test starten** lädt eine Hafenmission mit beiden Neuzugängen, ihren aktiven Fähigkeiten und allen drei neuen Gegnertypen. Der Kampagnenspielstand bleibt erhalten.

- Der Hahn hat 10 LP und bewegt sich 5 Felder pro AP. Sein Visier bevorzugt markierte oder gepanzerte Ziele. **Zielanalyse** markiert ein Ziel in bis zu 7 Feldern Entfernung und setzt Rüstung und Chitin für diesen Spielerzug außer Kraft.
- Die Ente hat 12 LP und bewegt sich 4 Felder pro AP. Ihr Instinkt greift bis 4 Felder. **Rauchpause** heilt im selben Radius 3 LP und entfernt Markierungen und Blendung. Beide Fähigkeiten kosten 1 AP und sind mit dem passenden Perk einmal pro Mission über T verfügbar.
- Kakerlaken jagen Verwundete und bremsen mit einem Biss. Marienkäfer setzen nach einem Fausttreffer gegen dasselbe Ziel einen Aufwärtshaken mit Rückstoß. Libellendrohnen markieren, schützen Kameraden oder blenden. Mit I über einem sichtbaren Gegner öffnest du sein Profil.
- Alle drei erscheinen im allgemeinen Zufallspool inklusive Stadtviertel. Die feste Mantis-Begleitung und die Originalbesetzung bei Kartencode 0 bleiben erhalten.
- R1 und R2 senken Waffenschaden pro Treffer um 1 bzw. 2 bis auf mindestens 1. Kakerlaken und Marienkäfer haben von Anfang an R1. Ab dem dritten Einsatz können zusätzliche Panzerplatten hinzukommen. Jede Primärwaffe hat einen neuen Perk mit 2 Durchdringung. Überschüssige Durchdringung wirkt gegen Chitin. Schilde bleiben wirksam.

## Version 0.10.2 · Nahkampf und Darstellung

- Schläger, Katana und Messer erreichen auf gleicher Höhe auch diagonale Nachbarn. An einer Gebäudeecke oder einem Container genügt eine freie Seite. Für einen direkten Angriff fällt kein Bewegungs-AP an. Auch ein Konter kann diagonal auslösen.
- Ausgeschaltete Agenten bleiben auf ihrem Feld liegen. Ein rotes Kreuz über der Figur bedeutet, dass eine Rettung mit J noch möglich ist.
- Die Kamera sortiert beide Geländerseiten anhand der projizierten Kante. Über einem Verwundeten wird das vordere Geländer durchsichtig.

## Version 0.10.1 · Söldnerkampagne

Wähle zu Beginn für jeden der vier Agenten einen Startperk und starte die voreingestellte **Söldnerkampagne**. Die drei klassischen Einsätze bleiben im Auswahlmenü. Die HTML-Datei läuft offline.

- Sechs Einsätze bis Mantis. Startgebiet und Code legen die Route mit Säuberung, Bergung, Kopfgeld und Datendiebstahl fest. Die Wachen werden präziser und robuster. Ab Einsatz vier erhalten einige einen Schild.
- Über **Basis ansehen** öffnest du die Raumansicht im Neonhafen. Klicke auf Funkzentrale, Rekrutierung, Einsatztisch, Lager oder Werkstatt. Escape bringt dich zurück zur Planung. Die Porträts im Einsatzteam öffnen den jeweiligen Agenten.
- **X** öffnet Kisten. Neben Nachschub im Gefecht bekommst du Credits, Bauteile und ein tauschbares Modul. Unter **Beute** lässt sich pro Agent ein Modul anlegen. Ein Wechsel legt das bisherige Modul ins Lager zurück. In der **Werkstatt** verbesserst du Körperpanzerung, Mobilität und Waffen dauerhaft. Für Granatwerfer und Flammenwerfer gibt es zusätzlichen Flächenschaden. **W** zeigt im Kampf die bisher geborgene Beute und den Status aller vier Agenten.
- Jeder Überlebende im Einsatzteam erhält 80 EP pro Sieg und 3 EP pro besiegtem Gegner. Wer eine Kiste öffnet, erhält 12 weitere EP, wer hackt oder rettet, 15. Bei 90, 185, 285 und 400 EP wählst du einen weiteren Perk aus drei Angeboten. Reservisten erhalten keine EP.
- Ein Klick auf ein rotes Gruppenporträt zeigt den Verwundeten auf dem Spielfeld. **J** stellt ihn für 1 AP auf einem angrenzenden Feld wieder auf. Wer so zurückkehrt, setzt genau den nächsten Einsatz aus. Normale Wunden heilen zwischen Einsätzen. Wer erneut fällt oder bei Missionsende noch am Boden liegt, stirbt und verliert seine Ausrüstung. Beachte, dass ein Auftrag mit dem Erfüllen des Ziels sofort endet.
- Vier Aktive, bis zu acht im Kader, 100 zufällige Rufnamen. Nach jedem Sieg stehen drei Kandidaten zur Wahl, bei komplettem Ausfall des Kaders vier. Ein Vertrag kostet 85 Credits. Sind weniger als vier einsatzbereit, ist ein Vorschuss möglich. Spätere Einnahmen tilgen ihn automatisch.
- Automatische Kontrollpunkte sichern den Missionsbeginn und jede Entscheidung im Hauptquartier. Über **Exportieren** kannst du eine JSON-Sicherung anlegen. Eine Niederlage oder der Sieg über Mantis beendet den Durchlauf und löscht den automatischen Spielstand.

## Version 0.9.0 · Modulare Einsatzgebiete und Spezieskräfte

- Die erste Mission spielt im Hafen, in einer Lagerhalle oder im Park. Wähle das Gebiet bei der Rekrutierung oder lass es auslosen. Die zweite Mission kombiniert Fassaden, Innenräume, Fahrzeuge und Plätze entlang der Neon Alley. Mantis bleibt das dritte Ziel.
- Gebiet und Kartencode (1–999999) bestimmen die Anordnung. Ein leeres Feld erzeugt einen neuen Code. Im Testmodus lädt Code 0 die klassische Karte. Frühere HTML-Kontrollpunkte bleiben auf ihrem alten Kartensystem. Die Zufallsfolge ist unabhängig vom Godot-Port.
- Ein Klick auf einen der drei Perks am Porträt wählt den Startperk. Zeige mit der Maus auf ein Feld oder nutze Tab für die Beschreibung. Die ersten beiden Agenten erhalten garantiert eine aktive Spezieskraft zur Wahl. Spätere Angebote bleiben zufällig.
- **T** aktiviert die erlernte Spezieskraft. Bestätige mit einem erneuten Klick oder der Leertaste. Bollwerk und Rudelruf zielen direkt auf die eigene Figur. Jede Kraft kostet 1 AP und steht einmal pro Einsatz bereit.
- Die dynamischen Browserfiguren erhalten neue Haltungen und Effekte. Die Tonspur nutzt die neuen Trefferlaute sowie eigene Klänge für Maschinenpistole und Revolver. Musik startet nach der ersten Eingabe.
- `npm test` prüft unter anderem die acht Kräfte und 200 Karten. `python tests/districts.py` prüft die eigenständige Datei mit Playwright in Chromium und legt Bilder im Ordner `review` ab.

## Version 0.8.1 · Gegner des Syndikats

Öffne im eigenen Zug das Profil eines sichtbaren Gegners mit Rechtsklick, langem Antippen oder **I**. Es zeigt Waffe, Fähigkeiten, Abklingzeit und eine Gegenmaßnahme. Esc schließt es. Die Zielauswahl bleibt erhalten.

| Gegner | Verhalten und Spezialaktion | Gegenmaßnahme |
| --- | --- | --- |
| Fliege | Erreicht erhöhte Positionen ohne Leiter und weicht nach dem Schuss bis zu drei Felder aus. | Rückwege mit Feuerschutz sichern. |
| Wespe | Jagd auf Verletzte. Ein gelber Ring kündigt den Giftstachel für die nächste Gegnerphase an. | Mehr als vier Felder Abstand gewinnen, Rauch legen oder die Wespe betäuben. |
| Panzerbiene | Fängt beim ersten Treffer der Runde zwei Schaden ab und stößt Agenten im geraden Ansturm zurück. Holzkisten zerbrechen dabei. | Versetzt stehen und zuerst mit einer schwächeren Waffe treffen. |
| Spinne | Klettert, vergiftet und legt ein Netz auf bis zu neun Feldern aus. Es stoppt Agenten beim Eintritt und halbiert das Tempo, wenn sie im Netz starten. | Abstand halten oder Netzfelder abbrennen. |
| Laufkäfer | Sprintet ohne AP-Verbrauch und schießt präziser in die Flanke. | Seitliche Wege sichern. |
| Hirschkäfer | Verbessert die Präzision seiner Nachbarn und weist dem Trupp ein Ziel für die laufende Gegnerphase zu. | Sicht der Schützen unterbrechen oder den Kommandanten betäuben. |
| Panzerkäfer | Stellt sich vor Verbündete. Seine Schutzstellung gibt ihm und der Figur direkt hinter ihm nach vorn Volldeckung. | Die Stellung umgehen oder mit Sprengstoff angreifen. |

Die Wachen wägen Deckung, Waffenreichweite, Flanken, Missionsziele, Feuer, sichtbaren Feuerschutz und den Explosionsradius von Fässern und beschädigten Fahrzeugen ab. Nach einem Sichtverlust suchen sie am letzten Kontakt oder im ungefähren Geräuschsektor. Der Kartencode bestimmt auch die Bewaffnung aus einer Auswahl je Art. Manuelle Vorgaben im Testmodus haben Vorrang. Die Kampfphasen von Mantis bleiben erhalten.

Mit `npm test` lassen sich die Regeln der sieben Arten prüfen. `python tests/syndicate.py` prüft die Gegnerprofile im Browser. `python tests/campaign.py` spielt zwei Kampagnen im Probelauf.

## Version 0.8.0 · Erweiterter Kampf und Entwicklung

Jeder Agent hat drei Entwicklungszweige. Seine Spezies, Primärwaffe und Sekundärausrüstung bestimmen, welche Perks zur Wahl stehen. Pro Stufe ziehst du ein Angebot aus jedem Zweig und lernst genau einen der drei Perks. Du kannst einen Zweig konsequent ausbauen oder die drei kombinieren.

| Stufe | Spezies | Primärwaffe | Sekundärausrüstung |
| --- | --- | --- | --- |
| 1 | Instinkt | Waffenbeherrschung | Spezialausbildung |
| 2 | Evolution | Kampftechnik | Modifikation |
| 3 | Anpassung | Spezialisierung | Verbesserte Fähigkeit |
| 4 | Mutation | Meisterschaft | Experimentelle Technik |
| 5 | Apex-Fähigkeit | Ultimative Technik | Ultimative Fähigkeit |

- Jeder der 26 Zweige enthält drei Grundfähigkeiten, zwei weitere ab Stufe 2 bzw. 3 und zwei alternative Abschlussfähigkeiten. Auf Stufe 5 wird eine Abschlussfähigkeit je Zweig ausgelost. Gelernte Perks werden nie erneut gezogen.
- Beim Start wählst du Stufe 1. Im Van folgen nach dem Hafen Stufe 2 und 3, nach der Stadt Stufe 4 und 5. Der zweite Aufstieg im Van vermeidet auch die gerade abgelehnten Angebote. Der Kontrollpunkt merkt sich die Auswahl. W öffnet die Teamansicht. Über „Entwicklung“ siehst du für jeden Agenten alle fünf Stufen und die drei Zweige.
- Beim Direkteinstieg werden die übersprungenen Aufstiege zufällig ergänzt. Auch beim Import alter Spielstände bleiben bisherige Entscheidungen erhalten und fehlende Stufen werden einmalig ergänzt. Im Testmodus lassen sich bis zu fünf der 21 passenden Perks frei kombinieren.

### Aktionen im Teamgefecht

| Aktion | Regel |
| --- | --- |
| Unterdrückungsfeuer (U) | Mit Sturmgewehr, MG oder MP ein sichtbares Ziel wählen und bestätigen. Für 1 AP und eine Munition verliert es im Gegnerzug 1 AP und 30 Prozentpunkte Präzision. Kein direkter Schaden. |
| Konter | Schläger und Katana treffen einmal pro Runde automatisch, wenn ein Feind im Gegnerzug auf ein direkt benachbartes Feld zieht. Ein Hieb, kein Rückstoß. |
| Tür aufbrechen (B) | Direkt an der Tür 1 AP ausgeben. Die Tür wird zerstört, ein direkt dahinter stehender Gegner betäubt. Normales Durchgehen öffnet die Tür weiter ohne gesonderte Aktion. |
| Wiederbeleben (J) | Neben dem roten Kreuz 1 AP ausgeben. Das Feld muss frei sein. Der Agent kehrt mit 4 LP zurück und handelt ab dem nächsten eigenen Zug. Einmal pro Agent und Mission. |

Kritische Primärtreffer verursachen 2 Zusatzschaden. Die Vorschau zeigt die Chance pro Treffer. Kritische Schlägertreffer der Agenten und der Elektroschocker betäuben. Katana und Messer verursachen Blutung für zwei Runden. Armbrust und Spinnen vergiften für drei Runden. Jeder Effekt verursacht zu Beginn der eigenen Seite 1 Schaden pro Runde. Das Sanitätsset entfernt beide Effekte.

Explosionen beseitigen Möbel, Pflanzkübel, Holzkisten, Scheiben und Türen. Fahrzeuge können direkt beschossen werden. Die erste Salve oder Explosion beschädigt den Tank. Die zweite zündet ihn und verursacht 6 Schaden rund um die gesamte Fahrzeugfläche. Kettenreaktionen mit Fässern und weiteren beschädigten Fahrzeugen sind möglich. Pro Explosion mit Folgeexplosionen gilt nur der stärkste Treffer je Figur. Zurück bleibt ein Wrack mit Halbdeckung.

`npm test` erzeugt die Offline-Datei und prüft die Spielregeln. `python tests/advanced.py` prüft die neuen Aktionen und das Laden mitten im Aufstieg. `python tests/campaign.py` spielt zwei Kampagnen im Probelauf.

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

Zum Testen mit dem ersten Agenten das Wiesel per Enterhaken heranziehen und danach mit dem Schläger zurückstoßen. Weitere Browsertests für alle 18 Animationen laufen mit `python tests/gear.py`.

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
