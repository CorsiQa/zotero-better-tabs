# Better Tabs – Dokumentation

Diese Dokumentation beschreibt Better Tabs 1.0.0-beta.1 für Zotero 10 und 11. Die [README](../README.md) gibt einen Überblick (auf Englisch); diese Seite erklärt jede Funktion und jede Einstellung. [English version](README.md).

Wege in den Einstellungen stehen als **Reiter → Karte → Option**. Einstellungen mit dem Zusatz *erweitert* erscheinen nur, solange oben in den Einstellungen **Erweiterte Einstellungen** eingeschaltet ist.

## Inhalt

- [Installation](#installation)
- [Erste Schritte](#erste-schritte)
- [Die Tableiste](#die-tableiste)
- [Gruppen](#gruppen)
- [Angepinnte Tabs und Gruppen](#angepinnte-tabs-und-gruppen)
- [Tooltips und Vorschauen](#tooltips-und-vorschauen)
- [Tab-Übersicht](#tab-übersicht)
- [Dokumente in Fenstern](#dokumente-in-fenstern)
- [Sammlungen und automatisches Gruppieren](#sammlungen-und-automatisches-gruppieren)
- [Rückgängig und zuletzt geschlossene Tabs](#rückgängig-und-zuletzt-geschlossene-tabs)
- [Tastenkürzel](#tastenkürzel)
- [Die Einstellungen](#die-einstellungen)
- [Einstellungen: Tabs](#einstellungen-tabs)
- [Einstellungen: Gruppen](#einstellungen-gruppen)
- [Einstellungen: Einblendungen](#einstellungen-einblendungen)
- [Einstellungen: Allgemein](#einstellungen-allgemein)
- [Einstellungen: Über](#einstellungen-über)
- [Updates](#updates)
- [Sprachen](#sprachen)
- [Daten und Datenschutz](#daten-und-datenschutz)
- [Fehlerbehebung](#fehlerbehebung)

## Installation

1. Lade `better-tabs-<version>.xpi` aus dem [neuesten Release](https://github.com/CorsiQa/zotero-better-tabs/releases/latest) herunter. In Firefox klickst du mit der rechten Maustaste auf den Link und wählst **Ziel speichern unter**, damit Firefox die Datei nicht selbst installiert.
2. Öffne in Zotero **Werkzeuge → Plugins**.
3. Ziehe die Datei in das Fenster, oder klicke auf das Zahnrad und wähle **Plugin aus Datei installieren…**.

Better Tabs braucht Zotero 10 oder 11 und läuft unter Windows, macOS und Linux. Zotero installiert neue Versionen automatisch.

## Erste Schritte

1. Ziehe einen Tab auf die Mitte eines anderen Tabs und warte, bis er leuchtet. Beide bilden eine Gruppe, und ihr Namensfeld öffnet sich. Tippe einen Namen und drücke die Eingabetaste, oder drücke Esc, um die Gruppe ohne Namen zu behalten.
2. Klicke auf den Gruppen-Tab, um die Gruppe einzuklappen. Zeige auf die eingeklappte Gruppe, um die Liste ihrer Tabs zu sehen.
3. Klicke mit der rechten Maustaste auf einen Tab und wähle **Tab anheften**.
4. Klicke auf die Zahl am rechten Ende der Tableiste, um die Tab-Übersicht zu öffnen, und tippe, um zu suchen.
5. Öffne **Bearbeiten → Einstellungen** (macOS: **Zotero → Einstellungen**) und wähle **Better Tabs**, um Beschriftungen, Darstellung und Funktionen zu ändern. Die Vorschau oben zeigt jede Änderung sofort.

## Die Tableiste

Better Tabs zeichnet im Hauptfenster von Zotero eine eigene Tableiste im Aussehen von Zotero. Zoteros eigene Tableiste bleibt verborgen, solange sie eingeschaltet ist. Alles, was Zoteros Tableiste kann, funktioniert gleich: Auswählen, Schließen (auch mit der mittleren Maustaste), Zoteros Kontextmenü, Umsortieren durch Ziehen, die Tastatur und der Button zum Vorlesen.

**Beschriftung.** Ein Tab zeigt standardmäßig eine kurze Zitation: Block et al. (2021), Butticè und Vismara (2022). Ab drei Autoren steht „et al.“; eine lange Zitation nennt alle Autoren. Statt der Zitation kann ein Tab Bausteine in einer Reihenfolge deiner Wahl zeigen (Autoren, Jahr, Titel, Kurztitel, Publikation) oder Zoteros eigene Beschriftung. Die Beschriftung gilt für die Tableiste und die Listen von Better Tabs.

**Breite.** Mit der Breite **Flexibel** wachsen und schrumpfen die Tabs mit dem Platz im Fenster, in Grenzen, die der Größe der Tableiste folgen (klein 80–165 px, normal 90–180 px, groß 110–215 px). Würden die Tabs schmaler als die kleinste Breite, scrollt die Tableiste. Mit **Bereich** legst du die kleinste und die größte Breite selbst fest.

**Bibliotheks-Tab.** Der erste Tab zeigt die gewählte Bibliothek oder Sammlung, auf Wunsch mit ihrem Pfad, zum Beispiel Meine Bibliothek › Crowdfunding. Seine Breite folgt dem Platz in der Tableiste; ist seine Beschriftung abgeschnitten, klappt er beim Hovern auf. Er kann auch ein quadratischer Button sein.

**Mehrere Tabs auf einmal.** Strg-Klick (macOS: Cmd-Klick) markiert einzelne Tabs, Umschalt-Klick einen Bereich; ein Klick ohne Taste oder Esc hebt die Markierung auf. Markierte Tabs werden zusammen verschoben, gruppiert und geschlossen.

**Lesefortschritt.** Eine dünne Linie in jedem Tab zeigt, wie weit du gelesen hast: aus der Scrollposition in PDFs und Schnappschüssen, sonst aus der zuletzt gelesenen Seite. Die Funktion ist erweitert und standardmäßig aus (**Tabs → Lesefortschritt**).

**Zurück zu Zotero.** **Allgemein → Tableiste von Better Tabs** schaltet die Tableiste von Better Tabs aus: Zoteros Tableiste kommt sofort zurück, auch nach einem Neustart. Gruppen und angepinnte Tabs bleiben erhalten und kommen wieder, wenn du sie einschaltest. Bei wiederholten Fehlern schaltet Better Tabs von selbst auf Zoteros Tableiste zurück.

## Gruppen

Eine Gruppe fasst Tabs unter einem Namen und einer Farbe zusammen. Ihre Tabs stehen immer beieinander, hinter dem Gruppen-Tab.

**Eine Gruppe bilden.**
- Ziehe einen Tab auf die Mitte eines anderen Tabs und warte, bis er leuchtet (standardmäßig 300 ms); am Mauszeiger erscheint ein „+“.
- Klicke mit der rechten Maustaste auf einen Tab und wähle **Neue Gruppe mit diesem Tab** oder **Zu Gruppe hinzufügen ▸**.
- Markiere mehrere Tabs und nutze das Kontextmenü, das Tastenkürzel oder die Tab-Übersicht.

Eine neue Gruppe hat keinen Namen; ihr Namensfeld öffnet sich sofort. Eine Gruppe ohne Namen erscheint als Quadrat mit dem Gruppensymbol oder, solange das Symbol aus ist, mit der Zahl ihrer Tabs. Listen nennen sie „Unbenannte Gruppe“.

**Tabs hinein und hinaus.** Lege einen Tab zwischen zwei Tabs einer Gruppe ab, um ihn hinzuzufügen; ziehe ihn aus der Gruppe heraus, um ihn zu entfernen. Gruppen bewegen sich als Ganzes, wenn du ihren Gruppen-Tab ziehst.

**Einklappen.** Ein Klick auf den Gruppen-Tab klappt die Gruppe ein oder aus. Zeige auf eine eingeklappte Gruppe, um ihre Tabs in einer Liste zu sehen (die vertikalen Tabs); dort kannst du Tabs öffnen, umsortieren und herausziehen. Ein Tab einer eingeklappten Gruppe, den du auswählst, zum Beispiel in der Liste, erscheint neben dem Gruppen-Tab, und die Gruppe bleibt eingeklappt.

**Gruppenmenü.** Ein Rechtsklick auf den Gruppen-Tab macht seinen Namen zum Textfeld und öffnet darunter ein Menü: acht Farben der Palette und ein Feld für eine eigene Farbe, **Einklappen**/**Ausklappen**, **Gruppe anheften**, **Gruppe auflösen**, **Gruppe schließen**, **Gruppe speichern** (mit eingeschalteten gespeicherten Gruppen), **Als Sammlung speichern** und, solange es etwas rückgängig zu machen gibt, **Rückgängig**. Das Menü schließt sich, sobald du woanders klickst.

**Schließen-Button.** Ruht der Mauszeiger auf einem Gruppen-Tab (standardmäßig 1 s), erscheint an der Stelle des Gruppensymbols Zoteros Schließen-Button. Ein Klick schließt die ganze Gruppe, nach einer Rückfrage, die du abschalten kannst.

**Gespeicherte Gruppen** (standardmäßig aus, **Gruppen → Gespeicherte Gruppen**). Speichere eine Gruppe über ihr Menü, oder lass **Gruppe schließen** sie speichern. Gespeicherte Gruppen stehen in der Tab-Übersicht unter den offenen Tabs und im Aktionsmenü unter **Gespeicherte Gruppe öffnen ▸**. Ein Klick öffnet die Gruppe wieder oder springt zu ihr, wenn sie offen ist; ihr Kontextmenü aktualisiert, benennt um oder löscht sie.

**Gruppen nach einem Neustart.** Gruppen und angepinnte Tabs gehören zu den Papern, nicht zu den Tabs. Stellt Zotero seine Tabs nach einem Neustart wieder her, sind die Gruppen wie vorher. Eine Gruppe, deren Paper alle geschlossen sind, verschwindet; speichere sie vorher, wenn du sie später wieder öffnen willst.

**Darstellung.** Unter **Gruppen → Darstellung** wählst du, wie der Gruppen-Tab und die Tabs einer Gruppe gekennzeichnet sind: ein Punkt, eine Leiste links oder unten, eine durchgehende Linie unter allen Tabs, ein Rahmen, eine helle oder volle Füllung und weitere. Jede Kennzeichnung sieht allein und in Kombination gleich aus. Dort stellst du auch das Gruppensymbol, die Anzahl der Tabs, die Palette und eigene Farben ein.

## Angepinnte Tabs und Gruppen

Angepinnte Tabs stehen am Rand der Tableiste als kleine Quadrate mit ihrem Symbol, in der Reihenfolge, in der du sie angepinnt hast.

- **Tab anheften:** Rechtsklick und **Tab anheften**, das Tastenkürzel oder Ziehen in den Bereich der angepinnten Tabs. Herausziehen löst ihn.
- **Gruppe anheften:** **Gruppe anheften** in ihrem Menü. Eine angepinnte Gruppe ist ein Quadrat mit dem Gruppensymbol, ihrem Anfangsbuchstaben, der Zahl ihrer Tabs oder nichts (**Gruppen → Angepinnte Gruppen → Symbol**, erweitert), oder ein Tab mit ihrem Namen.
- **Aufklappen beim Hovern:** Zeige auf einen angepinnten Tab, um ihn in voller Größe zu sehen, oder auf eine angepinnte Gruppe, um ihren Namen und die Liste ihrer Tabs zu sehen. Das aufklappende Element schiebt die übrigen Tabs zur Seite oder liegt über ihnen (**Verschieben** oder **Überlagern**).
- **Der offene Tab einer angepinnten Gruppe** steht neben der Gruppe und hebt sie mit einem Ring, einer kräftigeren Füllung oder einer Leiste unten hervor.
- **Schließen:** Angepinnte Tabs und Gruppen haben keinen eigenen Schließen-Button. Ruht der Mauszeiger auf ihnen, erscheint Zoteros Schließen-Button, und Better Tabs fragt, bevor es sie schließt.

## Tooltips und Vorschauen

**Tooltip.** Better Tabs ersetzt Zoteros Tooltip eines Tabs durch einen eigenen, nach der Verzögerung unter **Allgemein → Zeiten und Animationen** (standardmäßig 250 ms). Er hat zwei Zeilen mit Bausteinen deiner Wahl: standardmäßig den Titel fett, darunter Autoren, Jahr und Publikation. Stattdessen lässt sich Zoteros eigener Tooltip wählen.

**Vorschau.** Unter den Angaben zeigt der Tooltip eine Vorschau des PDFs: standardmäßig den Ausschnitt der ersten Seite ab dem Titel, oder die ganze Seite. Deckblätter, die Verlage oder Repositorien voranstellen, werden übersprungen. Die Bilder entstehen mit Zoteros eigener PDF-Darstellung und bleiben auf der Festplatte, damit sie beim nächsten Mal sofort erscheinen; ändert sich die Datei, entstehen sie neu. Vorschauen gibt es nur für PDFs.

**Im Paper scrollen.** Bewege den Mauszeiger vom Tab auf die Vorschau und scrolle mit dem Mausrad durch alle Seiten, wie im Reader. Unten links steht die Seitenzahl. Mit **Beim Scrollen vergrößern** (erweitert) wächst die Vorschau nach ein paar Zeilen.

**Eigene Vorschau.** Klicke mit der rechten Maustaste auf den Tab eines offenen PDFs und wähle **Vorschau festlegen …**. Ziehe einen Rahmen über den Teil der Seite, den der Tab zeigen soll, zum Beispiel eine Abbildung; das Mausrad blättert, Esc bricht ab. **Vorschau zurücksetzen** kehrt zum Standard zurück.

## Tab-Übersicht

Der Button am rechten Ende der Tableiste (oder links vor dem Bibliotheks-Tab) hat zwei Teile: Der Stapel öffnet das Aktionsmenü, die Zahl mit dem Pfeil die Liste aller Tabs. Zoteros eigenes „Alle Tabs auflisten“ und sein Tastenkürzel öffnen die Liste von Better Tabs.

**Die Liste** zeigt alle Tabs in ihrer Reihenfolge, mit den Gruppen als Überschriften. Ein Klick wählt einen Tab aus. Markiere mehrere Tabs (Strg/Cmd-Klick, Umschalt-Klick, Leertaste), um sie zusammen zu gruppieren oder zu schließen.

**Suche.** Tippe in das Suchfeld. Die Lupe öffnet die Wahl, worin gesucht wird:

| Suchen in | Findet |
|---|---|
| Beschriftung der Tabs | Die Beschriftung des Tabs (Standard) |
| Titel, Verfasser, Jahr | Diese Felder des Eintrags |
| Alle Felder und Tags | Jedes Feld und jeden Tag des Eintrags |
| Annotationen und Notizen | Text, Kommentare und Tags von Annotationen und Notizen |
| Text der Dokumente | Den Volltext, wenn Zotero ihn indexiert hat |
| Alles | Alles oben Genannte |

Treffer in der Beschriftung sind hervorgehoben; Tabs, deren Treffer nur in ihren Feldern liegt, sind als Ganzes markiert. Tabs ohne Treffer sind in der Liste und in der Tableiste ausgeblendet, bis die Suche leer ist.

**Sortieren** (neben dem Suchfeld): nach Titel, Autor, Jahr, zuletzt verwendet, Reihenfolge des Öffnens oder Anzahl der Annotationen, auf- oder absteigend. Gruppen bleiben an ihrem Platz und werden in sich sortiert; angepinnte Tabs bleiben. **Sortierung aufheben** stellt die Reihenfolge vor dem ersten Sortieren wieder her. Sortieren lässt sich rückgängig machen.

**Filtern** (neben dem Suchfeld): Tabs ausblenden nach Gruppe, Sammlung, Anzahl der Annotationen, Eintragsart oder Tag (von Einträgen, Annotationen und Notizen). Innerhalb einer Art muss ein Tab zu einer der Auswahlen passen, über die Arten hinweg zu allen. Der ausgewählte Tab bleibt sichtbar. Ein Punkt am Button zeigt einen aktiven Filter; er gilt bis zum Neustart von Zotero.

**Lesezeit und Rankings** (erweitert, **Einblendungen → Tab-Übersicht**). Mit [Ethereal Style](https://github.com/MuiseDestiny/zotero-style) lassen sich Tabs nach Lesezeit sortieren und filtern, mit Publication Rankings nach den Rankings seiner Spalte (zum Beispiel SJR-Quartile, VHB oder FT50).

**Aktionsmenü** (Klick auf den Stapel): alle Gruppen ein- oder ausklappen, **Tabs gruppieren nach ▸** Sammlung, Untersammlung, **Häufigstem gemeinsamen Tag** oder Eintragsart (nur Tabs, die weder gruppiert noch angepinnt sind; eine gleichnamige Gruppe nimmt sie auf), alle Gruppen auflösen, sortieren, inaktive Tabs entladen, alle Dokumentfenster ins Hauptfenster holen, alle Tabs schließen (außer angepinnten; Rückgängig öffnet sie mit ihren Gruppen wieder), **Zuletzt geschlossen ▸**, **Gespeicherte Gruppe öffnen ▸**, **Arbeitsbereich öffnen ▸**, **Arbeitsbereich speichern …** und **Einstellungen…**.

**Arbeitsbereiche** speichern alle offenen Tabs mit Gruppen, Reihenfolge und angepinnten Tabs unter einem Namen. Ein geöffneter Arbeitsbereich ergänzt die offenen Tabs; gleichnamige Gruppen werden zusammengeführt. Arbeitsbereiche stehen in der Liste unter den offenen Tabs; ihr Kontextmenü öffnet, aktualisiert, benennt um oder löscht sie.

**Suchfeld in der Tableiste** (standardmäßig aus, **Einblendungen → Tab-Übersicht → Suchfeld herausziehbar**). Ziehe das Suchfeld aus dem Button heraus; es bleibt dann in der Tableiste, und Tippen öffnet die Liste darunter.

## Dokumente in Fenstern

Diese Funktion ist standardmäßig aus (**Tabs → Fenster**).

- **Tab herausziehen:** Lege einen Tab außerhalb des Fensters oder deutlich unterhalb der Tableiste ab. Sein Paper öffnet sich in einem eigenen Fenster an der Stelle des Ablegens, an derselben Stelle im Text. Markierte Tabs und ganze Gruppen gehen zusammen; angepinnte Tabs bleiben.
- **Zotero 10:** Dokumentfenster bekommen die Tableiste von Better Tabs, mit denselben Beschriftungen, derselben Größe und denselben Tooltips. Ziehe einen Tab darauf, um die Fenster zu einer Fenstergruppe zu verbinden: Die Fenster teilen Platz und Größe, nur das gewählte ist sichtbar. Strg+Tab und Strg+Bild ab wechseln, Strg/Cmd+W schließt ein Paper, der Schließen-Button des Fensters die ganze Gruppe. Das Kontextmenü eines Tabs holt ihn ins Hauptfenster oder verschiebt ihn in ein neues Fenster. Fenstergruppen bleiben nach einem Neustart erhalten.
- **Zotero 11:** Ein herausgezogener Tab öffnet ein neues Hauptfenster mit der Tableiste von Better Tabs. Tabs wandern durch Ziehen zwischen den Fenstern.
- **Zurück:** Ziehe einen Tab aus einem Dokumentfenster auf die Tableiste des Hauptfensters, oder wähle **Alle Dokumentfenster ins Hauptfenster holen** im Aktionsmenü.

## Sammlungen und automatisches Gruppieren

**Eine Sammlung öffnen.** Das Kontextmenü einer Sammlung hat **Alle öffnen** und **Als Gruppe öffnen**. Für jeden Eintrag öffnet Better Tabs den besten Anhang (PDF, EPUB, Webseite). Ab 20 Dokumenten fragt es nach; Untersammlungen lassen sich einbeziehen (beides erweitert, **Allgemein → Menüs**). **Als Gruppe öffnen** benennt die Gruppe nach der Sammlung.

**Automatisch gruppieren** (standardmäßig aus, **Gruppen → Automatisch gruppieren**). Tabs, die du öffnest, kommen in eine Gruppe ihrer Sammlung (der obersten oder der direkten), des ersten passenden Tags aus einer Liste deiner Wahl oder, mit Better Annotations, ihres Farbprofils oder des Labels, das in ihren Annotationen am häufigsten vorkommt. Gruppiert werden nur Tabs, die nach dem Start von Zotero geöffnet werden und noch in keiner Gruppe sind; Gruppen, die du selbst gebildet hast, bleiben, wie sie sind.

**Als Sammlung speichern.** Das Gruppenmenü speichert die Einträge einer Gruppe als neue Sammlung.

## Rückgängig und zuletzt geschlossene Tabs

Jede Änderung an Gruppen und angepinnten Tabs lässt sich rückgängig machen: Drücke Strg+Z (macOS: Cmd+Z) außerhalb eines Textfelds, oder wähle **Rückgängig** im Kontextmenü eines Tabs. Im Reader wägt Better Tabs seine letzte Änderung gegen die letzte Änderung des Readers an Annotationen ab und macht die spätere rückgängig. Unter Zotero 11 erscheinen die Schritte von Better Tabs auch unter **Bearbeiten → Rückgängig**. Strg/Cmd+Z öffnet auch einen gerade geschlossenen Tab wieder, in seiner Gruppe. Better Tabs behält standardmäßig 30 Schritte (**Allgemein → Rückgängig**, erweitert).

**Zuletzt geschlossen** (Aktionsmenü): die letzten 20 geschlossenen Tabs und Gruppen, mit ihrer Beschriftung und ihrem Tooltip. Ein Klick öffnet sie an der Stelle wieder, an der du aufgehört hast, Gruppen mit Name und Farbe. Die Liste gilt bis zum Neustart von Zotero.

## Tastenkürzel

Alle Tastenkürzel lassen sich unter **Allgemein → Tastenkürzel** ändern: Ein Klick auf ein Kürzel nimmt ein neues auf, × entfernt es, ↺ stellt den Standard wieder her. Ein Hinweis erscheint, wenn Zotero oder Better Tabs eine Kombination schon belegt. Kürzel folgen dem Tastaturlayout (dem Buchstaben auf der Taste, nicht ihrer Lage). Die Menüs von Better Tabs zeigen sie wie Zoteros Menüs.

| Aktion | Standard (Windows, Linux) | Standard (macOS) |
|---|---|---|
| Tabs durchsuchen | Strg+Umschalt+E | Cmd+Umschalt+E |
| Gruppe des Tabs ein-/ausklappen | Strg+Umschalt+U | Cmd+Umschalt+U |
| Alle Gruppen ein-/ausklappen | Strg+Umschalt+J | Cmd+Umschalt+J |
| Zur nächsten Gruppe | Strg+Alt+→ | Cmd+Alt+Bild ab |
| Zur vorigen Gruppe | Strg+Alt+← | Cmd+Alt+Bild auf |
| Alle Gruppen einklappen | Strg+Alt+↑ | Cmd+Alt+↑ oder Cmd+Alt+Pos1 |
| Alle Gruppen ausklappen | Strg+Alt+↓ | Cmd+Alt+↓ oder Cmd+Alt+Ende |
| Letzte Änderung an Gruppen rückgängig machen | Strg+Z | Cmd+Z |
| Neue Gruppe, aus der Gruppe entfernen, anheften oder lösen, alle Gruppen auflösen, zuletzt geschlossenen Tab wieder öffnen, Arbeitsbereich speichern, inaktive Tabs entladen, alle Fenster zurückholen, alle Tabs schließen | keins | keins |

Belegt Zotero einen Standard schon (wie Cmd+Alt+Pfeile für seine Tabs unter macOS), nimmt Better Tabs den nächsten Kandidaten der Liste. Strg/Cmd+Z wirkt nur außerhalb von Textfeldern und nur, solange es etwas rückgängig zu machen gibt; das Rückgängig in Textfeldern bleibt, wie es ist.

## Die Einstellungen

Öffne **Bearbeiten → Einstellungen** (macOS: **Zotero → Einstellungen**) und wähle **Better Tabs**, oder nutze **Ansicht → Einstellungen von Better Tabs…** oder **Einstellungen…** im Aktionsmenü.

- **Kopf:** Version, **Nach Updates suchen**, die Sprache von Better Tabs und der Schalter **Erweiterte Einstellungen**. Solange der Schalter aus ist, sind Feinwerte und seltene Varianten verborgen; ein verborgener Wert, der vom Standard abweicht, wirkt weiter, und ein Punkt am Schalter und an der Karte zeigt es.
- **Reiter:** Tabs, Gruppen, Einblendungen, Allgemein und Über. Jede Karte ist eine Funktion; der Schalter in ihrem Kopf schaltet sie ein und aus und behält ihre Werte.
- **Vorschau der Tableiste:** oben auf den Reitern Tabs, Gruppen, Einblendungen und Allgemein. Sie zeigt jede Änderung sofort und bewegt sich wie die Tableiste: Gruppen-Tabs klappen ein, angepinnte Elemente klappen auf. Zeige auf ein Element, um zu sehen, welche Karten es ändern; ein Klick führt zur ersten. In Auswahllisten erscheint der Eintrag unter dem Mauszeiger in der Vorschau.
- **Zurücksetzen:** ↺ im Kopf einer Karte setzt ihre Werte auf den Standard zurück; **Diesen Reiter auf Standard zurücksetzen…** am Ende eines Reiters und **Alle Einstellungen zurücksetzen…** unter Allgemein setzen mehr zurück.

## Einstellungen: Tabs

### Beschriftung

| Option | Standard | |
|---|---|---|
| Beschriftung | Autoren und Jahr | Autoren und Jahr, Wie in Zotero, Bausteine |
| Bausteine | Jahr, Titel | Mit **Bausteine**: Autoren, Jahr, Titel, Kurztitel, Publikation, in deiner Reihenfolge |
| Trennzeichen *(erweitert)* | · | ·, –, Komma oder Leerzeichen zwischen den Bausteinen |
| Autoren | Kurz | Kurz: „et al.“ ab drei Autoren; lang: alle Autoren |
| Symbol | Eintragsart | Eintragsart des übergeordneten Eintrags, Dateityp (PDF, EPUB, Schnappschuss) oder keins |

### Größe und Form

| Option | Standard | |
|---|---|---|
| Größe der Tableiste | Normal | Klein, normal, groß: Schrift, Höhe der Tabs und Größe der Buttons zusammen |
| Breite | Flexibel | Flexibel, oder Bereich mit kleinster und größter Breite (standardmäßig 100 und 200 px; Regler 60–300 px, Felder 40–600 px) |
| Zweizeilig | aus | Zwei Zeilen Text mit etwas kleinerer Schrift |
| Tabs umranden | aus | Ein grauer Rahmen um jeden Tab; Breite 1–3 px und Deckkraft 5–100 % *(erweitert)* |
| Schatten des ausgewählten Tabs | an | |

### Anordnung

| Option | Standard | |
|---|---|---|
| Tabs | Links | Tabs links- oder rechtsbündig; der Bibliotheks-Tab bleibt links |
| Position der angepinnten Tabs *(erweitert)* | Links | |
| Trennlinie nach dem Bibliotheks-Tab *(erweitert)* | aus | |
| Trennlinie zwischen Bibliotheks-Tab und angepinnten Tabs *(erweitert)* | aus | Nur solange angepinnte Tabs vorne stehen |
| Trennlinie nach den angepinnten Tabs | an | |

### Angepinnte Tabs

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | |
| Aufklappen beim Hovern | Verschieben | Verschieben, Überlagern, Aus |

### Fenster

| Option | Standard | |
|---|---|---|
| Schalter der Karte | aus | |
| Herausziehen öffnet ein Fenster | an | Siehe [Dokumente in Fenstern](#dokumente-in-fenstern) |
| Tableiste in Dokumentfenstern | an | Zotero 10 |

### Lesefortschritt *(erweitert)*

| Option | Standard | |
|---|---|---|
| Schalter der Karte | aus | |
| Darstellung | Leiste | Leiste ab dem Anfang, Punkt an der Lesestelle, sichtbarer Ausschnitt oder den ganzen Tab einfärben |
| Einfärben | Fortschritt | Mit „Tab einfärben“: bis zur Lesestelle oder den sichtbaren Ausschnitt |
| Position | Oben | Oben oder unten im Tab |
| Stärke | 2 px | 1–3 px |
| Hintergrundlinie | an | |
| Farbe | Akzentfarbe | Akzentfarbe, Grau oder eine eigene Farbe |
| Deckkraft | 100 % | 10–100 % |
| Mindestgröße | 6 px | 2–40 px, damit lange Dokumente sichtbar bleiben |

## Einstellungen: Gruppen

### Gruppen

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | Gruppen an oder aus |
| Gruppieren durch Ziehen | an | Ein Tab auf der Mitte eines anderen bildet eine Gruppe |
| Tab einer eingeklappten Gruppe daneben zeigen | an | Sonst klappt die Gruppe auf |
| Schließen-Button beim Verweilen | an | Auch an angepinnten Tabs und Gruppen; Verzögerung unter Allgemein |
| Rückfrage | an | |

### Darstellung

| Option | Standard | |
|---|---|---|
| Gruppen-Tab | Helle Füllung | Keine, Punkt, Leiste links, Leiste unten, Rahmen innen, Helle Füllung, Füllung; *erweitert:* Quadrat, Rahmen außen, Schein, Farbiges Gruppensymbol, Farbiger Text |
| Tabs der Gruppe | Durchgehende Linie | Keine, Punkt, Leiste links, Leiste unten, Durchgehende Linie, Rahmen innen, Helle Füllung; *erweitert:* Quadrat, Rahmen außen, Rahmen durchgehend, Füllung, Fläche hinter der Gruppe, Schein, Farbiges Dokumentsymbol, Farbiger Text, Farbiger ausgewählter Tab, Zusammenhängende Tabs |
| Gruppen-Tab eingeklappt *(erweitert)* | Wie ausgeklappt | Oder eine der Kennzeichnungen oben |
| Stärke *(erweitert)* | 2 px | Fünf Stufen von 1 bis 3 px |
| Deckkraft *(erweitert)* | 100 % | 10–100 % |
| Abstand zwischen Gruppen *(erweitert)* | aus | |
| Symbol | Stapel | Stapel, Tabs, Ebenen, Raster, Ordner, Aus |
| Farbpalette | Better Tabs | Better Tabs, Pastell, Pastell kräftig, Neon, Kräftig, Gedämpft, Erdtöne, Eigene (bis zu acht eigene Farben) |
| Anzahl der Tabs | Aus | Aus, nach dem Namen, als Plakette |
| Einzeln gezeigter Tab | Wie die Gruppe | Wie ein Tab einer eingeklappten Gruppe neben ihrem Gruppen-Tab seine Gruppe zeigt: wie die Gruppe, Rahmen, helle Füllung, Leiste unten |

### Angepinnte Gruppen

| Option | Standard | |
|---|---|---|
| Zeigt | Symbol | Ein Quadrat (Symbol) oder einen Tab mit dem Namen |
| Symbol *(erweitert)* | Gruppensymbol | Gruppensymbol, Anfangsbuchstabe, Anzahl der Tabs, nichts |
| Hervorhebung bei offenem Tab | Ring | Ring, kräftigere Füllung, Leiste unten, keine |
| Aufklappen beim Hovern | Verschieben | Verschieben, Überlagern, Aus |
| Anzahl beim Aufklappen | aus | |

### Automatisch gruppieren

| Option | Standard | |
|---|---|---|
| Schalter der Karte | aus | |
| Gruppieren nach | Sammlung | Sammlung, Untersammlung, Gewählte Tags; mit Better Annotations auch dessen Profil oder Label |
| Tags | leer | Mit **Gewählte Tags**: die Tags in ihrer Reihenfolge; der erste passende gilt |

### Gespeicherte Gruppen

| Option | Standard | |
|---|---|---|
| Schalter der Karte | aus | |
| Beim Schließen speichern | an | **Gruppe schließen** speichert die Gruppe |

## Einstellungen: Einblendungen

### Tooltip

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | |
| Anzeige | Better Tabs | Der Tooltip von Better Tabs oder der von Zotero |
| Zeile 1 (fett) | Titel | Bausteine: Autoren, Jahr, Titel, Kurztitel, Publikation, Zitation |
| Zeile 2 | Autoren, Jahr, Publikation | |
| Mit dem Tooltip zeigen *(erweitert)* | an | Die Vorschau erscheint zusammen mit dem Tooltip |
| Autoren *(erweitert)* | Lang | |

### Vorschau

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | |
| Größe | Ausschnitt | Ausschnitt der ersten Seite ab dem Titel oder die ganze Seite |
| Breite und Höhe des Ausschnitts *(erweitert)* | 360 × 180 px | Breite 160–560 px, Höhe 80–600 px |
| Breite der ganzen Seite *(erweitert)* | 260 px | 160–560 px |
| Im Dokument scrollen | an | |
| Seitenzahl *(erweitert)* | an | |
| Beim Scrollen vergrößern *(erweitert)* | Aus | Aus, 1,5×, 2×, 3×; höchstens 90 % des Fensters |

### Vertikale Tabs

Die Liste einer eingeklappten oder angepinnten Gruppe.

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | |
| Größe | Normal | Klein oder normal |
| Breite *(erweitert)* | Passend | Passend (180–480 px) oder Fest (standardmäßig 280 px; auch durch Ziehen am rechten Rand der Liste) |
| Viele Tabs *(erweitert)* | Scrollen | Scrollen oder Spalten |
| Tooltips in der Liste *(erweitert)* | an | |

### Tab-Übersicht

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | Aus: Zoteros Button für die Liste der Tabs |
| Position | Rechts | Rechts, oder links vor dem Bibliotheks-Tab |
| Breite *(erweitert)* | 380 px | 300–720 px; auch durch Ziehen am freien Rand der Liste |
| Suchfeld herausziehbar | aus | |
| Suchfeld herausgezogen, seine Breite *(erweitert)* | an, 180 px | 170–300 px |
| Suchen in | Beschriftung der Tabs | Siehe [Tab-Übersicht](#tab-übersicht) |
| Nach Lesezeit sortieren und filtern *(erweitert)* | aus | Braucht Ethereal Style |
| Nach Ranking sortieren und filtern *(erweitert)* | aus | Braucht Publication Rankings |

### Bibliotheks-Tab

| Option | Standard | |
|---|---|---|
| Darstellung | Tab | Tab oder Quadrat |
| Breite *(erweitert)* | Flexibel | Flexibel, Fest (standardmäßig 180 px; auch durch Ziehen am rechten Rand), Passend |
| Pfad der Sammlung | an | |
| Aufklappen beim Hovern | Verschieben | Verschieben, Überlagern, Aus |

## Einstellungen: Allgemein

### Farben *(erweitert)*

| Option | Standard | |
|---|---|---|
| Akzentfarbe | Zotero-Blau | Zotero-Blau, Tab Teal, Grau oder eine eigene Farbe: markierte Tabs, Linie und Ziel beim Ziehen, Treffer der Suche, Lesefortschritt |
| Symbole | Akzentfarbe | Farbe von Bibliothekssymbol und Stapel: Akzentfarbe, Zotero-Blau, Tab Teal, Grau oder eigene |

### Zeiten und Animationen

| Option | Standard | |
|---|---|---|
| Einblenden nach | 250 ms | Für alles, was beim Hovern erscheint: Tooltip, Vorschau, Liste einer Gruppe, Aufklappen (0–1000 ms) |
| Für jedes Element einzeln *(erweitert)* | aus | Eigene Verzögerungen für Tooltip, Vorschau, Liste und Aufklappen |
| Ausblenden nach *(erweitert)* | 250 ms | |
| Schließen-Button nach | 1000 ms | 500–10 000 ms |
| Gruppieren beim Ziehen nach *(erweitert)* | 300 ms | 100–1000 ms |
| Animationen | an | Ein- und Ausklappen, Aufklappen, Listen |
| Dauer der Animationen *(erweitert)* | 160 ms | 50–400 ms |
| Trotzdem animieren | an | Auch wenn das System reduzierte Bewegung verlangt; nach der Installation erscheint dann einmalig ein Hinweis |

### Tastenkürzel

Schalter der Karte an. Siehe [Tastenkürzel](#tastenkürzel).

### Menüs

Jeder Eintrag, den Better Tabs in Zoteros Menüs ergänzt, lässt sich abschalten; alle sind standardmäßig an. Eine Trennlinie verschwindet mit dem letzten Eintrag ihres Teils.

| Menü | Einträge |
|---|---|
| Kontextmenü eines Tabs | Tab anheften / lösen, Neue Gruppe mit diesem Tab, Zu Gruppe hinzufügen ▸, Aus Gruppe entfernen, Markierte Tabs schließen, Rückgängig, Vorschau festlegen / zurücksetzen |
| Kontextmenü einer Sammlung | Alle öffnen, Als Gruppe öffnen; *erweitert:* Untersammlungen einbeziehen (aus), Nachfragen ab (Dokumente) (20) |
| Menü „Ansicht“ | Aktionen von Better Tabs ▸, Einstellungen von Better Tabs… |

### Rückgängig

Schalter der Karte an; *erweitert:* Schritte (30).

### Tableiste von Better Tabs

| Option | Standard | |
|---|---|---|
| Schalter der Karte | an | Aus: Zoteros Tableiste, auch nach einem Neustart; Gruppen und angepinnte Tabs bleiben erhalten |
| Ein-/Aus-Button in der Tableiste | aus | Ein Button mit dem Ein-/Aus-Symbol am rechten Rand der Tableiste, der sofort zu Zoteros Tableiste wechselt |

### Sicherung

**Exportieren…** speichert alle Einstellungen von Better Tabs samt Tastenkürzeln in einer JSON-Datei. **Importieren…** lädt eine solche Datei und ersetzt die Einstellungen auf diesem Computer. Gruppen, angepinnte Tabs und Arbeitsbereiche sind nicht Teil der Datei.

### Zurücksetzen

**Alle Einstellungen zurücksetzen…** setzt jede Einstellung von Better Tabs auf ihren Standard zurück. Gruppen, angepinnte Tabs, gespeicherte Gruppen und Arbeitsbereiche bleiben.

## Einstellungen: Über

Eine Beschreibung von Better Tabs mit Version, unterstützten Zotero-Versionen und Lizenz; die anderen Plugins der Familie Better for Zotero; Links zu dieser Dokumentation, den Release Notes, den Formularen für Fehlerberichte und Wünsche und zum Quellcode; die Danksagung; und der Ordner der Daten mit **Ordner anzeigen**.

## Updates

Zotero sucht nach neuen Versionen seiner Plugins und installiert sie, wenn automatische Updates eingeschaltet sind (**Werkzeuge → Plugins**, Zahnrad). **Nach Updates suchen** im Kopf der Einstellungen sucht sofort; eine Plakette zeigt, wenn eine neue Version bereitsteht oder die Suche fehlgeschlagen ist.

## Sprachen

Englisch, Deutsch, Spanisch, Französisch, Italienisch, Japanisch, Polnisch, Portugiesisch (Brasilien), Russisch, vereinfachtes und traditionelles Chinesisch. Better Tabs folgt der Sprache von Zotero oder der Sprache, die du im Kopf der Einstellungen wählst. Die kurzen Zitationen nutzen das Bindewort, „et al.“ und „o. J.“ der jeweiligen Sprache. Die Übersetzungen stammen von Claude und sind noch nicht von Muttersprachlern geprüft; Verbesserungen sind willkommen ([Anleitung, auf Englisch](../CONTRIBUTING.md#translations)).

## Daten und Datenschutz

Better Tabs legt seine Daten im Ordner `better-tabs` in deinem Zotero-Datenverzeichnis ab (**Über → Daten und Speicherort → Ordner anzeigen**):

| Datei | Inhalt |
|---|---|
| `settings.json` | Die Einstellungen, die vom Standard abweichen |
| `groups.json` | Gruppen, angepinnte Tabs, gespeicherte Gruppen, Arbeitsbereiche und Fenstergruppen, an die Einträge gebunden über Bibliothek und Schlüssel |
| `previews/` | Bilder der Vorschauen; sie entstehen neu, wenn sich eine Datei ändert |
| `settings.json.bak` | Eine Kopie vor einer Änderung des Datenformats |

Zoteros Datenbank bleibt unverändert, außer wenn du eine Gruppe als Sammlung speicherst. Der Ordner bleibt bei der Deinstallation erhalten, damit eine spätere Installation deine Gruppen und Einstellungen wiederfindet; lösche ihn von Hand, wenn du ihn nicht mehr brauchst. Gruppen und Einstellungen werden von Zotero nicht synchronisiert; übertrage die Einstellungen mit **Allgemein → Sicherung**.

Better Tabs sendet keine Daten. Der einzige Netzwerkzugriff ist Zoteros eigene Suche nach Updates für Plugins. Lesezeit und Rankings stammen von den anderen Plugins auf deinem Computer.

## Fehlerbehebung

**Die Tableiste sieht falsch aus oder reagiert nicht.** Schalte **Allgemein → Tableiste von Better Tabs** aus: Zoteros Tableiste kommt sofort zurück. [Melde den Fehler](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml) dann mit der Debug-Ausgabe: **Hilfe → Debug-Ausgabe protokollieren → Aktivieren**, den Fehler wiederholen, dann **Ausgabe anzeigen** und die Zeilen kopieren, die mit `[BetterTabs]` beginnen.

**Ein anderes Plugin verändert die Tabs.** Zotero Tab Groups und die Tab-Funktionen der Pro-Version von Ethereal Style verändern dieselbe Tableiste. Better Tabs zeigt einmalig einen Hinweis und oben in seinen Einstellungen. Schalte Zotero Tab Groups unter **Werkzeuge → Plugins** aus; in Ethereal Style schaltest du die Tab-Funktionen aus und prüfst die eigenen Stile.

**Eine Vorschau ist leer oder veraltet.** Vorschauen gibt es nur für PDFs. Klicke mit der rechten Maustaste auf den Tab und wähle **Vorschau zurücksetzen**; das Bild entsteht neu aus der Datei.

**Eine Gruppe fehlt nach einem Neustart.** Eine Gruppe lebt, solange eines ihrer Paper offen ist. Nutze gespeicherte Gruppen oder Arbeitsbereiche, um Gruppen zu behalten, deren Tabs du schließt.

**Animationen fehlen.** Verlangt das System reduzierte Bewegung, animiert Better Tabs nur mit **Trotzdem animieren** (standardmäßig an) unter **Allgemein → Zeiten und Animationen**.
