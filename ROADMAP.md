# Roadmap Better Tabs

Verbindliche Funktionsliste mit Status, Kategorie (Ort in den Einstellungen) und Standardwert nach der Installation. Sie wird bei jeder Änderung aktualisiert. Stand: 21.11.2026 (zweite Iteration).

## Rahmen

- Zielversionen: Zotero 10 (getestet mit 10.0.8 unter Windows) und Zotero 11 (in der Beta; jede Funktion nutzt dort Zoteros eigene Funktionen, wo es sie gibt). Zotero 7 bis 9 werden nicht unterstützt (Entscheidung vom 21.11.2026).
- Plattformen: Windows, macOS, Linux.
- Version: wie bei Better Annotations, Semantic Versioning ab 1.0.0-beta.1. Die Version steigt nur auf Anweisung.
- Eine Iteration umfasst einen Funktionsblock (eine Zeile oder eine zusammengehörige Gruppe von Zeilen).
- Status: offen · in Arbeit · im Test (gebaut, wartet auf den Test in Zotero) · fertig · zurückgestellt.
- Abkürzungen der Kategorien: Tabs, Gruppen, Vertikal (Vertikale Tabs), Organisieren, Erweitert. Funktionen ohne eigene Einstellung stehen unter „–“.
- Aufwand: S bis eine Iteration klein, M eine Iteration, L mehr als eine Iteration. Risiko: Abhängigkeit von Zotero-Interna und technisches Risiko.

## Einstellungsseite (vereinbart am 21.11.2026)

| Reiter | Karten |
|---|---|
| Tabs | Vorschau, Beschriftung, Größe und Form, Bibliotheks-Tab, Anordnung, Angepinnte Tabs, Vorschau beim Hovern, Fenster |
| Gruppen | Vorschau, Gruppen, Gruppen-Tab eingeklappt, Gruppen-Tab ausgeklappt, Farben, Anzahl der Tabs, Sammlungen öffnen |
| Vertikale Tabs | Vorschau, Liste einer eingeklappten Gruppe, Angepinnte Gruppen in zwei Stufen |
| Organisieren | Button mit offenen Tabs, Gespeicherte Gruppen, Automatisch gruppieren |
| Erweitert | Tableiste von Better Tabs (Not-Aus), Zeiten, Grenzen, Einstellungen zurücksetzen |
| Über | Über Better Tabs, Hilfe und Links, Danksagung, Daten und Speicherort |

Die Vorschau (WYSIWYG) zeigt alle visuellen Einstellungen sofort. Jede neue visuelle Funktion erweitert sie.

## Phase 0 – Fundament

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| F1 | Grundgerüst: manifest, bootstrap, core, Store (settings.json), Übersetzungen en/de, design-tokens.js, Einstellungsseite mit allen Reitern und Vorschau, Konfliktwarnung, Build- und Release-Skripte | – | – | – | M | niedrig | fertig |
| F2 | Kapselung tabs-api.js: Zotero_Tabs, Tab-Ereignisse, Erkennung der Funktionen von Zotero 10 und 11 (natives Anpinnen, Herausziehen, mehrere Hauptfenster), MenuManager, Sammlungsauswahl im Plural | – | – | F1 | M | mittel | im Test |
| F3 | Eigene Tableiste im Aussehen von Zotero: Auswählen, Schließen, Mittelklick, Zoteros Kontextmenü, Scrollen, Umsortieren per Ziehen, Tastatur und Fokus, Vorlese-Symbol. Not-Aus als eigener Button am äußersten Rand der eigenen Tableiste; die Wahl bleibt nach einem Neustart erhalten, zurück über Erweitert (der Button in Zoteros Werkzeugleiste ist seit 22.11. entfernt); wird zum Release gegebenenfalls entfernt | Erweitert | an; Not-Aus-Button an | F2 | L | hoch | im Test |
| F4 | Datenmodell und Speicherung (groups.json): Gruppen und Pins an Bibliothek und Item-Schlüssel gebunden. Tableiste und alle Gruppen sind nach einem Neustart genau wie vorher. Rückgängig für alle Aktionen an Gruppen und Pins von Beginn an | Erweitert (Schritte) | 30 Schritte | F1 | M | mittel | im Test (Gruppen; Pins folgen mit P1) |

## Phase 1 – Allgemeine Tab-Einstellungen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| T1 | Beschriftung: wie in Zotero, Bausteine (Autoren, Jahr, Titel, Kurztitel, Publikation) in wählbarer Reihenfolge mit Trennzeichen, oder narrative Zitation nach APA 7 (kurz: „et al.“ ab drei Autoren; lang: alle Autoren). Trennzeichen „·“ fett. Gilt nur für die Tableiste und die vertikale Liste | Tabs | wie in Zotero (Bausteine: Jahr, Titel) | F3 | M | niedrig | im Test |
| T2 | Breite der Tabs: ein Schieberegler mit zwei Griffen für Mindest- und Höchstbreite, Werte auch eintippbar (40–600 px) | Tabs | 100 / 200 px | F3 | S | niedrig | im Test |
| T3 | Symbol des Dokumenttyps (z. B. PDF) ausblenden | Tabs | sichtbar | F3 | S | niedrig | im Test |
| T4 | Zweizeiliger Text, etwas kleinere Schrift | Tabs | aus | F3 | S | mittel | im Test |
| T5 | Lauftext (beim Hovern oder immer) | Tabs | – | F3 | S | niedrig | entfällt (22.11., ersetzt durch T10) |
| T6 | Tableiste links- oder rechtsbündig (Bibliotheks-Tab bleibt links) | Tabs | links | F3 | S | niedrig | im Test |
| T7 | Trennlinie zwischen Bibliothek und Dokument-Tabs | Tabs | aus | F3 | S | niedrig | im Test |
| T8 | Bibliotheks-Tab: Breite wie Zotero, fest oder passend zur Beschriftung; Pfad der Sammlung wie ein Dateipfad (Bibliothek › Sammlung › Untersammlung); alternativ quadratischer Button ohne Beschriftung, der sich beim Hovern kurz vergrößert und den Pfad zeigt | Tabs | Tab, Breite wie Zotero, Pfad aus; Quadrat vergrößert sich beim Hovern | F3 | S | niedrig | im Test |
| T9 | Textgröße und damit Höhe der Tabs: klein, normal, groß | Tabs | normal | F3 | S | niedrig | im Test |
| T10 | Vollen Titel beim Hovern sofort anzeigen (wie die Labels in Better Annotations), mit Autoren, Jahr und Publikation | Tabs | an | F3 | S | niedrig | im Test |
| T11 | Weiches Scrollen der Tableiste mit Mausrad und Pfeilen | – | – | F3 | S | niedrig | im Test |

## Phase 2 – Gruppen (Kern)

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| G1 | Gruppen: Tab-Kontextmenü (Neue Gruppe, Zu Gruppe hinzufügen ▸, Aus Gruppe entfernen), Gruppen-Tab mit Name und Farbe, Breite nach Name, Ein-/Ausklappen per Klick, Tabzahl auf dem Gruppen-Tab. Kontextmenü des Gruppen-Tabs vorerst als einfaches Menü (Ein-/Ausklappen, Umbenennen, Farbe, Gruppe auflösen, Gruppe schließen, Rückgängig). Mitglieder stehen immer zusammen | Gruppen | an; Tabzahl an, nach dem Namen | F3, F4 | L | mittel | im Test |
| G2 | Benennen und Farbe: Der Gruppen-Tab wird zum Textfeld, darunter die Farbleiste mit 9 Farben und „Anpassen…“ (Palette wählen oder Farbwähler aus Better Annotations); die Farbleiste geht für die Dauer der Auswahl optisch in den Tab über. Rechtsklick auf eine Gruppe: Zotero nachempfundenes Kontextmenü mit Eintrag „Anpassen“, der das Panel mit Name und Farben öffnet; Aktionen Gruppe schließen, Gruppierung aufheben, Gruppe löschen, Gruppe anpinnen, Tabs sortieren, Als Sammlung speichern | Gruppen | Palette „Better Tabs“ | G1 | M | niedrig | offen |
| G3 | Ziehen und Ablegen: Tab auf Tab ergibt eine Gruppe (Mitte nach Wartezeit), Tabs innerhalb, zwischen und aus Gruppen verschieben, Gruppen verschieben. Anzeige beim Ziehen in der Akzentfarbe: Leuchten nach innen mit Plus am Cursor beim Gruppieren, Keil oder Linie zwischen Tabs beim Verschieben | Gruppen | an; Wartezeit 300 ms | G1 | L | hoch | offen (Vorstufe im Test: Ablegen zwischen zwei Tabs einer Gruppe nimmt auf, Herausziehen entfernt) |
| G4 | Auswahl eines Tabs in einer eingeklappten Gruppe (Strg/Cmd+;, Strg/Cmd+Tab) klappt sie auf; beim Einklappen der Gruppe mit dem ausgewählten Tab springt die Auswahl zum Nachbarn | – | – | G1 | S | niedrig | im Test |
| G5 | Gruppe als Sammlung speichern (neue Sammlung mit den Einträgen der Gruppe) | – | – | G2 | S | niedrig | offen |

## Phase 3 – Darstellung der Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| D1 | Gruppen-Tab eingeklappt und ausgeklappt unabhängig: Fläche (keine, Rahmen, gefüllt) und Markierung (keine, Punkt, Rechteck, linke Kante) kombinierbar. Tabs der Gruppe: unverändert, Leiste unten, Rahmen, leicht gefüllt, linke Kante, Punkt. Schriftfarbe nach Kontrast | Gruppen | eingeklappt: Rahmen; ausgeklappt: Rahmen; Tabs: Leiste unten; Füllstärke 35 % | G1 | M | niedrig | im Test |
| D2 | Live-Vorschau für alle visuellen Einstellungen | alle Reiter | – | F1 | M | niedrig | fertig (Grundstock); wächst mit jeder Funktion |

## Phase 4 – Anpinnen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| P1 | Tabs und Gruppen anpinnen, als abgerundete Quadrate, Reihenfolge des Anpinnens, per Ziehen änderbar. In Zotero 11 auf Zoteros Anpinnen aufbauen | Tabs | an | G1, D1 | M | mittel | offen |
| P2 | Angepinnte Gruppen als Quadrat oder mit Namen | Tabs | Quadrat | P1 | S | niedrig | offen |
| P3 | Trennlinie angepinnt/übrige; angepinnte Tabs separat links- oder rechtsbündig | Tabs | aus; links | P1, T6 | S | niedrig | offen |

## Phase 5 – Vertikale Tabs

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| V1 | Hovern über eingeklappte Gruppe öffnet die vertikale Liste darunter; Verzögerung, Breite, Größe normal/klein; übernimmt die Tab-Einstellungen; bleibt im Bildschirm | Vertikal | an; 400 ms; 280 px; normal | G1, D1 | M | mittel | offen |
| V2 | Viele Tabs: scrollen oder Spalten | Vertikal | scrollen | V1 | S | niedrig | offen |
| V3 | Ziehen innerhalb der Liste, in andere Gruppen und zwischen Gruppen | Vertikal | – | V1, G3 | M | hoch | offen |
| V4 | Angepinnte Gruppen in zwei Stufen: erst Name, dann Liste | Vertikal | an; Name nach 250 ms | V1, P2 | S | mittel | offen |

## Phase 6 – Vorschau beim Hovern

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| H1 | Vorschau eines Tabs beim Hovern: Ausschnitt mit Titel und Autoren; Deckblätter von Verlagen werden übersprungen (Erkennung des Titels per regulärem Ausdruck im Text der Seiten). Größe klein/mittel/groß | Tabs | aus; mittel; nach 700 ms | F3 | M | mittel | offen |
| H2 | „Vorschau festlegen…“ im Kontextmenü eines Tabs: eigenen Ausschnitt wählen wie mit einem Snipping-Tool | Tabs | – | H1 | M | mittel | offen |

## Phase 7 – Button mit offenen Tabs, Sortieren, Filtern, gespeicherte Gruppen

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| O1 | Button mit Zahl der offenen Tabs und Andeutung eines Drop-downs, im Stil der Tabs von Zotero, Bedienlogik wie der Button von Better Annotations in der Werkzeugleiste; Position links vor der Bibliothek oder rechts | Organisieren | an; rechts | F3 | S | niedrig | offen |
| O2 | Klick: Liste aller Tabs zum Auswählen → neue oder vorhandene Gruppe | Organisieren | – | O1, G1 | M | niedrig | offen |
| O3 | Sortieren: alphabetisch, Autor, Jahr, zuletzt verwendet, Reihenfolge des Öffnens; auf- und absteigend (ändert die Reihenfolge) | Organisieren | – | O1 | M | niedrig | offen |
| O4 | Filtern: Tabs ausblenden nach Text, Sammlung, Tag, Typ, Gruppe | Organisieren | – | O1 | M | mittel | offen |
| S1 | Gespeicherte Gruppen wie Lesezeichenordner: Gruppe speichern, später wieder öffnen; im Schnellmenü des Buttons, im Kontextmenü öffnen, umbenennen, ändern, löschen | Organisieren | an | O1, F4 | M | niedrig | offen |
| O5 | Sortieren nach Lesezeit (Daten eines externen Plugins) | Organisieren | – | O3 | M | mittel | zurückgestellt |

## Phase 8 – Sammlungen und Automatik

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| A1 | Kontextmenü einer Sammlung: „Alle öffnen“ und „Als Gruppe öffnen“ mit Icon; Cursor springt ins Namensfeld der neuen Gruppe; Nachfrage ab einer Anzahl | Gruppen | an; Nachfrage ab 20 | G2, F2 | M | mittel | offen |
| A2 | Automatisch gruppieren nach Sammlung oder Untersammlung | Organisieren | aus | G1, A1 | M | mittel | offen |
| A3 | Automatisch gruppieren nach gewählten Tags | Organisieren | aus | G1 | M | mittel | offen |
| A4 | Automatisch gruppieren nach Profil oder Label von Better Annotations | Organisieren | aus | G1, Better Annotations | M | mittel | offen |
| A5 | Zuordnung nach den meisten übereinstimmenden Tags | – | – | A3 | M | mittel | zurückgestellt |

## Phase 9 – Fenster

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| W1 | Tab aus der Tableiste ziehen → Dokument in neuem Fenster (Zotero 11: Zoteros Herausziehen) | Tabs | aus | F3 | M | hoch | offen |
| W2 | Tableiste in Dokumentfenstern, damit sich Fenster koppeln lassen | Tabs | aus | W1, F3 | L | hoch | offen |
| W3 | Tab aus einem Dokumentfenster zurück auf die Tableiste des Hauptfensters ziehen: Dokument öffnet sich dort und schließt sich im anderen Fenster | Tabs | – | W2 | M | hoch | offen |

## Phase 10 – Abschluss

| ID | Funktion | Kategorie | Standard | Abhängig von | Aufwand | Risiko | Status |
|---|---|---|---|---|---|---|---|
| Z1 | Test und Feinschliff unter Zotero 11 (stabil), strict_max_version prüfen | – | – | alle | M | hoch | offen |
| K1 | Tastenkürzel: Gruppe ein-/ausklappen, nächste Gruppe, Tab anpinnen | – | – | G1, P1 | S | niedrig | zurückgestellt (ans Ende) |
| E1 | Einstellungen exportieren und importieren | Erweitert | – | F1 | S | niedrig | offen |
| E2 | Zurücksetzen auf Standard je Karte (↺ im Kartenkopf, sichtbar bei geänderten Werten) und je Reiter (Button am Ende des Reiters) | alle Reiter | – | F1 | S | niedrig | im Test |
| L1 | Logo von Better Tabs im Designsystem „Better for Zotero“ (derzeit vorläufiges Icon) | – | – | – | S | niedrig | offen |

## Ideen ohne Termin

- Neue Tabs in der Gruppe des aktiven Tabs öffnen.
- Doppelt geöffnete Dokumente markieren oder schließen.
