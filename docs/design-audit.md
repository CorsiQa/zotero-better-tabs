# Abgleich mit dem Designsystem „Better for Zotero“

Stand: 03.12.2026, Phase 2 abgeschlossen (Iterationen I1–I7). Branch `design/better-for-zotero`, Ausgangspunkt `main` 9aaa963. Alle Empfehlungen aus Phase 1 sind abgestimmt (03.12.2026).

Quellen: Designsystem (Artefakt DpnCfitXwwgqLYxa8bsf1x, Version 1.1: README.md, settings-ui.md), Repo CorsiQa/better-for-zotero 71d7604 (Kit 1.1.0: `kit/family-ui.js`, `kit/family-strings.json`, `design/tokens.json`, `design/family.json`), Better Annotations `design/better-for-zotero` cfe35e0. Rangfolge: Designsystem und Kit vor Better Annotations vor Better Tabs.

Status: offen · geklärt (Entscheidung nötig) · erledigt · Ausnahme (begründet, bleibt).

## 1. Abweichungen aus der Vorgabe (D1–D12)

| ID | Befund im aktuellen Stand | Ort | Status | Lösung |
|---|---|---|---|---|
| D1 | bestätigt: `--btabs-accent: var(--accent-blue, #2e7bd1)`; außerdem `--accent-blue` ohne `--color-accent` in group-panel.js und overview.js | prefs-style.js:26; group-panel.js:282–283; overview.js:46, 52, 142, 143 | erledigt | Kit (`--btabs-accent` aus `Kit.UI.accent`), übrige Dateien auf `var(--color-accent, var(--accent-blue, #4072e5))` |
| D2 | bestätigt: Griff weiß (`--btabs-raise`) mit 1-px-Rahmen | prefs-style.js:289–293 | erledigt | Kit 1.4.0: Spur 4 px bis zum Griff in der Akzentfarbe gefüllt, Griff hell mit 1-px-Linie und kleinem Schatten (wie vorher; Entscheidung 04.12.2026) |
| D3 | bestätigt, sogar fünf Schatten für Schwebendes: Popover `0 10px 30px .25`, ⓘ `0 6px 20px .22`, Vorschau-Tooltip `0 6px 18px .2`, Muster der Vorschau `0 4px 12px .12`; dazu Schatten von Schaltern und Griffen | prefs-style.js:32, 185, 313, 328, 224, 290, 293 | erledigt | Token `shadow-float` für Menüs, Popover, ⓘ; `shadow-tip` für eigene Tooltips; `raise`/`knob` aus dem Kit |
| D4 | bestätigt: Versions-Pille und Update-Badge Radius 10 | prefs-style.js:80, 82 | erledigt | Kit (`radius-pill` 9) |
| D5 | bestätigt: Palettenfelder 14 px | prefs-style.js:37 | erledigt | 10 px, Radius 3,5, Abstand 2 |
| D6 | Better Tabs zeigt „Advanced settings“. Das entspricht dem Kit (`optShowAdvanced`), aber nicht dem Text in settings-ui.md („Show advanced settings“) | locale/en.js:690 | erledigt | Kit-Text „Advanced settings“ / „Erweiterte Einstellungen“; settings-ui.md angepasst |
| D7 | bestätigt: „Installiert“ wird nur bei veröffentlichten Plugins geprüft (`!soon && isInstalled`) | prefs-ui.js:1077–1095 | erledigt | auch nicht veröffentlichte Plugins prüfen: Badge „Installiert“, Logo farbig, Schaltfläche deaktiviert |
| D9 | bestätigt: 23 feste px-Schriftgrößen in prefs-style.js, je 1–2 in overview.js, group-panel.js, menu-style.js, tabbar.js, hover-preview.js | prefs-style.js (u. a. 48, 69, 79, 82, 128, 180, 184) | erledigt | Kit 1.1.0 (`calc(Npx * var(--btabs-fs, 1))`), Faktor aus `Kit.fontScale()`; eigene Popover der Tableiste ebenso |
| D11 | bestätigt: Verweise wie `{zotero-purple}` (tokens.json:176) werden übernommen statt aufgelöst | scripts/sync-design-tokens.mjs | erledigt | Auflösung wie in Better Annotations |
| D12 | bestätigt: `0 12px 0 1px` unter den Reitern | prefs-style.js:113 | erledigt | Kit: `0 12px 0 0` |

D8 und D10 entfallen laut Vorgabe.

## 2. Weitere Abweichungen

| ID | Befund | Ort | Lösung (alle erledigt, Ausnahmen in Abschnitt 5) |
|---|---|---|---|
| N1 | Better Tabs nutzt das Familien-Kit nicht: keine `content/family-ui.js`, `family-strings.js`, keine Skripte `sync-family-kit.mjs`/`check-family-kit.mjs`. prefs-style.js definiert den ganzen Rahmen selbst, mit abweichenden Klassennamen (`btabs-actions` statt `-bar`, `-upbadge` statt `-badge`, `-textin` statt `-text`, Reiter ohne `-tab-label`). Das Designsystem verbietet eigene Varianten gemeinsamer Klassen. | prefs-style.js, prefs-ui.js, prefs-pages.js | Kit übernehmen, Klassen umbenennen, prefs-style.js auf die Teile reduzieren, die nur Better Tabs hat |
| N2 | Kopf: Logo mittig (`align-items: center`) statt oben am Namen; Tagline 3 px statt 2 px Abstand; Versions-Pille 12 px mit `padding: 1px 7px` statt 11 px, Zeilenhöhe 16 px | prefs-style.js:76–83, 89 | Kit |
| N3 | Badges mit eigenen Farben (`#2f9e44`, `#f08c00`, `#e03131`, `#237032` …) statt Zoteros Statusfarben | prefs-style.js:84–86, 375 | Kit (`--accent-green/orange`, gemischt mit der Textfarbe) |
| N4 | Gemeinsame Texte: 26 Familientexte stehen in den Sprachdateien von Better Tabs (das Kit-Prüfskript verbietet das), 12 davon weichen vom Kit ab (u. a. `upChecking` „Suche läuft…“ statt „Suche nach Updates…“, `upInstalled`, `upAutoOffHint`, `motionNotice`), 4 Kit-Texte fehlen | locale/en.js, de.js | Texte aus dem Kit, eigene Schlüssel entfernen |
| N5 | `@media (prefers-reduced-motion)` schaltet in den Einstellungen alle Übergänge ab, auch wenn „Trotzdem animieren“ an ist | prefs-style.js:231 | Kit: Klasse `btabs-nomotion` und `--btabs-anim` aus der Karte „Zeiten und Animationen“ |
| N6 | Schalter: feste Dauer `.12s` statt `var(--btabs-dur)`; Hover im eingeschalteten Zustand mit `color-mix` statt `brightness(.92)` | prefs-style.js:217–223 | Kit |
| N7 | Hinweisboxen 7 × 10 px statt 6 × 8 px; Abstand unter der oberen Hinweisbox 10 statt 12 px, in Karten 8 statt 6 px | prefs-style.js:49, 152, 195 | Kit |
| N8 | Segmente ohne Hover-Zustand; weiße Schrift auf Akzent als `#fff` (auch Chips) | prefs-style.js:48, 252 | Kit (`--btabs-on-accent`) |
| N9 | Zahlenfeld 3,2 Zeichen breit statt 4 | prefs-style.js:178 | Kit |
| N10 | Schieberegler: Mindestbreite 220 statt 140 px, keine feste Breite 340 px in Zeilen | prefs-style.js:276, 362 | Kit |
| N11 | Aufleuchten einer Karte: Kopf mischt mit `transparent` statt mit der Kopffarbe | prefs-style.js:338 | Kit |
| N12 | × der Warnung 5 statt 6 px vom Rand, Hover ohne Textfarbe | prefs-style.js:61–63 | Kit |
| N13 | Eigene Menüs: menu-style.js ist eine eigene Kopie von Zoteros Kontextmenü | menu-style.js | `Kit.menuCSS()`, `Kit.menuIcon()`; menu-style.js entfällt |
| N14 | Fokusring über `var(--focus-border, 2px solid var(--accent-blue))`; `--focus-border` gibt es in Zotero nicht, also greift immer `--accent-blue` ohne `--color-accent` | overview.js:46, 143 | Ring mit `--color-accent` |
| N15 | check-design.mjs von Better Annotations meldet auf allen Dateien 112 Fundstellen: prefs-style.js 27, group-panel.js 23, tabbar.js 21, menu-style.js 10, hover-preview.js 10, marks.js 7, overview.js 5, preview.js 3, popout.js 3, je 1 in windows.js, menus.js, document-api.js | content/*.js | Werte in Tokens; begründete Werte (Zoteros Tabform, Farbmodell des Farbwählers, Papierfarbe der Vorschau-Seite) mit `design-allow` und Grund |
| N16 | design-tokens.js nennt Systemversion 1 statt 1.1 und im Kopf `--accent-blue` als Akzentfarbe | design-tokens.js:10, 22 | Synchronisation aus `better-for-zotero/design/tokens.json` |
| N17 | Das Symbol im Gruppentab lässt sich nur mit erweiterten Einstellungen abschalten. Das Designsystem verlangt: Was man sieht, lässt sich ohne „Erweitert“ abschalten. Außerdem Checkbox plus zweite Auswahl statt Segmenten mit „Aus“ | prefs-pages.js:495–497 | erledigt: Auswahl mit „Aus“, Basis; Datenversion 10 |
| N18 | Eingeklappter Gruppentab: Checkbox „anders anzeigen“ plus zweite Auswahl statt einer Auswahl | prefs-pages.js:452–460 | erledigt: Dropdown mit „Wie ausgeklappt“ zuerst; Datenversion 10 |
| N19 | Karte „Darstellung“: Zeilen ohne Überschrift neben Unterabschnitten, die nur eine Zeile haben („Anzahl der Tabs“, „Einzeln gezeigter Tab“); im Block „Erweitert“ steht „anders anzeigen“ vor Stärke und Deckkraft und der Abstand zwischen Gruppen am Ende | prefs-pages.js:450–502 | erledigt: Zeilen ohne Überschrift, Erweitert in Reihenfolge Stärke, Deckkraft, eingeklappt, Abstand |
| N20 | Einstellungsfenster wird beim Überfahren von „Better Tabs“ in der Navigation breiter. Ursache: Zotero lädt einen Bereich schon beim Überfahren (`_handleNavigationMouseOver` → `_loadPane`, preferences.js); Better Tabs ruft dann `fitWindow()` auf, obwohl der Bereich noch nicht angezeigt wird | prefs-ui.js:827 | erledigt: Anpassung erst beim Ereignis „showing“ |

## 3. Fehler, die Better Tabs mit Better Annotations teilt

| ID | Befund | Ort | Lösung |
|---|---|---|---|
| F1 | bestätigt: „Plugins verwalten…“ ruft `Zotero.getMainWindow().ZoteroStandalone.openAddonsWindow()` auf; das wirft in Zotero 7 und später | conflicts.js:184 | erledigt: `Services.prefs.clearUserPref("extensions.ui.lastCategory")` und `Zotero.openInViewer("chrome://mozapps/content/extensions/aboutaddons.html")`, Rückfall auf den Menübefehl |
| F2 | Reader-API: Better Tabs fügt keine Einträge über `Zotero.Reader.registerEventListener` ein, nicht betroffen. Die Menüs über Zoteros MenuManager (Tab, Sammlung) und das Menü „Ansicht“ blenden ihre Trennlinien mit aus; automatische Tests seit b97576f | menus.js | erledigt |

## 4. Widersprüche und Lücken im Designsystem

Alle Vorschläge freigegeben (03.12.2026) und im Designsystem umgesetzt (Artefakt, Version 1796288351-19b5; README.md, settings-ui.md).

| ID | Befund | Umsetzung |
|---|---|---|
| W1 | settings-ui.md, „Which control“: „segments with ‘Off’ as the first value“. „Order of choices“: „Off“ zuletzt, nur als Standard zuerst; Beispiel „Push / Overlay / Off“ | Tabelle angeglichen |
| W2 | settings-ui.md nennt den Schalter „Show advanced settings“, das Kit „Advanced settings“ | angeglichen |
| W3 | Beispiel „Icon in the group tab“ als Checkbox widerspricht der Regel „part with variants → segments with Off“ | Beispiel ersetzt |
| W4 | „More plugins“ regelt nicht, wie ein installiertes, noch nicht veröffentlichtes Plugin aussieht (D7) | Zeile ergänzt |
| W5 | README: „Both plugins follow it“ (es sind drei) | angepasst |
| L1 | Keine Regel, wann ein Teil einer Karte eine Überschrift bekommt | settings-ui.md, Cards: Überschrift nur bei zwei Zeilen oder eigenem Bereich „Erweitert“ |
| L2 | Vorschau: keine Regel für Auswahlen, die man in einer Liste trifft | settings-ui.md, Preview pattern: Listen zeigen den Eintrag unter dem Zeiger, Segmente nicht |
| L3 | Gruppenmarkierungen: nichts zu neuen Gruppen, Gruppen ohne Namen und dem × im Gruppentab | README.md, Group markers: neue Gruppen ohne Namen, unbenannte Gruppe als Quadrat, Ort des × |
| L4 | Keine Regel zur Fenstergröße der Einstellungen (Better Tabs passt sie an, Better Annotations nicht) | settings-ui.md, Page layout: Fenstergröße nur beim Anzeigen |
| L5 | Keine Regel für Symbole und Hervorhebungen in Elementen, die das Plugin selbst zeichnet (Bibliothekssymbol, Stapel, Popups außerhalb der Tableiste) | settings-ui.md, Color rules: sie folgen der Plugin-Akzentfarbe, Standard Signature-Farbe; Hover grau, Fokus und Einstellungen Zoteros Akzent (04.12.2026, Designsystem 1.3) |
| L6 | Gruppensymbol „Aus“ ließ das Quadrat angepinnter Gruppen mit „Symbol“ offen | README.md, Group markers: das Quadrat zeigt dann nur die Gruppenfarbe, eine unbenannte Gruppe die Zahl ihrer Tabs (04.12.2026) |
| W6 | Schieberegler ohne Füllung mit farbigem Griff (Kit 1.3.0) gegen den Wunsch nach dem früheren Aussehen | Designsystem geändert: Füllung und heller Griff (Kit 1.4.0, 04.12.2026) |
| W7 | Animationsdauer 120 ms wirkte zu kurz | Designsystem geändert: 200 ms für alle Plugins (04.12.2026) |
| W8 | L5 (Signature-Farbe als Standard der Akzentfarbe) | Designsystem 1.6 (06.12.2026): Zotero-Blau ist Standard und steht zuerst, die Karte ist erweitert; Symbole gedrückter Knöpfe bleiben in Zoteros Symbolfarbe, Symbole, die selbst Markierung sind (Bibliothekssymbol, Stapel, Filterpunkt), folgen dem Akzent. Umgesetzt |
| L7 | Die Kopfzone regelte nur die Tabs, nicht ein zweites sticky Element darunter (Vorschau) | Kit 1.5.3 erlaubt es (`Kit.stickyEdge` am letzten sticky Element, „same band and line“). Better Tabs: Abdeckung der 12 px zwischen Tabs und Vorschau, Band 8 px und Linie unter der Vorschau. Vorschlag: im Designsystem unter „Page layout“ als Beispiel nennen |
| L8 | „Waiting times while dragging“ nennt als Wirkung das Öffnen einer Liste; der gemeinsame Text heißt „Warten beim Ziehen:“. In Better Tabs bildet das Warten eine Gruppe | Bereich 100–1000 ms, 300 ms, erweitert: eingehalten. Eigener Text „Gruppieren beim Ziehen nach:“ bleibt, weil er die Wirkung nennt. Vorschlag: im Designsystem als zulässige Abweichung für eine andere Wirkung vermerken |

## 5. Begründete Ausnahmen

| ID | Ausnahme | Grund | Ort |
|---|---|---|---|
| A1 | Gruppensymbol als sechs Segmente statt Dropdown | Die Symbole sind die Auswahl und müssen nebeneinander sichtbar bleiben (abgestimmt 03.12.2026; als Regel „A choice of icons“ ins Designsystem übernommen) | prefs-pages.js, groupIconSegs |
| A2 | Farben des Musters einer PDF-Seite (weißes Papier, graue Zeilen) in hellem und dunklem Modus | Das Muster zeigt eine gedruckte Seite wie die echte Vorschau | prefs-style.js, hover-preview.js (`design-allow`) |
| A3 | Abdunkeln der Seite beim Wählen eines Ausschnitts (`rgba(0,0,0,.18/.25)`) | Abdunkeln ohne Token im Designsystem; Wert wie Zoteros eigene Auswahl | hover-preview.js (`design-allow`) |
| A4 | Auswahl „Zotero Blue“ der Karte „Farben“ (auch für das Bibliothekssymbol) als `--accent-blue` ohne `--color-accent` | Die Auswahl heißt ausdrücklich Zoteros Blau, nicht die Akzentfarbe des Systems. Seit 06.12.2026 wieder Standard (Designsystem 1.6) | tabbar.js (`colorVarCSS`, `design-allow`) |
| A5 | Schatten und Umriss von Zoteros ausgewähltem bzw. überfahrenem Tab | Werte von Zoteros Tableiste, einmal als `Marks.SEL` | marks.js, tabbar.js (`design-allow`) |
| A6 | Farbmodell und Griff des Farbwählers | Farbverläufe des Farbraums; Griff auf jeder Farbe sichtbar | group-panel.js (`design-allow`) |

## 6. Umsetzung (Phase 2)

| Iteration | Inhalt | Commit |
|---|---|---|
| I1 | Kit übernehmen: `sync-family-kit.mjs`, `check-family-kit.mjs`, `family-ui.js`, `family-strings.js`, FamilyHost und Präfix; Klassen umbenennen; prefs-style.js auf eigene Teile reduzieren; D1–D5, D9, D12, N1–N13; Texte aus dem Kit (N4, D6) | f8691b9 |
| I2 | Tokens und Prüfungen: D11, N16; check-design.mjs übernehmen (alle Dateien mit Oberfläche), in test.yml, release.yml und publish.yml; Fundstellen N14, N15 auflösen oder begründen | b395bad |
| I3 | Fehler: F1, D7, N20 | b395bad |
| I4 | Einstellungsstruktur: Symbol und eingeklappter Gruppentab , Karte „Darstellung“ und Regel für Überschriften, Prüfung aller Karten nach der Steuerelement-Tabelle; Migration mit Sicherung | 7dca7ff |
| I5 | Vorschau beim Überfahren einer Auswahl | bf34957 |
| I6 | Neue Gruppen ohne Namen, Namensfeld; Größe und × namenloser Gruppen, Lösung ohne Symbol | bf34957 |
| I7 | Abschluss: Matrix vollständig, Vorschläge zum Designsystem (W1–W5, L1–L4) zur Freigabe | 7dca7ff ff. |
| I8 | Rückmeldung 04.12.2026: Klassen der Vorschau-Tableiste kollidierten mit dem Kit; Tab Teal als Standard, Akzent auch in Popups; Schieberegler (W6); Symbol „Aus“ bei angepinnten Gruppen (L6); Einklappen mit offenem Tab, 200 ms (W7); Vergrößern beim Scrollen in der Vorschau | a82d995 ff. |
| I9 | Kit 1.5.3 und Designsystem 1.4–1.7 (06.12.2026): Kopfzone mit `Kit.stickyEdge` (L7); Akzent Zotero-Blau, Karte erweitert (W8); übrige Regeln geprüft, siehe Abschnitt 7 | 2834f77 |
| I10 | Kit 1.6.0 und Designsystem 1.8 (06.12.2026), siehe Abschnitt 8 | dieser Stand |

Abweichung von der Empfehlung zu Frage 6: Gruppen aus „Als Gruppe öffnen“ (Sammlung) behalten den Namen der Sammlung, markiert im offenen Namensfeld, statt ohne Namen zu starten. Der Name trägt hier Information; mit einer Taste ist er ersetzt.

Prüfung aller Karten nach der Tabelle „Which control for which setting“: Verstöße waren nur Symbol (Checkbox plus Auswahl, Abschalten nur erweitert) und eingeklappter Gruppen-Tab (Checkbox plus Auswahl), beide behoben. Überschriften: nur „Schließen-Button beim Verweilen“ hatte eine Überschrift über einer einzigen Zeile; jetzt eine Checkbox ohne Überschrift.

## 7. Prüfung gegen Designsystem 1.4–1.7 (06.12.2026)

| Regel | Better Tabs | Stand |
|---|---|---|
| Textfeld in Listenzeilen (`btabs-textfield`) | Better Tabs hat in den Einstellungen keine Namensfelder in Listenzeilen; das Tag-Feld der automatischen Gruppierung ist eine Einstellungszeile mit Zoteros Eingabefeld | nicht anwendbar |
| Kopfzone der Reiter (Band 8 px, Linie, Inhalt an den Rundungen sichtbar) | Kit 1.5.3; auf Seiten mit Vorschau ist sie das letzte sticky Element (L7) | umgesetzt |
| Akzentfarbe Zotero-Blau, Karte erweitert, Zotero-Blau zuerst, gespeicherte Wahl bleibt | `accentMode` Standard `zotero`, Werte `zotero, teal, gray, custom`, erweitert; „Farbe der Symbole“ ist eine Zeile der erweiterten Karte | umgesetzt |
| Symbole gedrückter Knöpfe in Zoteros Symbolfarbe | Gedrückte Werkzeuge der Tab-Übersicht: grauer Hintergrund, Symbolfarbe wie Zotero. Stapel und Bibliothekssymbol sind Markierungen und folgen dem Akzent | eingehalten |
| Ungespeicherte Änderungen (Punkt im Akzent) | Better Tabs hat keine Seiten mit Entwurf und Speicherleiste; Einstellungen wirken sofort | nicht anwendbar |
| Skalierbare Popover ohne Griff | Liste einer Gruppe und Tab-Übersicht ändern nur die Breite an ihren Kanten (`ew-resize`), ohne sichtbaren Griff; die Breite steht unter „Erweitert“ | eingehalten |
| Listen mit Ebenen | Die Tab-Übersicht hat zwei Ebenen (Gruppe, Tab) ohne abgeleitete Farben; Dreiecke links vor den Gruppen, Tabs eingerückt. Regeln für Farbpunkte je Ebene und Ziehen zwischen Ebenen betreffen Listen mit Unterkategorien | eingehalten, soweit anwendbar |
| Zeitregler (Schritte, Bereiche) | Verzögerungen und „Ausblenden nach“ 0–1000 ms in 50-ms-Schritten, Dauer 50–400 ms in 10-ms-Schritten, Verweilen 500–10000 ms in 250-ms-Schritten, Warten beim Ziehen 100–1000 ms (L8) | eingehalten |

## 8. Prüfung gegen Designsystem 1.8 (06.12.2026, Kit 1.6.0)

| Regel | Better Tabs | Stand |
|---|---|---|
| Fenstergröße nur über `Kit.fitSettingsWindow` | Eigene Funktionen `fitWhenShown` und `fitWindow` entfernt; `build()` (nur beim Anzeigen, `Kit.whenShown`) ruft `Kit.fitSettingsWindow(root)` auf. `pageMaxWidth()` bleibt als Hilfe für die Tests | umgesetzt |
| Karte „Zurücksetzen“ zuletzt unter Allgemein, gemeinsame Texte | Letzte Karte nach „Einstellungen sichern“; `secReset`, `cardReset`, `infoResetAll`, `btnResetAll` rechts, `resetAllConfirm`, `resetAllDone` aus dem Kit; eigene Texte entfernt. Better Tabs hat keine vollständige Sicherung, daher ohne `infoResetAllBackup` und ohne Button „Sichern und zurücksetzen“ | umgesetzt |
| Animationen 160 ms | Standard 160 ms; Datenversion 11 setzt gespeicherte 120 ms und 200 ms (frühere Standards) auf den Standard, mit Sicherung `settings.json.bak`. Aufklappen beim Hovern nutzt die volle Dauer, wie Ein- und Ausklappen | umgesetzt |
| „Button“ statt „Knopf“ | Die deutschen Texte enthalten kein „Knopf“ | eingehalten |
| Seitenzahl der Vorschau | Bleibt beim Vergrößern 18 px hoch; Ziffern nach ihrer gezeichneten Form zentriert (gemessen). Plugin-eigenes Element, keine Regel des Designsystems | – |


## 9. Prüfung gegen Designsystem 1.9–1.10 (07.12.2026, „Public material“)

| Regel | Better Tabs | Stand |
|---|---|---|
| Aufbau der README (Banner bis „License and credits“), Überschriften mit Symbolen, Anker | README nach der Vorlage, sieben Kernblöcke (Auswahl vom 07.12.2026), „More features“ mit drei Gruppen statt „Everything in the box“ (Designsystem 1.12, 07.12.2026); kleine Funktionen von Kernblöcken als Sätze in deren Absätzen, da „Tab overview“ und „Labels“ schon fünf Absätze haben | umgesetzt |
| Technische Angaben in der Dokumentation, nicht in der README | Tastenkürzel, Werte und Wege in den Einstellungen in docs/README.md und docs/README.de.md; die README nennt Wege nur in FAQ und ersten Schritten | umgesetzt |
| Banner und Social Preview | Überschrift „Open everything, lose nothing“, Motiv `group` (neu in 1.10), Meta-Zeile „Free · open source · Zotero 10 and 11 · 11 languages“; erzeugt mit den Werkzeugen der Familie | umgesetzt |
| Badges und Link-Buttons | Release in Tab Teal, Download-Button in Tab Teal | umgesetzt |
| Screenshots aus Zotero, gerahmt, mit Bildunterschrift, Quelle der Beispieldokumente | Bilder aus dem Workflow „Visual“ (Satz „readme“, Linux, Zotero auf Englisch), sechs Artikel unter CC BY 4.0, Quelle am Ende der README | umgesetzt |
| Familientabelle | Mit dem Skript der Familie; Better Annotations verlinkt, Better Reader „Coming soon“ | umgesetzt |
| Regel „Credits“: Zeile unter „Über“ ohne Autor | „Developed by CorsiQa.“ stand zusätzlich in der Zeile von Version, Kompatibilität und Lizenz; entfernt, der Entwickler steht in „Danksagung“ | behoben |

## 10. Prüfung gegen Designsystem 1.20–1.23 (09.12.2026, „Public material“)

| Regel | Better Tabs | Stand |
|---|---|---|
| Kernfunktionen als Karten untereinander, ohne Trennlinie (1.21–1.23) | Sieben Karten aus je einer Tabellenzelle: Bild zentriert mit 80 %, ohne Bildunterschrift; H3 mit Emoji; ein Satz als normaler Absatz; drei bis fünf Absätze mit fettem Stichwort. Neue Reihenfolge: Gruppen, Beschriftungen, Tab-Übersicht, Tooltips und Vorschau, Angepinnte Tabs, Sammlungen, Fenster (Entscheidung 09.12.2026) | umgesetzt |
| „At a glance“ in der Reihenfolge der Kernfunktionen, Punkt 🎛️, letzte Zeile 🧩 (1.20) | Fünf Punkte in der Reihenfolge der Karten; 🎛️ mit `titleFormat`, `headStyle`/`memberStyle` und `hoverDelay`; „🆓 Free and open source“ ersetzt durch „🧩 Runs in Zotero 10 and 11, in 11 languages“ | umgesetzt |
| Keine Zahl ohne Aussage | „eight colors“ in der Karte der Gruppen gestrichen | umgesetzt |
| Breiten der Bilder (1.20) | Alle Kartenbilder sind mindestens 600 px breit (in echter Größe, Rahmen eingeschlossen) und stehen daher mit 80 %; Übersichtsbild 100 % mit Bildunterschrift | umgesetzt |
| Ausschnitt mit Umgebung (1.21) | Tableiste mit Titelzeile darüber und dem Anfang von Reader oder Bibliothek darunter; Popups mit den Tabs, an denen sie hängen | umgesetzt |
| Entwürfe wie echte Screenshots von Zotero 7 unter Windows 11 (1.23) | Gezeichnet als HTML, gerendert mit Chrome bei 2×, Markierung „Draft“ unten rechts, gerahmt mit `visuals/frame.py tabs`. Werte und Symbole aus zotero/zotero (scss, chrome/skin), zotero/reader (res/icons) und dem CSS von Better Tabs. Schrift Selawik (metrisch passender Ersatz für Segoe UI). Die Seiten im Reader und das Bild der Vorschau stammen aus den echten Bildern des Workflows „Visual“ (Artikel unter CC BY 4.0). Zotero 7 und 10 sehen gleich aus; die Fenster-Karte zeigt ein Dokumentfenster von Zotero 10, weil Better Tabs erst ab Zotero 10 läuft | umgesetzt |
| Echte Screenshots ersetzen Entwürfe | Die bisherigen echten Bilder (Workflow „Visual“, Linux) sind durch die Entwürfe ersetzt, weil sie nicht unter Windows aufgenommen waren und nicht mehr genau die Texte zeigten (Anweisung vom 09.12.2026). Aufnahmeliste für eigene Screenshots in den Projektdateien (`claude/screenshots/better-tabs-aufnahmen.md`) | offen, bis echte Bilder vorliegen |
| Gemeinsame Texte des Kits (Zurücksetzen einer Seite) | Gefunden beim Abgleich der Dokumentation: Der Button am Ende eines Reiters zeigt den eigenen Text „Reset This Tab to Defaults…“ (`btnResetTab`, prefs-ui.js `pageResetRow`) statt des Kit-Texts „Reset Page…“ (`btnResetPage`). Die Dokumentation nennt jetzt den Text, den das Plugin zeigt | offen (Code, eigener PR) |
| Text einer Karte (1.24, 10.12.2026) | Satz kursiv nach einer Leiste in Tab Teal (`docs/images/mark.svg` aus `visuals/mark.py`, hell und dunkel) und geschütztem Leerzeichen; die drei bis fünf Punkte in einem Absatz, durch `<br>` getrennt (GitHub entfernt `<small>`, `<sub>` ist zu klein). Entwürfe: Reader zeigt Butticè und Vismara (2022), als Springer-Seite gesetzt (Tinos, Arimo; Text der ersten Seite unter CC BY 4.0) statt der farbigen ersten Seite des BJM; Bild der angepinnten Tabs mit zwei geschlossenen angepinnten Gruppen | umgesetzt |
| Überschrift einer Karte (1.25, 10.12.2026) | H2 über dem Bild statt H3 darunter (GitHub zieht unter H2 eine Linie); zwei geschützte Leerzeichen zwischen Leiste und Satz | umgesetzt |
