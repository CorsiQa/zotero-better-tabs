# Roadmap Better Tabs

Verbindliche Funktionsliste mit Status, Kategorie (Ort in den Einstellungen) und Standardwert nach der Installation. Sie wird bei jeder Änderung aktualisiert. Stand: 24.11.2026 (zehnte Iteration).

## Rahmen

- Zielversionen: Zotero 10 (getestet mit 10.0.8 unter Windows) und Zotero 11 (in der Beta; jede Funktion nutzt dort Zoteros eigene Funktionen, wo es sie gibt). Zotero 7 bis 9 werden nicht unterstützt (Entscheidung vom 21.11.2026).
- Plattformen: Windows, macOS, Linux.
- Version: wie bei Better Annotations, Semantic Versioning ab 1.0.0-beta.1. Die Version steigt nur auf Anweisung.
- Eine Iteration umfasst einen Funktionsblock (eine Zeile oder eine zusammengehörige Gruppe von Zeilen).
- Status: offen · in Arbeit · im Test (gebaut, wartet auf den Test in Zotero) · fertig · zurückgestellt · verworfen.
- Abkürzungen der Kategorien: Tabs, Gruppen, Vertikal (Vertikale Tabs), Organisieren, Erweitert. Funktionen ohne eigene Einstellung stehen unter „–“.
- Aufwand: S bis eine Iteration klein, M eine Iteration, L mehr als eine Iteration. Risiko: Abhängigkeit von Zotero-Interna und technisches Risiko.

## Einstellungsseite (vereinbart am 21.11.2026)

| Reiter | Karten |
|---|---|
| Tabs | Vorschau, Beschriftung, Größe und Form, Anordnung, Angepinnte Tabs, Tooltip, Vorschau beim Hovern, Fenster |
| Gruppen | Vorschau, Verhalten (Gruppen an/aus, Ziehen, Animation), Darstellung (Gruppen-Tab, optional eingeklappt anders, Tabs der Gruppe, Stärke, Deckkraft, Abstände; Unterabschnitte Symbol, Farben, Anzahl der Tabs), Vertikale Tabs, Sammlungen öffnen, Gespeicherte Gruppen, Automatisch gruppieren |
| Schaltflächen (intern „organize“) | Vorschau, Bibliotheks-Tab, Button mit offenen Tabs (mit Unterabschnitt Liste) |
| Erweitert | Tableiste von Better Tabs (Not-Aus), Akzentfarbe, Zeiten und Animation, Grenzen, Tastenkürzel, Einstellungen sichern, Einstellungen zurücksetzen |
| Über | Über Better Tabs, Hilfe und Links, Danksagung, Daten und Speicherort |

Änderung vom 23.11.2026 (sechste Iteration, abgestimmt): Karten jedes Reiters nach Relevanz geordnet. Der Reiter „Vertikale Tabs“ entfällt, seine Liste steht unter „Gruppen“; das zweistufige Anzeigen angepinnter Gruppen geht im Aufklappen beim Hovern (Karte „Angepinnte Tabs“) auf. Die Karten „Gruppen-Tab eingeklappt“ und „Gruppen-Tab ausgeklappt“ werden zur Karte „Darstellung“. Akzentfarbe und Animationsdauer stehen unter „Erweitert“.

Änderung vom 24.11.2026 (siebte Iteration, auf Wunsch): Die Karte „Liste einer eingeklappten Gruppe“ heißt „Vertikale Tabs“. Die Karte „Bibliotheks-Tab“ steht unter „Organisieren“; der Reiter bekommt dafür die Vorschau. Der Name „Organisieren“ bleibt, weil der Reiter das Finden (Bibliotheks-Tab, Liste der offenen Tabs) und das Ordnen (gespeicherte Gruppen, automatisches Gruppieren) umfasst.

Änderung vom 24.11.2026 (achte Iteration): Die Karte „Vorschau beim Hovern“ wirkt jetzt (H1, H2) und hat statt der drei Größen einen Schieberegler für die Breite mit einem Muster. Die Karte „Gespeicherte Gruppen“ wirkt (S1) und hat die Option „„Gruppe schließen“ speichert die Gruppe“. Sortieren und Filtern stehen nicht in den Einstellungen, sondern neben dem Suchfeld der Liste. Die Karte „Gruppen“ zeigt einen Hinweis mit „Trotzdem animieren“, wenn das System reduzierte Bewegung verlangt.

Änderung vom 24.11.2026 (neunte Iteration, auf Wunsch): Der Reiter „Organisieren“ heißt „Schaltflächen“ und enthält Bibliotheks-Tab, Button mit offenen Tabs und seine Liste. „Gespeicherte Gruppen“ und „Automatisch gruppieren“ stehen unter „Gruppen“. Die Karte „Sammlungen öffnen“ wirkt (A1).

Änderung vom 24.11.2026 (zehnte Iteration, auf Wunsch): Unter „Gruppen“ trennen die Karten „Verhalten“ und „Darstellung“; „Farben“ und „Anzahl der Tabs“ sind Unterabschnitte von „Darstellung“, dazu der neue Unterabschnitt „Symbol“. Zeiten unter „Erweitert“ und unter „Vertikale Tabs“ haben Schieberegler. Die Karte „Button mit offenen Tabs“ wählt zwischen dem Button von Better Tabs und Zoteros Button. Ab dieser Version speichert settings.json nur Werte, die vom Standard abweichen; geänderte Standardwerte erreichen damit alle, die den Wert nicht selbst geändert haben.

Die Vorschau (WYSIWYG) zeigt alle visuellen Einstellungen sofort und bewegt sich wie die Tableiste: Ein Klick auf einen Gruppen-Tab klappt die Gruppe mit derselben Animation ein und aus, angepinnte Tabs und Gruppen klappen beim Hovern auf. Jede neue visuelle Funktion erweitert sie.

## Phase 0 – Fundament

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| F1 | Grundgerüst: manifest, bootstrap, core, Store (settings.json), Übersetzungen en/de, design-tokens.js, Einstellungsseite mit allen Reitern und Vorschau, Konfliktwarnung, Build- und Release-Skripte | – | – | – | M | niedrig | fertig |
| F2 | Kapselung tabs-api.js: Zotero_Tabs, Tab-Ereignisse, Erkennung der Funktionen von Zotero 10 und 11 (natives Anpinnen, Herausziehen, mehrere Hauptfenster), MenuManager, Sammlungsauswahl im Plural | – | – | F1 | M | mittel | im Test |
| F3 | Eigene Tableiste im Aussehen von Zotero: Auswählen, Schließen, Mittelklick, Zoteros Kontextmenü, Scrollen, Umsortieren per Ziehen, Tastatur und Fokus, Vorlese-Symbol. Not-Aus als eigener Button am äußersten Rand der eigenen Tableiste; die Wahl bleibt nach einem Neustart erhalten, zurück über Erweitert (der Button in Zoteros Werkzeugleiste ist seit 22.11. entfernt); wird zum Release gegebenenfalls entfernt | Erweitert | an; Not-Aus-Button an | F2 | L | hoch | im Test |
| F4 | Datenmodell und Speicherung (groups.json): Gruppen und Pins an Bibliothek und Item-Schlüssel gebunden. Tableiste und alle Gruppen sind nach einem Neustart genau wie vorher. Rückgängig für alle Aktionen an Gruppen und Pins von Beginn an | Erweitert (Schritte) | 30 Schritte | F1 | M | mittel | im Test |

## Phase 1 – Allgemeine Tab-Einstellungen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| T1 | Beschriftung: wie in Zotero, Bausteine (Autoren, Jahr, Titel, Kurztitel, Publikation) in wählbarer Reihenfolge mit Trennzeichen, oder narrative Zitation nach APA 7 (kurz: „et al.“ ab drei Autoren; lang: alle Autoren; Baustein heißt „Autoren und Jahr“). Trennzeichen „·“ fett. Gilt nur für die Tableiste und die vertikale Liste | Tabs | wie in Zotero (Bausteine: Jahr, Titel) | F3 | M | niedrig | im Test |
| T2 | Breite der Tabs: ein Schieberegler mit zwei Griffen für Mindest- und Höchstbreite (Regler 60–300 px), Werte in den Feldern 40–600 px | Tabs | 100 / 200 px | F3 | S | niedrig | im Test |
| T3 | Symbol ausblenden (Karte Beschriftung); statt des Dateityps (PDF, EPUB) das Symbol der Eintragsart des übergeordneten Eintrags, abschaltbar; gilt in Tableiste, vertikaler Liste und Liste der offenen Tabs; Größe des Symbols folgt der Textgröße | Tabs | sichtbar; Eintragsart an | F3 | S | niedrig | im Test |
| T4 | Zweizeiliger Text, etwas kleinere Schrift | Tabs | aus | F3 | S | mittel | im Test |
| T5 | Lauftext (beim Hovern oder immer) | Tabs | – | F3 | S | niedrig | entfällt (22.11., ersetzt durch T10) |
| T6 | Tableiste links- oder rechtsbündig (Bibliotheks-Tab bleibt links) | Tabs | links | F3 | S | niedrig | im Test |
| T7 | Trennlinie zwischen Bibliothek und Dokument-Tabs | Tabs | aus | F3 | S | niedrig | im Test |
| T8 | Bibliotheks-Tab: Breite flexibel (folgt dem Inhalt in festen Grenzen, auch bei voller Tableiste), fest (Wert in px) oder passend zur Beschriftung; Symbol wie in Zoteros Tableiste; Pfad der Sammlung wie ein Dateipfad (Bibliothek › Sammlung › Untersammlung) mit eigenem, größerem Bereich; alternativ quadratischer Button ohne Beschriftung, der sich beim Hovern kurz vergrößert und den Pfad zeigt. Gleiche Höhe wie die Tabs bei jeder Textgröße Breite auch per Ziehen am rechten Rand (stellt „Fest“ ein); als Quadrat beim Hovern Nachbarn verschieben oder überlagern | Schaltflächen | Tab; flexibel (90–240 px, mit Pfad 140–340 px); Pfad aus; Quadrat vergrößert sich beim Hovern | F3 | S | niedrig | im Test |
| T9 | Textgröße und damit Höhe der Tabs: klein, normal, groß | Tabs | normal | F3 | S | niedrig | im Test |
| T10 | Tooltip eines Tabs: eigener Tooltip mit einstellbarer Verzögerung (0–500 ms), Vorschau wahlweise gleichzeitig (Tooltip und Vorschau erscheinen zusammen in endgültiger Größe) (wie die Labels in Better Annotations) oder der von Zotero; zwei Zeilen mit je eigenen Bausteinen (Autoren, Jahr, Titel, Kurztitel, Publikation, Zitation), Autoren kurz oder lang; gilt für beide Tooltips | Tabs | Better Tabs; Zeile 1 Titel, Zeile 2 Autoren · Jahr · Publikation; Autoren lang | F3 | S | niedrig | im Test |
| T11 | Weiches Scrollen der Tableiste mit Mausrad und Pfeilen | – | – | F3 | S | niedrig | im Test |
| T12 | Mehrfachauswahl: Strg/Cmd+Klick markiert einzelne Tabs (der ausgewählte gehört dazu), Umschalt+Klick einen Bereich, Klick ohne Taste oder Esc hebt auf. Markierte Tabs werden zusammen verschoben, gruppiert und geschlossen | – | – | F3 | M | mittel | im Test |
| T13 | Akzentfarbe für Hervorhebungen außerhalb von Gruppen (markierte Tabs mit Umriss am äußeren Rand, Linie und Ziel beim Ziehen): Tab Teal, Zotero-Blau oder eigene Farbe aus dem Farbwähler des Plugins | Erweitert | Tab Teal | F3 | S | niedrig | im Test |

## Phase 2 – Gruppen (Kern)

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| G1 | Gruppen: Tab-Kontextmenü (Neue Gruppe, Zu Gruppe hinzufügen ▸, Aus Gruppe entfernen), Gruppen-Tab mit Name und Farbe, Breite nach Name, Ein-/Ausklappen per Klick, Tabzahl auf dem Gruppen-Tab. Kontextmenü des Gruppen-Tabs vorerst als einfaches Menü (Ein-/Ausklappen, Umbenennen, Farbe, Gruppe auflösen, Gruppe schließen, Rückgängig). Mitglieder stehen immer zusammen | Gruppen | an; Tabzahl an, nach dem Namen | F3, F4 | L | mittel | im Test |
| G2 | Gruppenmenü wie der Gruppen-Editor von Chrome: Rechtsklick auf den Gruppen-Tab macht dessen Namen zum Textfeld; schließt bei einem Klick außerhalb, auch im Reader; darunter ein Panel exakt im Stil von Zoteros Kontextmenüs (menu-style.js: Abstände, Häkchen und Punkte in Textfarbe, Trenner)s Menüs mit Farbreihe (8 Farben der Palette als abgerundete Quadrate mit Häkchen, Quadrat mit Verlauf und „+“ für eine eigene Farbe; im Farbwähler darunter Palette und zuletzt verwendete Farben) und den Aktionen Ein-/Ausklappen, Gruppe auflösen, Gruppe schließen, Als Sammlung speichern, Rückgängig. Öffnet sich auch beim Anlegen einer Gruppe | Gruppen | Palette „Better Tabs“ | G1 | M | niedrig | im Test |
| G3 | Ziehen und Ablegen: Tab auf die Mitte eines Tabs ergibt nach der Wartezeit eine Gruppe (Leuchten nach innen, „+“ am Cursor); der Rand gehört zum Tab darunter (rechter Rand des letzten Gruppen-Tabs = Ende der Gruppe, linker Rand des nächsten = außerhalb; rechte Hälfte des Gruppen-Tabs = Anfang der Gruppe; Mitte einer eingeklappten Gruppe = hinein). Ziel-Gruppe mit feinem Umriss in ihrer Farbe, schmale Linie mit Keil in der Akzentfarbe (T13). Gruppen als Ganzes verschieben; markierte Tabs zusammen. Die Wartezeit läuft auch bei ruhendem Mauszeiger; nach dem Ablegen rücken die Tabs mit Animation an ihren Platz | Gruppen | an; Wartezeit 300 ms | G1 | L | hoch | im Test |
| G4 | Auswahl eines Tabs in einer eingeklappten Gruppe (Strg/Cmd+;, Strg/Cmd+Tab) klappt sie auf; beim Einklappen der Gruppe mit dem ausgewählten Tab springt die Auswahl zum nächsten sichtbaren Tab (nie in eine andere eingeklappte Gruppe, sonst zur Bibliothek) | – | – | G1 | S | niedrig | im Test |
| G5 | Gruppe als Sammlung speichern (neue Sammlung mit den Einträgen der offenen Tabs der Gruppe, in der Bibliothek des ersten Eintrags) | – | – | G2 | S | niedrig | im Test |

## Phase 3 – Darstellung der Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| D1 | Kennzeichnung der Gruppen: je eine Auswahl für den Gruppen-Tab und für die Tabs der Gruppe (unverändert, Punkt, Quadrat, Leiste links, Leiste unten, Rahmen innen, Rahmen außen (dünner), leicht gefüllt, gefüllt, Schein nach außen, Gruppen- bzw. Dokumentsymbol in der Gruppenfarbe; nur für Tabs der Gruppe zusätzlich durchgehende Linie, Rahmen durchgehend, gefüllt durchgehend, Fläche hinter der Gruppe; zum Testen Text in der Gruppenfarbe, ausgewählter Tab in der Gruppenfarbe, zusammenhängende Tabs). Eingeklappt gleich wie ausgeklappt, auf Wunsch eigene Auswahl. Keine Kennzeichnung ändert die Größe eines Tabs. Schriftfarbe nach Kontrast | Gruppen | Gruppen-Tab: Rahmen; eingeklappt gleich; Tabs: Leiste unten | G1 | M | mittel | im Test |
| D2 | Live-Vorschau für alle visuellen Einstellungen | alle Reiter | – | F1 | M | niedrig | fertig (Grundstock); wächst mit jeder Funktion |
| D3 | Stärke aller Kennzeichnungen 1–10 (Leisten und Rahmen innen gleich dick, 0,5 px je Stufe; Rahmen außen 60 %), Deckkraft 10–100 %, Animation beim Ein- und Ausklappen wie eine Schublade, gleichmäßig von rechts nach links: der rechteste Buchstabe des rechten Tabs erscheint zuerst, der linkeste des linken zuletzt; kein Vergrößern des Gruppen-Tabs (abschaltbar, Dauer unter „Erweitert“; folgt „Bewegung reduzieren“ des Systems, außer mit „Trotzdem animieren“) | Gruppen | Stärke 3; Deckkraft 100 %; Animation an, 160 ms (50–300 ms); reduzierte Bewegung beachten | D1 | S | niedrig | im Test |
| D5 | Gruppen durch Abstände absetzen | Gruppen | an | D1 | S | niedrig | im Test |
| D6 | Gruppensymbol: Stapel, Tabs, Ebenen, Raster oder Ordner; im Gruppen-Tab vor dem Namen (grau wie das Dokumentsymbol, in der Gruppenfarbe mit der Kennzeichnung „Gruppensymbol in der Gruppenfarbe“), im Quadrat angepinnter Gruppen und im aufgeklappten Tab; abschaltbar für den Gruppen-Tab | Gruppen | Stapel; im Gruppen-Tab an | D1 | S | niedrig | im Test |
| D7 | Palette „Eigene“: bis zu acht Farben aus dem Farbwähler, immer linksbündig; freie Plätze als graue Felder mit Plus in den Einstellungen und im Gruppenmenü (fügen eine Farbe hinzu); Farbe ändern oder entfernen; im ausgewählten Tab bei „Gefüllt (durchgehend)“ und „Zusammenhängende Tabs“ ein heller Ton der Gruppenfarbe statt Weiß | Gruppen | leer | D1, G2 | S | niedrig | im Test |
| D4 | Vorschau in den Einstellungen: Hovern über ein Element zeigt, unter welchen Karten es eingestellt wird; ein Klick führt zur ersten Karte | alle Reiter | – | D2 | S | niedrig | im Test |

## Phase 4 – Anpinnen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| P1 | Tabs und Gruppen anpinnen (Kontextmenü, Gruppenmenü, Kürzel, Ziehen in den Pin-Bereich), als abgerundete Quadrate, Reihenfolge des Anpinnens, per Ziehen änderbar; Herausziehen löst. Zoteros Reihenfolge folgt den Pins. In Zotero 11 auf Zoteros Anpinnen aufbauen (noch nicht umgesetzt, folgt mit Z1) | Tabs | an | G1, D1 | M | mittel | im Test |
| P2 | Angepinnte Gruppen als Quadrat (Gruppensymbol, Anfangsbuchstabe, Anzahl der Tabs oder nichts) oder mit Namen; Klick öffnet die Liste. Punkt und Quadrat werden im Quadrat zur Färbung des Symbols. Rahmen um die angepinnte Gruppe mit dem ausgewählten Tab, abschaltbar | Tabs | Quadrat mit Gruppensymbol; Rahmen aus | P1 | S | niedrig | im Test |
| P3 | Trennlinien: Bibliotheks-Tab/angepinnte (nur wenn angepinnte Tabs vorne stehen) und angepinnte/übrige, je abschaltbar; ohne angepinnte Tabs gilt nur die Linie nach dem Bibliotheks-Tab (T7); angepinnte Tabs separat links- oder rechtsbündig; ohne Dokumentsymbol ein graues Quadrat | Tabs | Bibliothek/angepinnte aus; angepinnte/übrige an; links | P1, T6 | S | niedrig | im Test |

## Phase 5 – Vertikale Tabs

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| V1 | Hovern über eingeklappte Gruppe öffnet die vertikale Liste darunter; Tooltip der Tabs neben der Liste (abschaltbar, Standard an); Verzögerung (0–500 ms) und Breite mit Schiebereglern, Größe normal/klein; übernimmt die Tab-Einstellungen; bleibt im Bildschirm | Gruppen | an; 400 ms; 280 px; normal | G1, D1 | M | mittel | im Test |
| V2 | Viele Tabs: scrollen oder Spalten | Gruppen | scrollen | V1 | S | niedrig | im Test |
| V3 | Ziehen innerhalb der Liste, in andere Gruppen und zwischen Gruppen | Gruppen | – | V1, G3 | M | hoch | im Test |
| V4 | Aufklappen beim Hovern: angepinnter Tab auf normale Größe mit Tooltip, angepinnte Gruppe auf ihren Gruppen-Tab mit Liste der Tabs (ersetzt die zwei Stufen); wählbar: das aufklappende Element schiebt die übrigen Tabs zur Seite oder überlagert sie; Anzahl der Tabs beim Aufklappen einer Gruppe abschaltbar | Tabs | an; nach 250 ms; verschieben; Anzahl an | V1, P2 | S | mittel | im Test |

## Phase 6 – Vorschau beim Hovern

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| H1 | Vorschau eines Tabs beim Hovern, in der Tableiste (im Tooltip) und in der vertikalen Liste: Ausschnitt mit Titel und Autoren; Deckblätter werden übersprungen (Seite mit dem Titel des Eintrags, sonst erste Seite ohne Hinweise wie „Downloaded from“). Größe: Ausschnitt ab dem Titel (Standard; Breite 160–560 px, Höhe 80–600 px) oder ganze Seite (Breite 160–560 px, Höhe nach dem Seitenformat). Nur PDF. Bilder über Zoteros Document-Worker (eigene Instanz), Cache im Speicher und in better-tabs/previews/, neu bei geänderter Datei; offene Tabs werden vorab berechnet | Tabs | aus; Ausschnitt 300 × 150 px; ganze Seite 260 px; nach 400 ms | F3 | M | mittel | im Test |
| H2 | „Vorschau festlegen…“ im Kontextmenü eines PDF-Tabs: Rahmen über dem geöffneten Dokument ziehen wie mit einem Snipping-Tool (Mausrad blättert, Esc bricht ab); „Vorschau zurücksetzen“ | Tabs | – | H1 | M | mittel | im Test |

## Phase 7 – Button mit offenen Tabs, Sortieren, Filtern, gespeicherte Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| O1 | Button mit Zahl der offenen Dokumente (Breite der Liste 300–720 px, per Einstellung oder Ziehen am freien Rand) und Andeutung eines Drop-downs, flach wie ein nicht ausgewählter Tab und beim Hovern hervorgehoben, so hoch wie die Tabs; Position rechts oder links vor der Bibliothek. Ersetzt Zoteros „Alle Tabs auflisten“ (Zoteros Kürzel öffnet die Liste von Better Tabs); alternativ Zoteros Button statt des Buttons von Better Tabs (Auswahl in der Karte); Ziehen am Rand ohne Flackern (Ebene über dem Fenster, eine Änderung je Bild), die Liste bleibt danach offen | Schaltflächen | Button von Better Tabs; rechts | F3 | S | niedrig | im Test |
| O2 | Klick: Liste aller Tabs in ihrer Reihenfolge mit Gruppen als Überschriften und Suchfeld mit Lupe in einem Rahmen (Titel, Autoren, Jahr, Publikation, Gruppe); Tabs markieren (Strg/Cmd, Umschalt, Leertaste) → neue oder vorhandene Gruppe, gemeinsam schließen | Schaltflächen | – | O1, G1 | M | niedrig | im Test |
| O3 | Sortieren neben dem Suchfeld der Liste: Titel, Autor, Jahr, zuletzt verwendet, Reihenfolge des Öffnens, Anzahl der Annotationen, Lesezeit (O5), Ranking je Datenbank (O5); auf- und absteigend. Ändert die Reihenfolge; Gruppen bleiben an ihrem Platz und werden in sich sortiert, angepinnte Tabs bleiben; Rückgängig in der Fußzeile | Schaltflächen | – | O1 | M | niedrig | im Test |
| O4 | Filtern neben dem Suchfeld: Tabs in der Tableiste ausblenden nach Gruppe, Sammlung, Tag, Annotationen (keine, 1–9, 10+), Lesezeit (O5), Ranking (O5), Eintragsart (Zeitschriftenartikel, Preprint, Bericht, Konferenzbeitrag, Buch/Buchteil) und Suchtext; ausgeblendete Tabs und Gruppen in der Liste blass (innerhalb einer Art „oder“, zwischen Arten „und“); der ausgewählte Tab bleibt sichtbar; Punkt am Button bei aktivem Filter; gilt bis zum Neustart | Schaltflächen | – | O1 | M | mittel | im Test |
| S1 | Gespeicherte Gruppen wie Lesezeichenordner: speichern im Gruppenmenü, auf Wunsch beim Schließen; oben in der Liste des Buttons; Klick öffnet (oder springt zur offenen Gruppe), Kontextmenü aktualisiert, benennt um, löscht; in groups.json | Organisieren | an; beim Schließen speichern an | O1, F4 | M | niedrig | im Test |
| O5 | Lesezeit und Ranking aus anderen Plugins (integrations.js): Lesezeit aus Ethereal Style (zoterostyle@polygon.org, Aufzeichnung in Notizen oder Datei; ohne das Plugin ausgegraut mit Hinweis), Ranking aus Publication Rankings (Spalte über Zotero.ItemTreeManager; je Datenbank der Spalte ein Sortiereintrag, Filter nach Klasse wie „SJR Q1“, „VHB A“). Sortieren und Filtern | Schaltflächen | – | O3, O4 | M | mittel | im Test |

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
| W1 | Tab aus der Tableiste ziehen → Dokument in neuem Fenster (Zotero 11: Zoteros Herausziehen); mehrere markierte Tabs zusammen (Zotero 10: je ein Fenster pro Dokument, Zotero 11: ein neues Hauptfenster) | Tabs | aus | F3 | M | hoch | offen |
| W2 | Tableiste in Dokumentfenstern, damit sich Fenster koppeln lassen | Tabs | aus | W1, F3 | L | hoch | offen |
| W3 | Tab aus einem Dokumentfenster zurück auf die Tableiste des Hauptfensters ziehen: Dokument öffnet sich dort und schließt sich im anderen Fenster | Tabs | – | W2 | M | hoch | offen |

## Phase 10 – Abschluss

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| Z1 | Test und Feinschliff unter Zotero 11 (stabil), strict_max_version prüfen | – | – | alle | M | hoch | offen |
| K1 | Tastenkürzel unter „Erweitert“: Liste aller Aktionen, Kürzel änderbar (aufnehmen, entfernen, Standard), Hinweis bei Kürzeln, die Zotero oder Better Tabs schon belegt. Aktionen: Tabs durchsuchen, Gruppe ein-/ausklappen, neue Gruppe, aus Gruppe entfernen, nächste/vorige Gruppe, alle ein-/ausklappen (ein Kürzel), Tab anpinnen/lösen, Rückgängig. Eine Schaltfläche je Kürzel mit × zum Entfernen | Erweitert | Tabs durchsuchen Strg/Cmd+Umschalt+E, Gruppe ein-/ausklappen Strg/Cmd+Umschalt+U, alle ein-/ausklappen Strg/Cmd+Umschalt+J, übrige ohne | G1 | M | mittel | im Test |
| E1 | Einstellungen exportieren und importieren (JSON-Datei mit Format und Version; ohne Gruppen) | Erweitert | – | F1 | S | niedrig | im Test |
| E2 | Zurücksetzen auf Standard je Karte (↺ im Kartenkopf, sichtbar bei geänderten Werten) und je Reiter (Button am Ende des Reiters) | alle Reiter | – | F1 | S | niedrig | im Test |
| L1 | Logo von Better Tabs im Designsystem „Better for Zotero“ (derzeit vorläufiges Icon) | – | – | – | S | niedrig | offen |

## Ideen ohne Termin

- Neue Tabs in der Gruppe des aktiven Tabs öffnen.
- Doppelt geöffnete Dokumente markieren oder schließen.
