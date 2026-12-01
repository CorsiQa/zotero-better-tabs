# Roadmap Better Tabs

Verbindliche Funktionsliste mit Status, Kategorie (Ort in den Einstellungen) und Standardwert nach der Installation. Sie wird bei jeder Änderung aktualisiert. Stand: 01.12.2026 (siebenundzwanzigste Iteration).

## Rahmen

- Zielversionen: Zotero 10 (getestet mit 10.0.8 unter Windows) und Zotero 11 (in der Beta; jede Funktion nutzt dort Zoteros eigene Funktionen, wo es sie gibt). Zotero 7 bis 9 werden nicht unterstützt (Entscheidung vom 21.11.2026).
- Plattformen: Windows, macOS, Linux.
- Version: wie bei Better Annotations, Semantic Versioning ab 1.0.0-beta.1. Die Version steigt nur auf Anweisung.
- Eine Iteration umfasst einen Funktionsblock (eine Zeile oder eine zusammengehörige Gruppe von Zeilen).
- Status: offen · in Arbeit · im Test (gebaut, wartet auf den Test in Zotero) · fertig · zurückgestellt · verworfen.
- Kategorien sind die Reiter der Einstellungsseite: Tabs, Gruppen, Einblendungen, Allgemein. Funktionen ohne eigene Einstellung stehen unter „–“.
- Aufwand: S bis eine Iteration klein, M eine Iteration, L mehr als eine Iteration. Risiko: Abhängigkeit von Zotero-Interna und technisches Risiko.

## Einstellungsseite (vereinbart am 21.11.2026)

| Reiter | Karten (nach Relevanz) |
|---|---|
| Tabs | Vorschau, Beschriftung, Größe und Form, Anordnung (Ausrichtung und alle Trennlinien), Angepinnte Tabs, Bibliotheks-Tab, Tab-Übersicht (bis zur zweiundzwanzigsten Iteration „Button mit offenen Tabs“, mit Unterabschnitt Liste), Fenster, Lesefortschritt |
| Gruppen | Vorschau, Gruppen (Schalter, Ziehen, Animation, Unterabschnitt Schließen-Button beim Verweilen), Darstellung (Unterabschnitte Symbol, Farben, Anzahl der Tabs), Sammlungen öffnen, Automatisch gruppieren, Gespeicherte Gruppen |
| Einblendungen | Vorschau, Tooltip, Vorschau beim Hovern, Vertikale Tabs, Aufklappen beim Hovern |
| Allgemein | Akzentfarbe, Tastenkürzel, Rückgängig, Tableiste von Better Tabs (Not-Aus), Einstellungen sichern, Einstellungen zurücksetzen |
| Über | Über Better Tabs, Hilfe und Links, Danksagung, Daten und Speicherort |

Gliederung (vereinbart am 24.11.2026, elfte Iteration; als Muster für alle Plugins der Familie im Designsystem „Better for Zotero“, Abschnitt „Settings and controls“):

- Reiter sind Familien von Funktionen. Jede Karte ist eine Funktion; ein Schalter im Kartenkopf schaltet sie ein und aus. Allgemein enthält nur Einstellungen, die zu keiner einzelnen Funktion gehören.
- Jede Einstellung hat genau einen Ort. Zeiten, Grenzen und Pixelwerte stehen in der Karte der Funktion, zu der sie gehören.
- Reihenfolge in einer Karte: Schalter im Kopf, Hauptauswahl, abhängige Optionen, am Ende der Bereich „Erweitert“ mit Feinwerten und seltenen Varianten (auch am Ende eines Unterabschnitts).
- Ebenen: Basis oder Erweitert, festgelegt im SCHEMA (`advanced: true`) und in der Tabelle „Optionen“ unten. Schalter, die eine sichtbare Funktion ein- oder ausschalten, sind immer Basis.
- Basisprofil (vereinbart am 26.11.2026, vierundzwanzigste Iteration): Nach der Installation zeigt der Basismodus eine kuratierte Fassung. Drei Stellschrauben legen sie fest, alle im SCHEMA von `content/core.js`: (1) die Ebene jeder Einstellung (`advanced: true`), (2) für Auswahlen die Varianten, die im Basismodus erscheinen (`basic: [...]`; ein gewählter Wert außerhalb davon bleibt sichtbar), (3) der Schalter jeder Funktionskarte. Eine Funktion, die an sein soll und nur erfahrene Nutzer abschalten sollen, bekommt einen erweiterten Schalter mit Standard an: Im Basismodus ist sie an und ohne Schalter. Die Tabelle „Optionen“ unten ist das Profil zum Prüfen; `scripts/options-table.mjs` erzeugt sie aus dem SCHEMA, ein Test prüft, dass die Tabelle hier mit dem Code übereinstimmt. Änderungen am Profil: Tabelle durchsehen, Abweichungen nennen, dann ändern wir das SCHEMA und erzeugen die Tabelle neu.
- Jede Funktionskarte hat einen Schalter im Kopf (seit der vierundzwanzigsten Iteration auch Tooltip, Aufklappen beim Hovern, Automatisch gruppieren, Fenster, Tab-Übersicht, Tastenkürzel, Rückgängig, Tableiste von Better Tabs). Ausnahme: reine Darstellungskarten ohne eigene Funktion (Beschriftung, Größe und Form, Anordnung, Bibliotheks-Tab, Darstellung, Farben). Ein ausgeschalteter Kartenschalter behält die Werte der Karte.
- Optionen sind positiv formuliert und angehakt, wenn die Sache sichtbar ist („Symbol im Gruppen-Tab“, nicht „… verbergen“). Ob eine Option im Basismodus erscheint, entscheidet ihre Ebene, nicht ihre Richtung.
- Schalter „Erweiterte Einstellungen“ (bis zur dreiundzwanzigsten Iteration „Erweiterte Einstellungen anzeigen“) in der Kopfzeile der Einstellungsseite (seit der dreiundzwanzigsten Iteration, Standard aus). Er ändert nur die Sichtbarkeit, nie Werte. Seit der fünfundzwanzigsten Iteration weist im Basismodus nichts auf erweiterte Einstellungen hin; weicht ein verborgener Wert vom Standard ab, wirkt er weiter, und ein Punkt am Schalter zeigt es. Eine Karte, deren Einstellungen alle erweitert sind, erscheint im Basismodus nicht. Mit eingeschaltetem Schalter tragen erweiterte Einstellungen eine farbige Linie am Rand.

Änderung vom 23.11.2026 (sechste Iteration, abgestimmt): Karten jedes Reiters nach Relevanz geordnet. Der Reiter „Vertikale Tabs“ entfällt, seine Liste steht unter „Gruppen“; das zweistufige Anzeigen angepinnter Gruppen geht im Aufklappen beim Hovern (Karte „Angepinnte Tabs“) auf. Die Karten „Gruppen-Tab eingeklappt“ und „Gruppen-Tab ausgeklappt“ werden zur Karte „Darstellung“. Akzentfarbe und Animationsdauer stehen unter „Erweitert“.

Änderung vom 24.11.2026 (siebte Iteration, auf Wunsch): Die Karte „Liste einer eingeklappten Gruppe“ heißt „Vertikale Tabs“. Die Karte „Bibliotheks-Tab“ steht unter „Organisieren“; der Reiter bekommt dafür die Vorschau. Der Name „Organisieren“ bleibt, weil der Reiter das Finden (Bibliotheks-Tab, Liste der offenen Tabs) und das Ordnen (gespeicherte Gruppen, automatisches Gruppieren) umfasst.

Änderung vom 24.11.2026 (achte Iteration): Die Karte „Vorschau beim Hovern“ wirkt jetzt (H1, H2) und hat statt der drei Größen einen Schieberegler für die Breite mit einem Muster. Die Karte „Gespeicherte Gruppen“ wirkt (S1) und hat die Option „„Gruppe schließen“ speichert die Gruppe“. Sortieren und Filtern stehen nicht in den Einstellungen, sondern neben dem Suchfeld der Liste. Die Karte „Gruppen“ zeigt einen Hinweis mit „Trotzdem animieren“, wenn das System reduzierte Bewegung verlangt.

Änderung vom 24.11.2026 (neunte Iteration, auf Wunsch): Der Reiter „Organisieren“ heißt „Schaltflächen“ und enthält Bibliotheks-Tab, Button mit offenen Tabs und seine Liste. „Gespeicherte Gruppen“ und „Automatisch gruppieren“ stehen unter „Gruppen“. Die Karte „Sammlungen öffnen“ wirkt (A1).

Änderung vom 24.11.2026 (zehnte Iteration, auf Wunsch): Unter „Gruppen“ trennen die Karten „Verhalten“ und „Darstellung“; „Farben“ und „Anzahl der Tabs“ sind Unterabschnitte von „Darstellung“, dazu der neue Unterabschnitt „Symbol“. Zeiten unter „Erweitert“ und unter „Vertikale Tabs“ haben Schieberegler. Die Karte „Button mit offenen Tabs“ wählt zwischen dem Button von Better Tabs und Zoteros Button. Ab dieser Version speichert settings.json nur Werte, die vom Standard abweichen; geänderte Standardwerte erreichen damit alle, die den Wert nicht selbst geändert haben.

Änderung vom 24.11.2026 (elfte Iteration, abgestimmt): neue Gliederung (siehe oben). Der Reiter „Schaltflächen“ entfällt; Bibliotheks-Tab und Button mit offenen Tabs stehen unter „Tabs“. Der neue Reiter „Einblendungen“ fasst Tooltip, Vorschau beim Hovern, Vertikale Tabs und das Aufklappen angepinnter Tabs (bisher Teil der Karte „Angepinnte Tabs“) zusammen. „Erweitert“ heißt „Allgemein“; die Karten „Zeiten und Animation“ und „Grenzen“ entfallen, ihre Werte stehen im Bereich „Erweitert“ ihrer Karte, die Schritte für Rückgängig in der neuen Karte „Rückgängig“. Die Karte „Verhalten“ unter „Gruppen“ heißt „Gruppen“. Die Trennlinien und die Ausrichtung angepinnter Tabs stehen unter „Anordnung“. Die Ebenen in der Tabelle „Optionen“ sind ein Vorschlag und werden mit den Standardwerten abgestimmt (Reiter „Tabs“ am 24.11.: Beschriftung bleibt „Wie in Zotero“; die Linie zwischen angepinnten und übrigen Tabs ist Basis).

Änderung vom 24.11.2026 (dreizehnte Iteration, abgestimmt): W1 löst wie in Firefox aus (Ablegen außerhalb des Fensters oder deutlich unterhalb der Tableiste). W2 unter Zotero 10 als Fenstergruppen: gekoppelte Dokumentfenster liegen übereinander, nur das gewählte ist sichtbar, die übrigen sind ganz ausgeblendet. Mehrere zusammen herausgezogene Tabs bilden mit eingeschalteter Tableiste in Dokumentfenstern eine Fenstergruppe statt einzelner Fenster.

Änderung vom 24.11.2026 (vierzehnte Iteration, auf Wunsch): Der Bibliotheks-Tab springt beim Schmalziehen unter seine kleinste Breite zum Quadrat und als Quadrat beim Breiterziehen zurück zu „Fest“ (T8). Neue erweiterte Funktion O6 in der Karte „Button mit offenen Tabs“: ein Suchfeld, das sich aus dem Button herausziehen lässt.

Änderung vom 25.11.2026 (sechzehnte Iteration, abgestimmt): Der Button mit offenen Tabs öffnet die Liste beim Hovern; ein Klick öffnet das Aktionsmenü (O7). Das Symbol der Tabs ist eine Einstellung mit drei Werten (Eintragsart, Dokument, kein). Neue Einstellung „Symbole“ (Farbe von Bibliothekssymbol und Stapel) in der Karte „Farben“ (bisher „Akzentfarbe“). Das Aufklappen des Bibliotheks-Tabs steht jetzt mit dem der angepinnten Tabs in der Karte „Aufklappen beim Hovern“ unter „Einblendungen“, weil dort alles steht, was beim Hovern erscheint. Neue Standards: Pfad der Sammlung an, Vorschau zusammen mit dem Tooltip an.

Änderung vom 25.11.2026 (siebzehnte Iteration, auf Wunsch): Suchbereich per Klick auf die Lupe (O8, Einstellung in der Karte „Liste der offenen Tabs“). Filter nach Tags von Annotationen und Notizen in einem seitlichen Untermenü (O4). Neue Funktionen S2 Arbeitsbereiche, S3 zuletzt geschlossen und T14 Lesefortschritt (Karte „Beschriftung“). Gespeicherte Gruppen und Arbeitsbereiche stehen in der Liste unter den offenen Tabs. Neue Standardkürzel für Gruppen wechseln und alle ein- bzw. ausklappen (K1). Menüs und Listen scrollen nur, wenn der Platz bis zum Fensterrand nicht reicht.

Die Vorschau (WYSIWYG) zeigt alle visuellen Einstellungen sofort und bewegt sich wie die Tableiste: Ein Klick auf einen Gruppen-Tab klappt die Gruppe mit derselben Animation ein und aus, angepinnte Tabs und Gruppen klappen beim Hovern auf. Jede neue visuelle Funktion erweitert sie.

Änderung vom 25.11.2026 (achtzehnte Iteration, abgestimmt): Der Lesefortschritt (T14) ist eine erweiterte Funktion mit eigener Karte „Lesefortschritt“ unter „Tabs“, standardmäßig aus. Neuer Schalter „Anpinnen beim Hovern über das Symbol“ in der Karte „Angepinnte Tabs“ (Standard an), die Wartezeit bis zum Schließen-Button steht im Bereich „Erweitert“. Rückgängig hat das Standardkürzel Strg/Cmd+Z.

Änderung vom 26.11.2026 (zwanzigste Iteration, abgestimmt): Der Pin-Button beim Hovern (P4) entfällt. An seiner Stelle erscheint nach einer Verweilzeit (Standard 3 s) nur noch Zoteros Schließen-Button, mit Rückfrage vor dem Schließen (Standard an). Die Einstellungen stehen im neuen Unterabschnitt „Schließen-Button beim Verweilen“ der Karte „Gruppen“ statt in „Angepinnte Tabs“. Das Symbol im Gruppen-Tab hat denselben Abstand zum Rand wie in Tabs.

Änderung vom 26.11.2026 (einundzwanzigste Iteration, auf Wunsch): Der Button mit offenen Tabs ist zweigeteilt (Stapel | Zahl mit Pfeil, getrennt durch eine Linie). Ein Klick auf die Zahl öffnet die Liste, ein Klick auf den Stapel das Aktionsmenü (O7); Hovern öffnet nichts mehr. Button und herausgezogenes Suchfeld haben immer das Aussehen des gewählten Bibliotheks-Tabs; Klick, Cursor im Feld und offene Liste ändern daran nichts. Die Lupe zeigt beim Hovern wieder einen grauen Kasten mit gleichem Abstand zu allen Rändern (O8). Die Liste aus dem Suchfeld zeigt neben dem Filter beide Teile des Buttons; ihre kleinste Breite enthält sie.

Änderung vom 26.11.2026 (zweiundzwanzigste Iteration, auf Wunsch): Die Karte „Button mit offenen Tabs“ heißt „Tab-Übersicht“. Der Button der Tab-Übersicht ist flach in der Farbe von Zoteros Buttons und bekommt erst beim Hovern den Schatten; seine beiden Teile haben den grauen Kasten in der Größe der Werkzeuge der Liste (26 px), getrennt durch eine Linie über die ganze Höhe. In der Liste aus dem Suchfeld stehen die beiden Teile ohne Linie. Der graue Kasten der Lupe erscheint nur über der Lupe. Suchfeld und Suchfeld der Liste sind nie schmaler als ihr Platzhalter „Beschriftung der Tabs“ (kleinste Breite des Suchfelds 170 px). Strg/Cmd+Z wirkt auch im Reader; unter Zotero 11 stehen die Schritte in Zoteros Rückgängig-Verlauf (Bearbeiten → Rückgängig). „Zuletzt geschlossen“ zeigt die Einträge mit Beschriftung und Symbol ihrer Tabs, mit Tooltip und Vorschau. Neue Standardwerte: Schließen-Button nach 1000 ms (bisher 3000 ms), Animationen 120 ms (bisher 160 ms), Anzahl der Tabs beim Aufklappen aus. Die Vorschau der Einstellungen wird verkleinert (bis 70 %), damit nichts überlagert, und nennt zu jedem Element alle Karten, die es ändern, mit Reiter und Unterabschnitt.

Änderung vom 26.11.2026 (dreiundzwanzigste Iteration, auf Wunsch): Leisten links und unten sowie die durchgehende Linie liegen außerhalb des Tabs und folgen seinen Rundungen; Leiste links am Gruppen-Tab und durchgehende Linie bilden zusammen eine Linie in L-Form. Neuer grauer Rahmen um die Tabs (T15). Die Wahl des Gruppensymbols ist erweitert. Neu: Schalter „Erweiterte Einstellungen anzeigen“, eine gemeinsame Vorschau in allen Reitern, Größe des Einstellungsfensters (F6), „Einstellungen…“ im Aktionsmenü und Einträge in Zoteros Menü „Ansicht“ (O9), scrollbare Vorschau (H3).

Änderung vom 26.11.2026 (vierundzwanzigste Iteration, abgestimmt): Die L-Form aus Leiste links und durchgehender Linie entfällt; jede Kennzeichnung sieht in Kombination aus wie allein. Jede Funktionskarte hat einen Schalter (siehe oben). Basisprofil mit Varianten im Basismodus (siehe oben). Lesefortschritt mit Dicke, Farbe Grau und richtiger Messung im horizontalen und seitenweisen Lesemodus (T14). „Grauer Rahmen um die Tabs“ heißt „Tabs umranden“, Breite und Deckkraft mit Schiebereglern (T15). Strg/Cmd+Z öffnet auch einzeln geschlossene Tabs wieder (K1). Bezeichnungen aller Einstellungen überarbeitet (kurz, ohne „anzeigen“, „Sichtbarer“, „Mit“).

Änderung vom 30.11.2026 (fünfundzwanzigste Iteration, abgestimmt): Standard der Gruppen ist „Helle Füllung“ für den Gruppen-Tab und „Durchgehende Linie“ für die Tabs. Die durchgehende Linie liegt unter den Tabs, Kante und Schatten des ausgewählten Tabs darüber; „Rahmen außen“ ist ein eigener Ring über allen Tabs. Neue Option „Schatten des ausgewählten Tabs“ (T15). „Textgröße“ heißt „Größe der Tableiste“ (T9). Neue Karte „Angepinnte Gruppen“ unter Gruppen (P2). „Anzahl der Tabs“ ist eine Auswahl Aus / Nach dem Namen / Plakette, Standard aus; „Anzahl beim Aufklappen“ ist Basis. Akzentfarbe mit Zotero-Blau als Standard, Symbole folgen ihr (T13). Ein-/Aus-Button in der Tableiste, Abstand zwischen Gruppen standardmäßig aus; Schließen-Button nach 2 s. Buttons der Tab-Übersicht in der Farbe der Tableiste, grau beim Hovern, weiß bei offener Liste oder offenem Menü. Basismodus ohne Hinweise auf erweiterte Einstellungen (Punkt am Schalter, wenn verborgene Werte abweichen); erweiterte Einstellungen mit farbiger Linie am Rand. Reiter der Einstellungen bleiben mit der Vorschau oben stehen; Fenster mit drei Vierteln der Bildschirmhöhe; Klick in der Vorschau: Tab → Beschriftung, Gruppen-Tab → Darstellung, angepinnte Gruppe → Angepinnte Gruppen. Scrollbare Vorschau mit ganzen Seiten in voller Breite, Start am eigenen Ausschnitt (H3).

Änderung vom 01.12.2026 (sechsundzwanzigste Iteration, abgestimmt): Einzeln gezeigter Tab einer eingeklappten Gruppe neben dem Gruppen-Tab ohne Aufklappen (G4, Standard an); seine Kennzeichnung und die des offenen Tabs angepinnter Gruppen wählbar, Standard wie die Tabs der Gruppe. Hervorhebung angepinnter Gruppen wählbar, Standard Ring (P2). Gruppen dürfen keinen Namen haben: Gruppen-Tab quadratisch mit Gruppensymbol oder nur Kennzeichnung (bei Keine oder Farbiger Text ein Rahmen), in Listen „Unbenannte Gruppe“. Aufgeklappte angepinnte Tabs und Gruppen behalten ihre Farbe. Tastenkürzel folgen dem Tastaturlayout (Buchstaben über die Taste, nicht ihre Position).

Änderung vom 01.12.2026 (siebenundzwanzigste Iteration, abgestimmt): Stärke der Kennzeichnungen in fünf Stufen von 1 bis 3 px, alle Formen gleich dick, Standard 2 px (D3). Der ausgewählte Tab einer angepinnten Gruppe steht direkt neben ihr im Bereich der angepinnten Tabs, nicht zwischen den übrigen Tabs; Kennzeichnungen über die ganze Gruppe werden dort zur entsprechenden Kennzeichnung des Tabs (durchgehende Linie → Leiste unten, Rahmen um die Gruppe → Rahmen, Füllungen → helle Füllung). Hervorhebung angepinnter Gruppen mit Stärke und Farbe der Kennzeichnungen (Ring wie Rahmen außen, Leiste wie Leiste unten). Gruppensymbol beim Aufklappen angepinnter Gruppen in der Farbe des Symbols im Quadrat. Neue Standards: Gespeicherte Gruppen aus, Vorschau beim Hovern an mit 360 × 180 px, Schließen-Button nach 1 s.

## Optionen: Standardwert und Ebene

Alle Einstellungen in der Reihenfolge der Einstellungsseite. Die Tabelle erzeugt `node scripts/options-table.mjs` aus dem SCHEMA (content/core.js) und den Karten (content/prefs-pages.js); nach jeder Änderung neu erzeugen. „Schalter der Karte“ ist der Schalter im Kartenkopf. Ebene Basis: immer sichtbar; Erweitert: im Bereich „Erweitert“ der Karte, später nur mit „Erweiterte Einstellungen anzeigen“.

| Reiter | Karte | Option | Schlüssel | Standard | Ebene | Varianten im Basismodus |
|---|---|---|---|---|---|---|
| Tabs | Beschriftung | Beschriftung | titleFormat | Wie in Zotero | Basis | alle |
| Tabs | Beschriftung | Bausteine | titleParts | Jahr, Titel | Basis | – |
| Tabs | Beschriftung | Trennzeichen | titleSeparator | · | Erweitert | alle |
| Tabs | Beschriftung | Autoren | citationLength | Kurz | Basis | alle |
| Tabs | Beschriftung | Symbol | tabIcon | Eintragsart | Basis | alle |
| Tabs | Lesefortschritt | Schalter der Karte | readingProgress | aus | Erweitert | – |
| Tabs | Lesefortschritt | Darstellung | progressStyle | Leiste | Erweitert | alle |
| Tabs | Lesefortschritt | Einfärben | progressFill | Fortschritt | Erweitert | alle |
| Tabs | Lesefortschritt | Position | progressPosition | Oben | Erweitert | alle |
| Tabs | Lesefortschritt | Stärke | progressThickness | 2 | Erweitert | – |
| Tabs | Lesefortschritt | Hintergrundlinie | progressTrack | an | Erweitert | – |
| Tabs | Lesefortschritt | Farbe | progressColorMode | Akzentfarbe | Erweitert | alle |
| Tabs | Lesefortschritt | Eigene Farbe | progressColor | #027b6f | Erweitert | – |
| Tabs | Lesefortschritt | Deckkraft | progressOpacity | 100 % | Erweitert | – |
| Tabs | Lesefortschritt | Mindestgröße | progressMinSize | 6 px | Erweitert | – |
| Tabs | Größe und Form | Größe der Tableiste | tabTextSize | Normal | Basis | alle |
| Tabs | Größe und Form | Breite der Tabs (min.) | tabMinWidth | 100 px | Basis | – |
| Tabs | Größe und Form | Breite der Tabs (max.) | tabMaxWidth | 200 px | Basis | – |
| Tabs | Größe und Form | Zweizeilig | twoLines | aus | Basis | – |
| Tabs | Größe und Form | Tabs umranden | tabFrame | aus | Basis | – |
| Tabs | Größe und Form | Breite | tabFrameWidth | 1 | Erweitert | – |
| Tabs | Größe und Form | Deckkraft | tabFrameStrength | 10 % | Erweitert | – |
| Tabs | Größe und Form | Schatten des ausgewählten Tabs | selectedShadow | an | Basis | – |
| Tabs | Anordnung | Tabs | tabAlign | Links | Basis | alle |
| Tabs | Anordnung | Position | pinAlign | Links | Erweitert | alle |
| Tabs | Anordnung | Trennlinie nach dem Bibliotheks-Tab | separatorLibrary | aus | Erweitert | – |
| Tabs | Anordnung | Trennlinie zwischen Bibliotheks-Tab und angepinnten Tabs | separatorLibPinned | aus | Erweitert | – |
| Tabs | Anordnung | Trennlinie nach den angepinnten Tabs | separatorPinned | an | Basis | – |
| Tabs | Angepinnte Tabs | Schalter der Karte | pinEnabled | an | Basis | – |
| Tabs | Bibliotheks-Tab | Darstellung | libMode | Tab | Basis | alle |
| Tabs | Bibliotheks-Tab | Breite | libWidthMode | Flexibel | Erweitert | alle |
| Tabs | Bibliotheks-Tab | Breite | libWidth | 180 px | Erweitert | – |
| Tabs | Bibliotheks-Tab | Pfad der Sammlung | libPath | an | Basis | – |
| Tabs | Tab-Übersicht | Schalter der Karte | overviewEnabled | an | Basis | – |
| Tabs | Tab-Übersicht | Position | overviewPosition | Rechts | Basis | alle |
| Tabs | Tab-Übersicht | Breite | overviewWidth | 380 px | Erweitert | – |
| Tabs | Tab-Übersicht | Suchfeld herausziehbar | overviewSearch | aus | Basis | – |
| Tabs | Tab-Übersicht | Suchfeld herausgezogen | overviewSearchOpen | an | Erweitert | – |
| Tabs | Tab-Übersicht | Breite des Suchfelds | overviewSearchWidth | 180 px | Erweitert | – |
| Tabs | Tab-Übersicht | Breite der Liste aus dem Suchfeld (Ziehen am Rand; 0 = kleinste) | overviewInlineWidth | 0 | Erweitert | – |
| Tabs | Tab-Übersicht | Suchen in | searchScope | Beschriftung der Tabs | Basis | alle |
| Tabs | Tab-Übersicht | Nach Lesezeit sortieren und filtern | sortReading | aus | Erweitert | – |
| Tabs | Tab-Übersicht | Nach Ranking sortieren und filtern | sortRanking | aus | Erweitert | – |
| Tabs | Fenster | Schalter der Karte | windowsEnabled | aus | Basis | – |
| Tabs | Fenster | Herausziehen öffnet ein Fenster | windowTearOff | an | Basis | – |
| Tabs | Fenster | Tableiste in Dokumentfenstern | windowTabBar | an | Basis | – |
| Gruppen | Angepinnte Gruppen | Zeigt | pinnedGroupShape | Symbol | Basis | alle |
| Gruppen | Angepinnte Gruppen | Symbol | pinGroupIcon | Gruppensymbol | Erweitert | alle |
| Gruppen | Angepinnte Gruppen | Hervorhebung bei offenem Tab | pinActiveMark | Ring | Basis | alle |
| Gruppen | Gruppen | Schalter der Karte | groupsEnabled | an | Basis | – |
| Gruppen | Gruppen | Einblenden | dwellClose | an | Basis | – |
| Gruppen | Gruppen | Verzögerung | dwellCloseDelay | 1000 ms | Basis | – |
| Gruppen | Gruppen | Rückfrage | dwellCloseConfirm | an | Basis | – |
| Gruppen | Gruppen | Gruppieren durch Ziehen | dragToGroup | an | Basis | – |
| Gruppen | Gruppen | Wartezeit beim Ziehen | dragDwell | 300 ms | Erweitert | – |
| Gruppen | Gruppen | Animationen | animations | an | Basis | – |
| Gruppen | Gruppen | Dauer der Animationen | animationDuration | 120 ms | Erweitert | – |
| Gruppen | Gruppen | Trotzdem animieren | ignoreReducedMotion | aus | Basis | – |
| Gruppen | Darstellung | Gruppen-Tab | headStyle | Helle Füllung | Basis | Keine, Punkt, Leiste links, Leiste unten, Rahmen innen, Helle Füllung, Füllung |
| Gruppen | Darstellung | Tabs der Gruppe | memberStyle | Durchgehende Linie | Basis | Keine, Punkt, Leiste links, Leiste unten, Durchgehende Linie, Rahmen innen, Helle Füllung |
| Gruppen | Darstellung | Eingeklappt anders darstellen | headCollapsedDiffers | aus | Erweitert | – |
| Gruppen | Darstellung | Gruppen-Tab eingeklappt | headStyleCollapsed | Füllung | Erweitert | alle |
| Gruppen | Darstellung | Stärke | markSize | 3 | Erweitert | – |
| Gruppen | Darstellung | Deckkraft | markOpacity | 100 % | Erweitert | – |
| Gruppen | Darstellung | Abstand zwischen Gruppen | groupSpacing | aus | Erweitert | – |
| Gruppen | Darstellung | Symbol | groupIcon | Stapel | Erweitert | alle |
| Gruppen | Darstellung | Symbol im Gruppen-Tab | groupHeadIcon | an | Erweitert | – |
| Gruppen | Darstellung | Palette | groupPalette | Better Tabs | Basis | – |
| Gruppen | Darstellung | Palette „Eigene“ | customPalette | leer | Basis | – |
| Gruppen | Darstellung | Anzeige | groupCount | Aus | Basis | alle |
| Gruppen | Gruppen | Tab einer eingeklappten Gruppe daneben zeigen | guestTab | an | Basis | – |
| Gruppen | Darstellung | Kennzeichnung | guestStyle | Wie die Gruppe | Basis | alle |
| Gruppen | Sammlungen öffnen | Schalter der Karte | collectionMenu | an | Basis | – |
| Gruppen | Sammlungen öffnen | Untersammlungen einbeziehen | collectionSubcollections | aus | Basis | – |
| Gruppen | Sammlungen öffnen | Nachfragen ab | collectionOpenLimit | 20 | Erweitert | – |
| Gruppen | Automatisch gruppieren | Schalter der Karte | autoGroupEnabled | aus | Basis | – |
| Gruppen | Automatisch gruppieren | Gruppieren nach | autoGroup | Sammlung | Basis | Sammlung, Untersammlung, Gewählte Tags |
| Gruppen | Automatisch gruppieren | Tags | autoGroupTags | leer | Basis | – |
| Gruppen | Gespeicherte Gruppen | Schalter der Karte | savedGroupsEnabled | aus | Basis | – |
| Gruppen | Gespeicherte Gruppen | Beim Schließen speichern | saveOnClose | an | Basis | – |
| Einblendungen | Tooltip | Schalter der Karte | tooltipEnabled | an | Basis | – |
| Einblendungen | Tooltip | Anzeige | instantTooltip | Better Tabs | Basis | – |
| Einblendungen | Tooltip | Zeile 1 (fett) | tooltipLine1 | Titel | Basis | – |
| Einblendungen | Tooltip | Zeile 2 | tooltipLine2 | Autoren, Jahr, Publikation | Basis | – |
| Einblendungen | Tooltip | Verzögerung | tooltipDelay | 0 ms | Erweitert | – |
| Einblendungen | Tooltip | Mit dem Tooltip zeigen | previewWithTooltip | an | Erweitert | – |
| Einblendungen | Tooltip | Autoren | tooltipAuthors | Lang | Erweitert | alle |
| Einblendungen | Vorschau beim Hovern | Schalter der Karte | hoverPreview | an | Basis | – |
| Einblendungen | Vorschau beim Hovern | Größe | hoverPreviewSize | Ausschnitt | Basis | alle |
| Einblendungen | Vorschau beim Hovern | Breite (Ausschnitt) | hoverPreviewWidth | 360 px | Erweitert | – |
| Einblendungen | Vorschau beim Hovern | Höhe (Ausschnitt) | hoverPreviewHeight | 180 px | Erweitert | – |
| Einblendungen | Vorschau beim Hovern | Breite (ganze Seite) | hoverPreviewPageWidth | 260 px | Erweitert | – |
| Einblendungen | Vorschau beim Hovern | Verzögerung | hoverPreviewDelay | 400 ms | Erweitert | – |
| Einblendungen | Vorschau beim Hovern | Im Dokument scrollen | hoverPreviewScroll | aus | Basis | – |
| Einblendungen | Vorschau beim Hovern | Seitenzahl | hoverPreviewPageNumber | an | Erweitert | – |
| Einblendungen | Vertikale Tabs | Schalter der Karte | popoutEnabled | an | Basis | – |
| Einblendungen | Vertikale Tabs | Größe | popoutSize | Normal | Basis | alle |
| Einblendungen | Vertikale Tabs | Verzögerung | popoutDelay | 400 ms | Erweitert | – |
| Einblendungen | Vertikale Tabs | Breite | popoutWidthMode | Passend | Erweitert | alle |
| Einblendungen | Vertikale Tabs | Feste Breite | popoutWidth | 280 px | Erweitert | – |
| Einblendungen | Vertikale Tabs | Viele Tabs | popoutOverflow | Scrollen | Erweitert | alle |
| Einblendungen | Vertikale Tabs | Tooltips in der Liste | popoutTooltip | an | Erweitert | – |
| Einblendungen | Aufklappen beim Hovern | Schalter der Karte | unfoldEnabled | an | Basis | – |
| Einblendungen | Aufklappen beim Hovern | Bibliotheks-Tab als Quadrat | libHoverExpand | an | Basis | – |
| Einblendungen | Aufklappen beim Hovern | Aufklappen | libUnfold | Verschieben | Erweitert | alle |
| Einblendungen | Aufklappen beim Hovern | Angepinnte Tabs und Gruppen | pinHoverExpand | an | Basis | – |
| Einblendungen | Aufklappen beim Hovern | Aufklappen | pinUnfold | Verschieben | Erweitert | alle |
| Einblendungen | Aufklappen beim Hovern | Anzahl beim Aufklappen | pinUnfoldCount | aus | Basis | – |
| Einblendungen | Aufklappen beim Hovern | Verzögerung | pinnedNameDelay | 250 ms | Erweitert | – |
| Allgemein | Farben | Akzentfarbe | accentMode | Zotero-Blau | Basis | alle |
| Allgemein | Farben | Eigene Farbe | accentColor | #027b6f | Basis | – |
| Allgemein | Farben | Symbole | iconColor | Akzentfarbe | Erweitert | alle |
| Allgemein | Farben | Farbe der Symbole | iconColorCustom | #027b6f | Erweitert | – |
| Allgemein | Tastenkürzel | Schalter der Karte | shortcutsEnabled | an | Basis | – |
| Allgemein | Rückgängig | Schalter der Karte | undoEnabled | an | Basis | – |
| Allgemein | Tastenkürzel | Tastenkürzel | shortcuts | siehe K1 | Basis | – |
| Allgemein | Rückgängig | Schritte | undoSteps | 30 | Erweitert | – |
| Allgemein | Tableiste von Better Tabs | Schalter der Karte | customTabBar | an | Basis | – |
| Allgemein | Tableiste von Better Tabs | Ein-/Aus-Button in der Tableiste | emergencyButton | aus | Basis | – |

## Phase 0 – Fundament

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| F1 | Grundgerüst: manifest, bootstrap, core, Store (settings.json), Übersetzungen en/de, design-tokens.js, Einstellungsseite mit allen Reitern und Vorschau, Konfliktwarnung, Build- und Release-Skripte | – | – | – | M | niedrig | fertig |
| F2 | Kapselung tabs-api.js: Zotero_Tabs, Tab-Ereignisse, Erkennung der Funktionen von Zotero 10 und 11 (natives Anpinnen, Herausziehen, mehrere Hauptfenster), MenuManager, Sammlungsauswahl im Plural | – | – | F1 | M | mittel | im Test |
| F3 | Eigene Tableiste im Aussehen von Zotero: Auswählen, Schließen, Mittelklick, Zoteros Kontextmenü, Scrollen, Umsortieren per Ziehen, Tastatur und Fokus, Vorlese-Symbol. Not-Aus als eigener Button am äußersten Rand der eigenen Tableiste; die Wahl bleibt nach einem Neustart erhalten, zurück über Allgemein (der Button in Zoteros Werkzeugleiste ist seit 22.11. entfernt); wird zum Release gegebenenfalls entfernt | Allgemein | an; Ein-/Aus-Button aus | F2 | L | hoch | im Test |
| F4 | Datenmodell und Speicherung (groups.json): Gruppen und Pins an Bibliothek und Item-Schlüssel gebunden. Tableiste und alle Gruppen sind nach einem Neustart genau wie vorher. Rückgängig für alle Aktionen an Gruppen und Pins von Beginn an | Allgemein (Rückgängig) | 30 Schritte | F1 | M | mittel | im Test |
| F6 | Einstellungsfenster: Zoteros Einstellungsfenster öffnet sich mit Better Tabs so breit, dass die Seite ihre volle Breite hat, und mindestens zwei Drittel des Bildschirms hoch (nie kleiner als zuvor, innerhalb des Bildschirms, nicht bei maximiertem Fenster). Alle Reiter zeigen dieselbe Vorschau mit demselben Zustand | – | – | F1 | S | niedrig | im Test |
| F5 | Automatische Tests. Ausbaustufe 1: Node-Tests ohne Zotero für Store (Prüfung, Migration, nur geänderte Werte), Datenmodell der Gruppen, Rückgängig, Beschriftungen, Suche und Tastenkürzel; Tests in einem echten Zotero (zotero-plugin-scaffold, Mocha, Chai) für Tableiste im Hauptfenster (Dokumente öffnen, gruppieren, ein- und ausklappen, anpinnen, schließen), Rückgängig, Kürzel, Beschriftungen und Suche mit Prüfung von DOM, groups.json und settings.json. Ausbaustufe 2 (26.11.): Ziehen in der Tableiste (umsortieren, in und aus Gruppen, Gruppieren durch Verweilen, ganze Gruppen, markierte Tabs, anpinnen und lösen) und Dokumentfenster (Zotero 10: Tableiste, Fenstergruppen, Wechseln, Schließen, Zurückziehen ins Hauptfenster; Zotero 11: zweites Hauptfenster). GitHub Actions: Linux bei jedem Push mit Zotero 10 (Release) und Beta (Zotero 11), Windows wöchentlich und von Hand. Nur Entwicklungswerkzeuge, nicht in der .xpi | – | – | F1–F4 | M | mittel | fertig |

## Phase 1 – Allgemeine Tab-Einstellungen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| T1 | Beschriftung: wie in Zotero, Bausteine (Autoren, Jahr, Titel, Kurztitel, Publikation) in wählbarer Reihenfolge mit Trennzeichen, oder narrative Zitation nach APA 7 (kurz: „et al.“ ab drei Autoren; lang: alle Autoren; Baustein heißt „Autoren und Jahr“). Trennzeichen „·“ fett. Gilt nur für die Tableiste und die vertikale Liste | Tabs | wie in Zotero (Bausteine: Jahr, Titel) | F3 | M | niedrig | im Test |
| T2 | Breite der Tabs: ein Schieberegler mit zwei Griffen für Mindest- und Höchstbreite (Regler 60–300 px), Werte in den Feldern 40–600 px | Tabs | 100 / 200 px | F3 | S | niedrig | im Test |
| T3 | Symbol der Tabs (Karte Beschriftung), eine Einstellung mit drei Werten: Eintragsart des übergeordneten Eintrags (ohne ihn der Dateityp), Dokument (Dateityp: PDF, EPUB, Schnappschuss) oder keins; gilt in Tableiste, vertikaler Liste, Liste der offenen Tabs und Dokumentfenstern; Größe des Symbols folgt der Textgröße. Ersetzt die Schalter „Symbol anzeigen“ und „Symbol der Eintragsart“ (alte Werte werden übernommen) | Tabs | Eintragsart | F3 | S | niedrig | im Test |
| T4 | Zweizeiliger Text, etwas kleinere Schrift | Tabs | aus | F3 | S | mittel | im Test |
| T5 | Lauftext (beim Hovern oder immer) | Tabs | – | F3 | S | niedrig | entfällt (22.11., ersetzt durch T10) |
| T6 | Tableiste links- oder rechtsbündig (Bibliotheks-Tab bleibt links) | Tabs | links | F3 | S | niedrig | im Test |
| T7 | Trennlinie zwischen Bibliothek und Dokument-Tabs | Tabs | aus | F3 | S | niedrig | im Test |
| T8 | Bibliotheks-Tab: Breite flexibel (so viel von der Beschriftung, wie Platz ist, ohne dass die Dokument-Tabs scrollen müssen; gemessen nach jedem Layout), fest (Wert in px) oder passend (immer die ganze Beschriftung); Symbol wie in Zoteros Tableiste; Pfad der Sammlung wie ein Dateipfad (Bibliothek › Sammlung › Untersammlung) mit eigenem, größerem Bereich; alternativ quadratischer Button ohne Beschriftung, der sich beim Hovern kurz vergrößert und den Pfad zeigt. Gleiche Höhe wie die Tabs bei jeder Textgröße Aufklappen des Quadrats unter „Einblendungen“ → „Aufklappen beim Hovern“, es zeigt immer den ganzen Pfad (bis zum Fensterrand); Symbol in der Farbe der Einstellung „Symbole“ (Zotero-Blau, Tab Teal, grau); Breite auch per Ziehen am rechten Rand (stellt „Fest“ ein; kleinste Breite beim Ziehen Tabhöhe + 24 px, darunter springt der Tab zum Quadrat; ein Quadrat springt beim Breiterziehen zurück zu „Fest“); als Quadrat beim Hovern Nachbarn verschieben oder überlagern | Tabs | Tab; flexibel (mindestens 90 px, mit Pfad 140 px); Pfad aus; Quadrat vergrößert sich beim Hovern | F3 | S | niedrig | im Test |
| T9 | Größe der Tableiste (bis zur vierundzwanzigsten Iteration „Textgröße“): Schrift, Höhe der Tabs und Größe der Buttons zusammen, klein, normal, groß (Karte Größe und Form) | Tabs | normal | F3 | S | niedrig | im Test |
| T10 | Tooltip eines Tabs: eigener Tooltip mit einstellbarer Verzögerung (0–500 ms), Vorschau standardmäßig gleichzeitig (Tooltip sofort mit einem Rahmen in der Größe der Vorschau, das Bild blendet sich ein, sobald es fertig ist; liegt es im Speicher, kommt es gleich mit) (wie die Labels in Better Annotations) oder der von Zotero; zwei Zeilen mit je eigenen Bausteinen (Autoren, Jahr, Titel, Kurztitel, Publikation, Zitation), Autoren kurz oder lang; gilt für beide Tooltips | Einblendungen | Better Tabs; Zeile 1 Titel, Zeile 2 Autoren · Jahr · Publikation; Autoren lang | F3 | S | niedrig | im Test |
| T11 | Weiches Scrollen der Tableiste mit Mausrad und Pfeilen | – | – | F3 | S | niedrig | im Test |
| T12 | Mehrfachauswahl: Strg/Cmd+Klick markiert einzelne Tabs (der ausgewählte gehört dazu), Umschalt+Klick einen Bereich, Klick ohne Taste oder Esc hebt auf. Markierte Tabs werden zusammen verschoben, gruppiert und geschlossen | – | – | F3 | M | mittel | im Test |
| T14 | Lesefortschritt (erweiterte Funktion, eigene Karte): Leiste ab dem Anfang, Punkt an der Lesestelle (2 px größer als die Linie, die Linie bleibt an ihrem Platz), Ausschnitt als Abschnitt der Linie (Länge nach dem sichtbaren Anteil des Dokuments) oder Einfärben des ganzen Tabs (Fortschritt oder Ausschnitt). Linien mit runden Enden oben oder unten im Tab, Dicke 1–3 px, Hintergrundlinie abschaltbar; Farbe Akzentfarbe, Grau (Zoteros Hover-Farbe, beim Hovern unsichtbar) oder eigene (Farbwähler); Deckkraft 10–100 %; Mindestgröße 2–40 px, damit lange Dokumente sichtbar bleiben. Quellen: PDF Scrollposition im Reader (vertikal, horizontal, umbrochen; seitenweise und ohne Scrollen nach Seite), sonst zuletzt gelesene Seite; Schnappschuss Scrollposition; EPUB ohne Anzeige. Auch in der vertikalen Liste und in der Vorschau der Einstellungen; aktualisiert alle 3 s | Tabs (Lesefortschritt) | aus; Leiste; oben; 2 px; Hintergrundlinie an; Akzentfarbe; 100 %; 6 px | F3 | S | mittel | im Test |
| T15 | Tabs umranden (bis zur dreiundzwanzigsten Iteration „Grauer Rahmen um die Tabs“; auch Gruppen-Tabs) in Zoteros Hover-Farbe eines Tabs; Breite 1–3 px und Deckkraft 5–100 % mit Schiebereglern, erweitert. Kennzeichnungen, die den Rand selbst nutzen (Rahmen innen und außen, Schein, Füllungen, zusammenhängende Tabs, ausgewählter Tab in der Gruppenfarbe, Rahmen und Füllung durchgehend), ersetzen ihn | Tabs (Form) | aus; 1 px; 10 % | D1 | S | niedrig | im Test |
| T13 | Akzentfarbe für Hervorhebungen außerhalb von Gruppen (markierte Tabs mit Umriss am äußeren Rand, Linie und Ziel beim Ziehen): Zotero-Blau, Tab Teal, Grau oder eigene Farbe aus dem Farbwähler des Plugins; färbt auch den Lesefortschritt. Bibliothekssymbol und Stapel folgen ihr oder haben eine eigene Farbe (Akzentfarbe, Zotero-Blau, Tab Teal, Grau, Eigene; erweitert) | Allgemein (Farben) | Akzentfarbe Zotero-Blau; Symbole wie Akzentfarbe | F3 | S | niedrig | im Test |

## Phase 2 – Gruppen (Kern)

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| G1 | Gruppen: Tab-Kontextmenü (Neue Gruppe, Zu Gruppe hinzufügen ▸, Aus Gruppe entfernen), Gruppen-Tab mit Name und Farbe, Breite nach Name, Ein-/Ausklappen per Klick, Tabzahl auf dem Gruppen-Tab (nach dem Namen oder als Plakette; die Plakette wächst nach innen und unten, bei zwei Ziffern in der Mitte, und bleibt beim Aufklappen angepinnter Gruppen sichtbar, die Zahl erscheint dann nicht zusätzlich im Namen). Kontextmenü des Gruppen-Tabs vorerst als einfaches Menü (Ein-/Ausklappen, Umbenennen, Farbe, Gruppe auflösen, Gruppe schließen, Rückgängig). Mitglieder stehen immer zusammen | Gruppen | an; Tabzahl an, nach dem Namen | F3, F4 | L | mittel | im Test |
| G2 | Gruppenmenü wie der Gruppen-Editor von Chrome: Rechtsklick auf den Gruppen-Tab macht dessen Namen zum Textfeld; schließt bei jeder Aktion außerhalb: Klick in Tableiste, Titelleiste oder Menüleiste (solange das Panel offen ist, nimmt der Fensterrahmen keine Klicks an), Öffnen eines anderen Menüs, Fokus in Reader oder anderem Fenster; darunter ein Panel exakt im Stil von Zoteros Kontextmenüs (menu-style.js, gemessen an Zotero 10 unter Windows 11: Hintergrund #ededed, Zeilen 21 px, dünnes Häkchen, Trenner #dbdbdb) mit Farbreihe (8 Farben der Palette als abgerundete Quadrate mit Häkchen, Quadrat mit Verlauf und „+“ für eine eigene Farbe; im Farbwähler darunter Palette und zuletzt verwendete Farben) und den Aktionen Ein-/Ausklappen, Gruppe auflösen, Gruppe schließen, Als Sammlung speichern, Rückgängig. Öffnet sich auch beim Anlegen einer Gruppe | Gruppen | Palette „Better Tabs“ | G1 | M | niedrig | im Test |
| G3 | Ziehen und Ablegen: Tab auf die Mitte eines Tabs ergibt nach der Wartezeit eine Gruppe (Leuchten nach innen, „+“ am Cursor); der Rand gehört zum Tab darunter (rechter Rand des letzten Gruppen-Tabs = Ende der Gruppe, linker Rand des nächsten = außerhalb; rechte Hälfte des Gruppen-Tabs = Anfang der Gruppe; Mitte einer eingeklappten Gruppe = hinein). Ziel-Gruppe mit feinem Umriss in ihrer Farbe, schmale Linie mit Keil in der Akzentfarbe (T13). Gruppen als Ganzes verschieben; markierte Tabs zusammen. Die Wartezeit läuft auch bei ruhendem Mauszeiger; nach dem Ablegen rücken die Tabs mit Animation an ihren Platz | Gruppen | an; Wartezeit 300 ms | G1 | L | hoch | im Test |
| G4 | Auswahl eines Tabs in einer eingeklappten Gruppe (vertikale Liste, Strg/Cmd+;, Strg/Cmd+Tab): Seit der sechsundzwanzigsten Iteration erscheint der Tab einzeln neben dem Gruppen-Tab, ohne dass die Gruppe aufklappt, und eine Gruppe mit dem ausgewählten Tab klappt ein, ohne dass die Auswahl springt (abschaltbar: dann klappt die Gruppe auf, und beim Einklappen springt die Auswahl zum nächsten sichtbaren Tab, nie in eine andere eingeklappte Gruppe, sonst zur Bibliothek). Der einzeln gezeigte Tab, auch der offene Tab einer angepinnten Gruppe, zeigt seine Gruppe: wie die Tabs der Gruppe (über Gruppen-Tab und Tab), Rahmen (um Gruppen-Tab und Tab), helle Füllung oder Leiste unten | Gruppen (Gruppen; Darstellung, Einzeln gezeigter Tab) | an; wie die Gruppe | G1 | S | niedrig | im Test |
| G5 | Gruppe als Sammlung speichern (neue Sammlung mit den Einträgen der offenen Tabs der Gruppe, in der Bibliothek des ersten Eintrags) | – | – | G2 | S | niedrig | im Test |

## Phase 3 – Darstellung der Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| D1 | Kennzeichnung der Gruppen: je eine Auswahl für den Gruppen-Tab und für die Tabs der Gruppe (unverändert, Punkt, Quadrat, Leiste links, Leiste unten, Rahmen innen, Rahmen außen (dünner), leicht gefüllt, gefüllt, Schein nach außen, Gruppen- bzw. Dokumentsymbol in der Gruppenfarbe; nur für Tabs der Gruppe zusätzlich durchgehende Linie, Rahmen durchgehend, gefüllt durchgehend, Fläche hinter der Gruppe; zum Testen Text in der Gruppenfarbe, ausgewählter Tab in der Gruppenfarbe, zusammenhängende Tabs). Eingeklappt gleich wie ausgeklappt, auf Wunsch eigene Auswahl. Keine Kennzeichnung ändert die Größe eines Tabs. Leisten links und unten sowie die durchgehende Linie liegen außen am Tab (Schatten der Tabform, um ihre Breite verschoben, höchstens 3,5 px): Sie folgen den Rundungen und laufen an den Ecken aus. Jede Kennzeichnung sieht in Kombination mit anderen so aus wie allein; alle Gruppen werden gleich gezeichnet. Im Basismodus erscheinen für den Gruppen-Tab keine, Punkt, Leiste links, Leiste unten, Rahmen innen, leicht gefüllt, gefüllt, für die Tabs keine, Punkt, Leiste links, Leiste unten, durchgehende Linie, Rahmen innen, leicht gefüllt; die übrigen Varianten erweitert. Rahmen außen liegt über den Nachbarn. Flächen über die ganze Gruppe folgen den Tabs, bis das Layout ruht (neue Gruppe, Übergänge, Größenänderungen). Schriftfarbe nach Kontrast | Gruppen | Gruppen-Tab: Rahmen; eingeklappt gleich; Tabs: Leiste unten | G1 | M | mittel | im Test |
| D2 | Live-Vorschau für alle visuellen Einstellungen | alle Reiter | – | F1 | M | niedrig | fertig (Grundstock); wächst mit jeder Funktion |
| D3 | Stärke aller Kennzeichnungen in fünf Stufen von 1 bis 3 px (je Stufe 0,5 px; Leisten, Linien, Rahmen innen und außen und die Hervorhebung angepinnter Gruppen gleich dick; Punkt und Quadrat je Stufe 1 px größer; bis zur sechsundzwanzigsten Iteration 1–10 ab 0,5 px), Deckkraft 10–100 %, Animation beim Ein- und Ausklappen wie eine Schublade, gleichmäßig von rechts nach links: der rechteste Buchstabe des rechten Tabs erscheint zuerst, der linkeste des linken zuletzt; kein Vergrößern des Gruppen-Tabs (abschaltbar, Dauer im Bereich „Erweitert“ der Karte „Gruppen“; folgt „Bewegung reduzieren“ des Systems, außer mit „Trotzdem animieren“) | Gruppen | Stärke 3 (2 px); Deckkraft 100 %; Animation an, 120 ms (50–300 ms); reduzierte Bewegung beachten | D1 | S | niedrig | im Test |
| D5 | Gruppen durch Abstände absetzen | Gruppen | aus | D1 | S | niedrig | im Test |
| D6 | Gruppensymbol: Stapel, Tabs, Ebenen, Raster oder Ordner; im Gruppen-Tab vor dem Namen (grau wie das Dokumentsymbol, in der Gruppenfarbe mit der Kennzeichnung „Gruppensymbol in der Gruppenfarbe“), im Quadrat angepinnter Gruppen und im aufgeklappten Tab; abschaltbar für den Gruppen-Tab. Wahl und Abschalten sind erweiterte Einstellungen. Mit Symbol steht es so weit vom Rand wie das Symbol eines Tabs | Gruppen | Stapel; im Gruppen-Tab an | D1 | S | niedrig | im Test |
| D7 | Palette „Eigene“: bis zu acht Farben aus dem Farbwähler, immer linksbündig; freie Plätze als graue Felder mit Plus in den Einstellungen und im Gruppenmenü (fügen eine Farbe hinzu); Farbe ändern oder entfernen; Papierkorb hinter dem letzten Feld löscht alle eigenen Farben (danach wieder die Standardpalette, ebenso nach dem Entfernen der letzten Farbe); im ausgewählten Tab bei „Gefüllt (durchgehend)“ und „Zusammenhängende Tabs“ ein heller Ton der Gruppenfarbe statt Weiß | Gruppen | leer | D1, G2 | S | niedrig | im Test |
| D4 | Vorschau in den Einstellungen: Hovern über ein Element zeigt, unter welchen Karten es eingestellt wird; ein Klick führt zur ersten Karte | alle Reiter | – | D2 | S | niedrig | im Test |

## Phase 4 – Anpinnen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| P1 | Tabs und Gruppen anpinnen (Kontextmenü, Gruppenmenü, Kürzel, Ziehen in den Pin-Bereich), als abgerundete Quadrate, Reihenfolge des Anpinnens, per Ziehen änderbar; Herausziehen löst. Zoteros Reihenfolge folgt den Pins. In Zotero 11 auf Zoteros Anpinnen aufbauen (noch nicht umgesetzt, folgt mit Z1) | Tabs | an | G1, D1 | M | mittel | im Test |
| P2 | Angepinnte Gruppen als Quadrat (Gruppensymbol, Anfangsbuchstabe, Anzahl der Tabs oder nichts) oder mit Namen; Klick öffnet die Liste. Punkt und Quadrat werden im Quadrat zur Färbung des Symbols. Hervorhebung der angepinnten Gruppe mit dem offenen Tab: keine, Ring (gleichmäßig, Standard), kräftigere Füllung oder Leiste unten. Gruppen ohne Namen bleiben ein Quadrat ohne Aufklappen, der Anfangsbuchstabe wird zum Gruppensymbol. Eigene Karte „Angepinnte Gruppen“ unter Gruppen (seit der fünfundzwanzigsten Iteration; Auswahl „Zeigt: Symbol / Name“) | Gruppen (Angepinnte Gruppen) | Symbol (Gruppensymbol); Ring | P1 | S | niedrig | im Test |
| P4 | Schließen-Button beim Verweilen: Bleibt der Mauszeiger auf einem Gruppen-Tab, einem angepinnten Tab oder einer angepinnten Gruppe, erscheint nach der Verweilzeit (500–10 000 ms) an der Stelle des Symbols Zoteros Schließen-Button von Tabs in seinem Hover-Aussehen (Quadrat mit X), in angepinnten Quadraten mittig; ohne Gruppensymbol am Anfang des Namens. Ein Klick schließt die Gruppe (mit Rückgängig und „Zuletzt geschlossen“) oder den angepinnten Tab („Zuletzt geschlossen“). Vorher eine Rückfrage mit Hinweis auf Rückgängig, „Zuletzt geschlossen“ und die Einstellungen, mit „Nicht mehr fragen“. Nicht angepinnte Tabs schließen wie bisher | Gruppen (Gruppen, Unterabschnitt Schließen-Button beim Verweilen) | an; 1000 ms; Rückfrage an | P1, G1, S3 | S | mittel | im Test |
| P3 | Trennlinien: Bibliotheks-Tab/angepinnte (nur wenn angepinnte Tabs vorne stehen) und angepinnte/übrige, je abschaltbar; ohne angepinnte Tabs gilt nur die Linie nach dem Bibliotheks-Tab (T7); angepinnte Tabs separat links- oder rechtsbündig; ohne Dokumentsymbol ein graues Quadrat | Tabs (Anordnung) | Bibliothek/angepinnte aus; angepinnte/übrige an; links | P1, T6 | S | niedrig | im Test |

## Phase 5 – Vertikale Tabs

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| V1 | Hovern über eingeklappte Gruppe öffnet die vertikale Liste darunter; Tooltip der Tabs neben der Liste (abschaltbar, Standard an); Verzögerung (0–500 ms) mit Schieberegler; Breite passend (längster Tab mit Schließen-Button, 180–480 px) oder fest (Schieberegler oder Ziehen am rechten Rand der Liste, stellt „Fest“ ein), Größe normal/klein; übernimmt die Tab-Einstellungen; bleibt im Bildschirm | Einblendungen | an; 400 ms; passend (fest 280 px); normal | G1, D1 | M | mittel | im Test |
| V2 | Viele Tabs: scrollen oder Spalten | Einblendungen | scrollen | V1 | S | niedrig | im Test |
| V3 | Ziehen innerhalb der Liste, in andere Gruppen und zwischen Gruppen | Einblendungen | – | V1, G3 | M | hoch | im Test |
| V4 | Aufklappen beim Hovern (Karte mit dem Bibliotheks-Tab als Quadrat): angepinnter Tab auf normale Größe mit Tooltip, angepinnte Gruppe auf ihren Gruppen-Tab mit Liste der Tabs (ersetzt die zwei Stufen); wählbar: das aufklappende Element schiebt die übrigen Tabs zur Seite oder überlagert sie; Anzahl der Tabs beim Aufklappen einer Gruppe abschaltbar | Einblendungen | an; nach 250 ms; verschieben; Anzahl an | V1, P2 | S | mittel | im Test |

## Phase 6 – Vorschau beim Hovern

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| H1 | Vorschau eines Tabs beim Hovern, in der Tableiste (im Tooltip) und in der vertikalen Liste: Ausschnitt mit Titel und Autoren; Deckblätter werden übersprungen (Seite mit dem Titel des Eintrags, sonst erste Seite ohne Hinweise wie „Downloaded from“). Größe: Ausschnitt ab dem Titel (Standard; Breite 160–560 px, Höhe 80–600 px) oder ganze Seite (Breite 160–560 px, Höhe nach dem Seitenformat). Nur PDF. Bilder über Zoteros Document-Worker (eigene Instanz), Cache im Speicher und in better-tabs/previews/, neu bei geänderter Datei; offene Tabs werden vorab berechnet | Einblendungen | an; Ausschnitt 360 × 180 px; ganze Seite 260 px; nach 400 ms | F3 | M | mittel | im Test |
| H3 | Scrollbare Vorschau (Zusatzfunktion): Der Mauszeiger kann vom Tab oder der Zeile auf die Vorschau wechseln (300 ms Übergang); das Mausrad scrollt stufenlos durch alle Seiten des Dokuments, untereinander mit 8 px Abstand wie im Reader, beginnend genau beim bisherigen Bild. Seiten entstehen, sobald sie in Sicht kommen (Zoteros Document-Worker, Cache im Speicher); Seitenzahl aus Zoteros Volltextindex, sonst bis zur ersten fehlenden Seite. Seitenzahl unten links in einem grauen Kästchen (erweitert, abschaltbar). Die Vorschau verschwindet, sobald der Mauszeiger sie verlässt | Einblendungen (Vorschau beim Hovern) | aus; Seitenzahl an | H1 | M | mittel | im Test |
| H2 | „Vorschau festlegen…“ im Kontextmenü eines PDF-Tabs: Rahmen über dem geöffneten Dokument ziehen wie mit einem Snipping-Tool (Mausrad blättert, Esc bricht ab); „Vorschau zurücksetzen“ | Einblendungen | – | H1 | M | mittel | im Test |

## Phase 7 – Tab-Übersicht, Sortieren, Filtern, gespeicherte Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| O1 | Button mit Zahl der offenen Dokumente (Breite der Liste 300–720 px, per Einstellung oder Ziehen am freien Rand) und Andeutung eines Drop-downs, in der Farbe von Zoteros Buttons, flach, mit Schatten nur beim Hovern (Klick und offene Liste ändern nichts), zweigeteilt: Stapel (Aktionsmenü, O7) | Zahl mit Pfeil (Liste), getrennt durch eine Linie über die ganze Höhe, jeder Teil mit grauem Kasten beim Hovern in der Größe der Werkzeuge der Liste (26 px); so hoch wie die Tabs; Position rechts oder links vor der Bibliothek. Ersetzt Zoteros „Alle Tabs auflisten“ (Zoteros Kürzel öffnet die Liste von Better Tabs); alternativ Zoteros Button statt des Buttons von Better Tabs (Auswahl in der Karte); Ziehen am Rand ohne Flackern (Ebene über dem Fenster, eine Änderung je Bild), die Liste bleibt danach offen; schließt bei jeder Aktion außerhalb (wie G2); ein Klick in die Liste nimmt dem Suchfeld den Fokus | Tabs | Button von Better Tabs; rechts | F3 | S | niedrig | im Test |
| O2 | Klick auf die Zahl im Button: Liste aller Tabs; ein weiterer Klick auf die Zahl, ein Klick außerhalb oder Esc schließt sie (Hovern öffnet sie seit der einundzwanzigsten Iteration nicht mehr). Zoteros Kürzel und das Kürzel „Tabs durchsuchen“ öffnen sie zur Benutzung. Liste aller Tabs in ihrer Reihenfolge mit Gruppen als Überschriften und Suchfeld mit Lupe in einem Rahmen (Suchbereich siehe O8); Tabs markieren (Strg/Cmd, Umschalt, Leertaste) → neue oder vorhandene Gruppe, gemeinsam schließen | Tabs | – | O1, G1 | M | niedrig | im Test |
| O3 | Sortieren neben dem Suchfeld der Liste: Titel, Autor, Jahr, zuletzt verwendet, Reihenfolge des Öffnens, Anzahl der Annotationen, Lesezeit (O5), Ranking je Datenbank (O5); auf- und absteigend (Erläuterung als Tooltip); „Sortierung aufheben“ stellt die Reihenfolge vor dem ersten Sortieren wieder her. Ändert die Reihenfolge; Gruppen bleiben an ihrem Platz und werden in sich sortiert, angepinnte Tabs bleiben; Rückgängig auch in der Fußzeile | Tabs | – | O1 | M | niedrig | im Test |
| O4 | Filtern neben dem Suchfeld: Tabs in der Tableiste ausblenden nach Gruppe, Sammlung, Annotationen (keine, 1–9, 10+), Lesezeit (O5), Eintragsart (Zeitschriftenartikel, Preprint, Bericht, Konferenzbeitrag, Buch/Buchteil), zuletzt Tag und Ranking (O5) als je eine aufklappbare Zeile (Tags mit Suchfeld und den acht häufigsten, gewählte bleiben sichtbar). Die Zeile „Tag“ öffnet ein Untermenü zur Seite (zur Mitte des Fensters hin) mit Tags der Einträge, Tags der Annotationen und Tags der Notizen, und Suchtext; ausgeblendete Tabs und Gruppen in der Liste blass (innerhalb einer Art „oder“, zwischen Arten „und“); der ausgewählte Tab bleibt sichtbar; Punkt am Button bei aktivem Filter; gilt bis zum Neustart | Tabs | – | O1 | M | mittel | im Test |
| S1 | Gespeicherte Gruppen wie Lesezeichenordner: speichern im Gruppenmenü, auf Wunsch beim Schließen; oben in der Liste des Buttons; Klick öffnet (oder springt zur offenen Gruppe), Kontextmenü aktualisiert, benennt um, löscht; in groups.json. Seit der siebzehnten Iteration unter den offenen Tabs der Liste und im Aktionsmenü (O7) unter „Gespeicherte Gruppe öffnen ▸“ | Gruppen | aus; beim Schließen speichern an | O1, F4 | M | niedrig | im Test |
| S2 | Arbeitsbereiche: alle Tabs mit Gruppen, Reihenfolge und Pins unter einem Namen speichern (Aktionsmenü „Arbeitsbereich speichern…“ oder Kürzel); eigener Abschnitt in der Liste unter den offenen Tabs (einklappbar) und „Arbeitsbereich öffnen ▸“ im Aktionsmenü. Öffnen ergänzt die offenen Tabs (gleichnamige Gruppen werden zusammengeführt, ein Rückgängig-Schritt); Kontextmenü: Öffnen, Öffnen und andere Tabs schließen, Aktualisieren, Umbenennen, Löschen; in groups.json (Feld „workspaces“, ohne Rückgängig) | Tabs | – | S1, O7 | M | niedrig | im Test |
| S3 | Zuletzt geschlossen: die letzten 20 geschlossenen Tabs und Gruppen (eine geschlossene Gruppe ist ein Eintrag) im Aktionsmenü „Zuletzt geschlossen ▸“ und per Kürzel; ein geschlossener Tab erscheint mit Beschriftung und Symbol seines Tabs (Einstellungen der Karte „Beschriftung“), beim Hovern mit Tooltip und Vorschau wie der Tab, mehrere Tabs und Gruppen mit der Liste ihrer Tabs als Tooltip; Wiederöffnen an derselben Lesestelle, Gruppen mit Name und Farbe. Nur im Speicher bis zum Neustart; Dokumente, die noch offen sind, fehlen in der Liste | Tabs | – | O7 | S | niedrig | im Test |
| O8 | Suchbereich der Liste wie in Zoteros Suchfeld: Klick auf die Lupe (16 px wie Bibliothekssymbol und Stapel, mit Pfeil, ohne Trennlinie, beim Hovern über die Lupe (nicht über das Feld) grauer Kasten mit gleichem Abstand zum linken, oberen und unteren Rand des Feldes) öffnet ein Menü: Beschriftung des Tabs (oben, mit Trenner abgesetzt), Titel/Autor/Jahr, alle Felder und Tags, Annotationen und Notizen (mit deren Tags), Inhalt (Volltext über Zoteros Index), alles (alle Felder, Annotationen, Notizen und Volltext). Platzhalter nennt den Bereich. Treffer in der Beschriftung in der Akzentfarbe hervorgehoben, Treffer nur in den Eigenschaften färben den ganzen Tab; Tabs ohne Treffer sind ausgeblendet (in der Liste und mit Suchtext in der Tableiste) | Tabs (Liste der offenen Tabs) | Beschriftung des Tabs | O2 | M | mittel | im Test |
| O5 | (erweitert) Lesezeit und Ranking aus anderen Plugins (integrations.js): Lesezeit aus Ethereal Style (zoterostyle@polygon.org, Aufzeichnung in Notizen oder Datei; ohne das Plugin ausgegraut mit Hinweis), Ranking aus Publication Rankings (Spalte über Zotero.ItemTreeManager; je Datenbank der Spalte ein Sortiereintrag, Filter nach Klasse wie „SJR Q1“, „VHB A“). Sortieren und Filtern. Erscheint in den Menüs erst nach dem Einschalten in der Karte „Button mit offenen Tabs“ (ohne das Plugin dort ausgegraut mit Hinweis). FT50 zählt als Klasse „FT50“ | Tabs | aus | O3, O4 | M | mittel | im Test |
| O6 | Suchfeld aus dem Button ziehen (Basisfunktion seit der fünfundzwanzigsten Iteration; herausgezogen und Breite erweitert): Griff am freien Rand des Buttons (rechts: links, links: rechts); Ziehen nach außen um ein Drittel der kleinsten Breite lässt das Suchfeld mit einem Sprung auf seine kleinste Breite herausspringen, danach Breite 170–300 px, nie schmaler als der Platzhalter „Beschriftung der Tabs“; ein Drittel unter der kleinsten Breite springt es zurück in den Button (beide Sprünge animiert, zwischen zwei Sprüngen ein Drittel Weg, damit nichts flattert). Suchfeld und Button bilden ein Element in Tabhöhe in der Farbe von Zoteros Buttons, flach, mit Schatten nur beim Hovern; der Cursor im Feld ändert nichts. Tippen oder ein Klick auf die Zahl im Button öffnet die Liste aus dem Feld heraus (animiert; ein Klick auf die Lupe öffnet nur das Menü des Suchbereichs). Ihre Breite lässt sich am freien Rand ziehen (eigener Wert, nie schmaler als Suchfeld und Button): Suchfeld der Liste beginnt genau am Rand des Suchfelds der Tableiste (die Liste ragt um ihren Innenabstand über Suchfeld und Button hinaus), Breite mindestens kleinste Feldbreite plus Sortieren, Filter und beide Teile des Buttons, sonst wie Suchfeld und Button; sie deckt beide ganz ab und wächst vom Button weg; neben dem Filter beide Teile des Buttons ohne Trennlinie (Stapel öffnet das Aktionsmenü, Zahl schließt die Liste); Kontur 1 px; beim Schließen schrumpft sie zurück ins Feld; Klick außerhalb, Esc oder Fokus außerhalb schließen und leeren das Feld. Tastenkürzel „Tabs durchsuchen“ setzt den Cursor ins Feld. Griff und Herausziehen nur mit eingeschalteter Funktion; beim ersten Einschalten ist das Suchfeld herausgezogen | Tabs | aus; herausgezogen; 180 px | O1, O2 | M | niedrig | im Test |
| O9 | Zoteros Menü „Ansicht“: unter „Tabs-Menü anzeigen“ der Eintrag „Aktionen von Better Tabs ▸“ (das Aktionsmenü als Untermenü) und „Einstellungen von Better Tabs…“ | – | – | O7 | S | niedrig | im Test |
| O7 | Klick auf den Stapel im Button (oder auf den Stapel in der Liste aus dem Suchfeld): Aktionsmenü im Stil von Zotero: alle Gruppen einklappen, alle ausklappen, Tabs gruppieren nach ▸ Sammlung, Untersammlung, häufigstem gemeinsamen Tag (Tab in die Gruppe des Tags, den die meisten offenen Tabs teilen; keine Gruppe aus einem Tab), Eintragsart (nur Tabs ohne Gruppe und nicht angepinnt; gleichnamige Gruppe nimmt sie auf; ein Rückgängig-Schritt), alle Gruppen auflösen, Tabs sortieren nach ▸ (wie in der Liste, mit „Sortierung aufheben“), inaktive Tabs entladen (Zoteros Entladen), alle Dokumentfenster ins Hauptfenster (Zotero 10), alle Tabs schließen (außer angepinnten; Rückgängig öffnet sie mit ihren Gruppen wieder). Dazu Zuletzt geschlossen ▸ (S3), Gespeicherte Gruppe öffnen ▸ (S1, Punkt in der Gruppenfarbe), Arbeitsbereich öffnen ▸ und Arbeitsbereich speichern… (S2). Kürzel stehen wie bei Zotero rechts im Menü. Nicht mögliche Einträge sind ausgegraut. Der Button zeigt vor der Zahl einen Stapel in der Farbe der Einstellung „Symbole“ Ganz unten, mit Trennlinie: „Einstellungen…“ | Tabs | – | O1, G1, O3 | M | niedrig | im Test |

## Phase 8 – Sammlungen und Automatik

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| A1 | Kontextmenü einer Sammlung: „Alle öffnen“ und „Als Gruppe öffnen“ mit Icon; je Eintrag der beste Anhang (PDF, EPUB, Webseite); Untersammlungen wählbar; Cursor springt ins Namensfeld der neuen Gruppe; Nachfrage ab einer Anzahl. Keine eigene Trennlinie: Zotero lehnt sie im Sammlungsmenü ab und setzt selbst eine | Gruppen | an; Nachfrage ab 20 | G2, F2 | M | mittel | im Test |
| A2 | Automatisch gruppieren nach Sammlung (oberste) oder Untersammlung (direkte); zuerst die Sammlung, aus der geöffnet wird. Gilt für Tabs, die nach dem Start geöffnet werden und noch in keiner Gruppe sind; nur automatische Gruppen werden ergänzt | Gruppen | aus | G1, A1 | M | mittel | im Test |
| A3 | Automatisch gruppieren nach gewählten Tags (erster passender Tag der Liste) | Gruppen | aus | G1 | M | mittel | im Test |
| A4 | Automatisch gruppieren nach Profil oder Label (häufigste Annotationsfarbe) von Better Annotations, über Zotero.BetterAnnotations | Gruppen | aus | G1, Better Annotations | M | mittel | im Test |
| A5 | Zuordnung nach den meisten übereinstimmenden Tags | – | – | A3 | M | mittel | verworfen (24.11.) |

## Phase 9 – Fenster

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| W1 | Tab aus der Tableiste ziehen und außerhalb des Fensters oder deutlich unterhalb der Tableiste ablegen (wie Firefox; nahe der Tableiste: Abbruch) → Dokument in neuem Fenster an der Ablagestelle, an derselben Lesestelle (Zotero 10: Zoteros „In neues Fenster verschieben“, Zotero 11: Zoteros Herausziehen). Beim Ziehen außerhalb der Tableiste kein Verbotszeichen, sondern ein normaler Zeiger und neben ihm ein Hinweis „In neuem Fenster öffnen“ (innerhalb des Fensters). Markierte Tabs und ganze Gruppen zusammen (Zotero 10: je ein Fenster pro Dokument, mit W2 eine Fenstergruppe; Zotero 11: ein neues Hauptfenster); angepinnte Tabs bleiben. Gilt auch für die Tableiste eines Dokumentfensters (Dokument verlässt seine Fenstergruppe) | Tabs | aus | F3 | M | hoch | im Test |
| W2 | Tableiste in Dokumentfenstern (Zotero 10) im Aussehen der Tableiste, mit deren Einstellungen für Beschriftung, Größe, Symbol und Tooltip. Fenstergruppen: Tab auf die Tableiste eines anderen Dokumentfensters ziehen koppelt die Fenster; gekoppelte Fenster haben Platz und Größe gemeinsam, nur das gewählte ist sichtbar, die übrigen sind ganz ausgeblendet (kein Eintrag in der Taskleiste; beim Ausschalten erscheinen alle wieder). Klick auf einen Tab wechselt, Strg+Tab, Strg+Umschalt+Tab, Strg+Bild ab/auf blättern, Strg/Cmd+W schließt ein Dokument, der Schließen-Button des Fensters die ganze Gruppe. Kontextmenü: Ins Hauptfenster verschieben, In neues Fenster verschieben, Schließen, Andere Tabs schließen. Tabs des Hauptfensters lassen sich auf die Tableiste eines Dokumentfensters ziehen. Gruppen bleiben nach einem Neustart erhalten (groups.json, Feld „windows“, ohne Rückgängig). Zotero 11: jedes Fenster ist ein Hauptfenster mit der Tableiste von Better Tabs; Tabs wandern per Ziehen zwischen den Fenstern (Zoteros moveToWindow) | Tabs | aus | W1, F3 | L | hoch | im Test |
| W3 | Tab aus einem Dokumentfenster auf die Tableiste des Hauptfensters ziehen: Dokument öffnet sich dort an der Ablagestelle (Linie, in die Gruppe darunter oder nach der Wartezeit mit einem Tab gruppiert) an derselben Lesestelle und schließt sich im anderen Fenster; dasselbe über „Ins Hauptfenster verschieben“ im Kontextmenü | Tabs | – | W2 | M | hoch | im Test |

## Phase 10 – Abschluss

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| Z1 | Test und Feinschliff unter Zotero 11 (stabil), strict_max_version prüfen | – | – | alle | M | hoch | offen |
| K1 | Tastenkürzel unter „Allgemein“: Liste aller Aktionen, Kürzel änderbar (aufnehmen, entfernen, Standard), Hinweis bei Kürzeln, die Zotero oder Better Tabs schon belegt. Aktionen: Tabs durchsuchen, Gruppe ein-/ausklappen, neue Gruppe, aus Gruppe entfernen, nächste/vorige Gruppe, alle ein-/ausklappen (ein Kürzel), alle einklappen, alle ausklappen, alle Gruppen auflösen, Tab anpinnen/lösen, zuletzt geschlossen wieder öffnen, Arbeitsbereich speichern, inaktive Tabs entladen, alle ins Hauptfenster, alle Tabs schließen, Rückgängig. Eine Schaltfläche je Kürzel mit × zum Entfernen. Kürzel erscheinen in den Menüs von Better Tabs wie bei Zotero. Für Standardkürzel mit mehreren Kandidaten gilt der erste, den Zotero nicht belegt | Allgemein | Tabs durchsuchen Strg/Cmd+Umschalt+E, Gruppe ein-/ausklappen Strg/Cmd+Umschalt+U, alle ein-/ausklappen Strg/Cmd+Umschalt+J, nächste/vorige Gruppe Strg/Cmd+Alt+→/← (sonst Bild ab/auf), alle einklappen/ausklappen Strg/Cmd+Alt+↑/↓ (sonst Pos1/Ende), Rückgängig Strg/Cmd+Z (nur außerhalb von Textfeldern und wenn es etwas rückgängig zu machen gibt; auch mit dem Fokus im Reader, dort mit der eigenen Rückgängig-Funktion des Readers für Annotationen nach der Zeit abgewogen; unter Zotero 11 als Schritte in Zoteros Rückgängig-Verlauf, Bearbeiten → Rückgängig nennt sie), übrige ohne. Strg/Cmd+Z öffnet auch einen einzeln geschlossenen Tab wieder, in seiner Gruppe (seit der vierundzwanzigsten Iteration); ein Tab, der so zurückkommt, verschwindet aus „Zuletzt geschlossen“. Karten „Tastenkürzel“ und „Rückgängig“ mit eigenem Schalter | G1 | M | mittel | im Test |
| E1 | Einstellungen exportieren und importieren (JSON-Datei mit Format und Version; ohne Gruppen) | Allgemein | – | F1 | S | niedrig | im Test |
| E2 | Zurücksetzen auf Standard je Karte (↺ im Kartenkopf, sichtbar bei geänderten Werten) und je Reiter (Button am Ende des Reiters) | alle Reiter | – | F1 | S | niedrig | im Test |
| L1 | Logo von Better Tabs im Designsystem „Better for Zotero“ (derzeit vorläufiges Icon) | – | – | – | S | niedrig | offen |

## Ideen ohne Termin

- Neue Tabs in der Gruppe des aktiven Tabs öffnen.
- Doppelt geöffnete Dokumente markieren oder schließen.
