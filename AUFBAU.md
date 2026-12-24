# Den Code verstehen

Diese Seite erklärt, wie der Übe-Timer gebaut ist. Was er kann, steht in der [README](README.md).

## Die Dateien

| Datei | Sprache | Aufgabe | nur Timer? |
|---|---|---|---|
| `index.html` | HTML | **Was** auf der Seite ist: Felder, Knöpfe, Uhr | ja |
| `uebe.css` | CSS | **Wie** der Timer aussieht, auch die Uhr selbst | ja |
| `uebe.js` | JavaScript | **Was passiert** | ja |
| `marke.css` | CSS | Kopfleiste, Fusszeile, Farben | nein, in allen Übe-Tools gleich |
| `mappe.js` | JavaScript | Übemappe lesen, speichern, teilen | nein, in allen Übe-Tools gleich |
| `MAPPE.md` | Text | wie eine Mappen-Datei aufgebaut ist | nein |
| `fonts/`, `favicon.svg` | | Schrift fürs Logo, Symbol im Tab | |
| `.htaccess` | | Regeln für den Webserver (Zwischenspeicher) | |

Es gibt keine Datenbank und keinen Server, der rechnet. Alles läuft im Browser.

## Lesereihenfolge

1. `index.html`: die drei Ansichten `setup`, `run` und `done` und die Namen (`id`) der Knöpfe.
2. `uebe.js`, Abschnitt «Programm»: Wie entsteht die Liste der Übungen?
3. `uebe.js`, Abschnitt «Ablauf»: `startProgram` → `tick` → `finishProgram`. Das ist das Herz.
4. `uebe.js`, Abschnitte «Journal» und «Übemappe».
5. `uebe.css`, Abschnitt «Die Uhr»: Wie wird die farbige Scheibe gezeichnet?
6. `mappe.js` zusammen mit `MAPPE.md`.

## Was beim Üben passiert

```
Klick auf «Übeprogramm starten»
  → startProgram: aus dem Programm entsteht eine «session»
  → tick, fünfmal pro Sekunde:
       Übung fertig?  ja → Gong, nächste Übung (beginItem)
                      nein → Anzeige auffrischen (renderRun)
  → finishProgram: Journal zeigen, in die Übemappe schreiben
```

Eine Idee dahinter lohnt sich zu verstehen: Der Timer **zählt nicht** mit. Er merkt sich, wann
die Übung begonnen hat, und rechnet jedes Mal «jetzt minus Beginn» (Funktion `elapsed`). So
stimmt die Zeit auch, wenn der Browser die Seite im Hintergrund bremst.

## Wo wird etwas gespeichert?

| Was | Wo |
|---|---|
| Übeprogramm, Farbe, Ton an/aus | im Browser (`localStorage`) |
| Übemappe mit Journal | im Browser, und als Datei, wenn man sie speichert oder teilt |

## Wörter, die oft vorkommen

| Im Code | Bedeutet |
|---|---|
| `const`, `let` | ein Name für einen Wert; `let` darf sich ändern |
| `function name(…) {…}` | ein Rezept, das man aufrufen kann |
| `(x) => …` | kurze Schreibweise für eine Funktion («Pfeilfunktion») |
| `$('#name')` | das Element mit `id="name"` holen (eigene Abkürzung) |
| `addEventListener` | «wenn das passiert, tu dies» |
| `textContent` | der Text eines Elements |
| `classList`, `className` | welche CSS-Regeln für ein Element gelten |
| `hidden` | Element verstecken |
| `map`, `filter`, `reduce`, `forEach` | Liste umwandeln, aussortieren, zusammenzählen, durchgehen |
| `...objekt` | alle Einträge übernehmen |
| `a ? b : c` | wenn a, dann b, sonst c |
| `a \|\| b` | b, falls a leer oder 0 ist |
| `try … catch` | versuchen; bei einem Fehler weitermachen |

## Zum Ausprobieren

Lokal starten (ein Doppelklick auf `index.html` genügt für die meisten Dinge auch):

```
python3 -m http.server 8791
```

Danach http://localhost:8791 öffnen.

| Versuch | Wo |
|---|---|
| Andere Farbe für «Rot» | `COLORS` in `uebe.js` |
| Gong höher oder tiefer | `[880, 1320]` in `chime`, `uebe.js` |
| Andere Beispiel-Übungen | `loadPlan` in `uebe.js` (nur sichtbar, wenn noch kein Programm gespeichert ist) |
| Grössere Uhr | `.housing`, `width` in `uebe.css` |

Rückgängig machen geht mit `git checkout -- .`. Achtung: Das verwirft alle Änderungen im
Projekt, die noch nicht mit Git festgehalten (committet) sind.
