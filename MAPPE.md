# Übemappe – gemeinsames Dateiformat der Übe-Tools

Eine **Übemappe** ist eine JSON-Datei, die dem Schüler / der Schülerin gehört. Sie hält fest,
woran gearbeitet wird (z. B. Übeplan und Übe-Journal), damit man in der nächsten Lektion
oder auf einem anderen Gerät am selben Ort weitermachen kann.

- Gespeichert wird **nur in der Datei** und im Browser des Geräts (localStorage) –
  nichts auf dem Server, keine Konten, keine Datenbank.
- Geteilt wird die Datei wie ein Foto: per WhatsApp, Mail, AirDrop oder in «Dateien».
- Der Code dafür steht in `mappe.js` und ist in allen Tools gleich (wie `marke.css`),
  ebenso diese Beschreibung. Bei Änderungen in allen Tools ersetzen.
- Tools mit Übemappe: Übe-Timer (`uebetimer`), Würfel (`wuerfel`), Lernlandkarte (`lernziele`,
  caged.marcscheidegger.ch/landkarte.html); Lektionen (`unterricht`)
  und Schülergespräch (`gespraech`) auf der Übersichtsseite marcscheidegger.ch/mappe.html (Code: `js/lektion.js`, `js/gespraech.js` der Website).

## Aufbau (Version 1)

```json
{
  "format": "uebemappe",
  "version": 1,
  "name": "Lea",
  "erstellt": "2026-11-19T14:05:00.000Z",
  "geaendert": "2026-11-19T15:10:00.000Z",
  "tools": {
    "uebetimer": { "version": 1, "…": "…" },
    "wuerfel":   { "version": 1, "…": "…" }
  }
}
```

| Feld | Bedeutung |
|---|---|
| `format` | immer `"uebemappe"` – daran erkennt ein Tool die Datei |
| `version` | Version des Mappen-Formats. Neuere Versionen lehnt ein älteres Tool ab, ältere liest es weiter. |
| `name` | freiwillig, z. B. Vorname. Steht nur in der Datei. |
| `erstellt`, `geaendert` | Zeitstempel (ISO 8601, UTC) |
| `tools` | je Tool ein eigener Teil mit eigener `version` |

**Regel:** Ein Tool liest und schreibt nur seinen eigenen Teil. Teile anderer Tools – auch
unbekannte – bleiben beim Speichern unverändert. So kann eine Mappe von Tool zu Tool wandern.

## Teil `uebetimer` (Version 1)

```json
{
  "version": 1,
  "plan": [ { "thema": "Tonleitern", "sekunden": 600 } ],
  "journal": [
    {
      "start": "2026-11-19T14:05:00.000Z",
      "ende":  "2026-11-19T14:35:00.000Z",
      "notizen": "Allgemeine Notizen zur Übesession",
      "uebungen": [
        {
          "thema": "Tonleitern",
          "geplant": 600,
          "geuebt": 612,
          "start": "2026-11-19T14:05:00.000Z",
          "ende":  "2026-11-19T14:15:12.000Z",
          "status": "erledigt",
          "notiz": "Tempo 80 klappt"
        }
      ]
    }
  ]
}
```

- `plan`: das Übeprogramm (Thema und Dauer in Sekunden). Beim Öffnen einer Mappe wird es
  übernommen – so kann die Lehrperson einen Plan vorbereiten und als Mappe schicken.
- `links` (freiwillig, pro Eintrag im Plan): `[ { "titel": "…", "link": "https://…" } ]`, zum Beispiel ein Video zur Übung.
  Sie stammen aus der Bibliothek. Der Übe-Timer zeigt sie bei der Übung; wer den Plan ändert, lässt sie stehen.
- `journal`: alle Übesessions, älteste zuerst. `status` ist `erledigt`, `übersprungen`,
  `abgebrochen` oder `nicht geübt`; Zeiten in Sekunden.

## Teil `wuerfel` (Version 1)

```json
{
  "version": 1,
  "lernstand": { "C": { "ja": 3, "nein": 1, "zuletzt": "ja" } },
  "verlauf": [ { "zeit": "2026-11-19T14:20:00.000Z", "akkord": "Dm", "gewusst": false } ],
  "caged": { "pentatonik": true, "leitGleit": false, "mollDurZahlen": false }
}
```

- `lernstand`: pro Akkord der 1. Lage, wie oft gewusst / nicht gewusst und die letzte Antwort.
  Gewusste Akkorde kommen im Würfel nicht mehr vor.
- `verlauf`: jede Antwort mit Zeitstempel, älteste zuerst (höchstens 1000 Einträge).
- `caged`: Anzeige-Einstellungen des CAGED-Würfels.
- Wer eine Mappe öffnet, arbeitet mit deren Lernstand weiter – so können mehrere
  Schüler/innen am selben iPad je ihre eigene Mappe öffnen.

## Teil `gespraech` (Version 1)

Schülergespräch, ausgefüllt auf marcscheidegger.ch/mappe.html. Keine Noten: Sterne zeigen
Stand und Schwerpunkte, die Lücke zwischen «wichtig» und «kann ich» zeigt, wo es sich lohnt.

**Neue Gespräche** (seit Dezember 2026) haben `"art": "lernziele"` und arbeiten mit der Lernlandkarte:

```json
{
  "art": "lernziele",
  "datum": "2027-06-20", "schuljahr": "2026/27", "spieljahr": 3, "band": 1, "konzerte": 2,
  "bereiche": { "6": { "sus": 2, "wichtig": 5, "lp": 3 } },
  "notizen": { "6": "Bleibt mit Playalong gut im Tempo" },
  "ueben": { "ist": 2, "ziel": 4, "motivation": 4 },
  "interessen": [ "improv-erste" ],
  "handlungen": [ { "ziel": "Shuffle", "kennung": "shuffle", "neuDran": true, "massnahme": "Täglich 5 min", "bis": "Weihnachten" } ],
  "allgemein": "Notizen zum Gespräch",
  "kennzahlen": { "sessions": 120 }
}
```

- `bereiche`, `notizen`: Schlüssel 1 bis 9 = Bereiche in `lernziele.js`. Sterne wie unten bei `bewertung`.
- `interessen`, `kennung`: Kennungen aus `lernziele.js`. Eine Handlung ohne `kennung` ist frei formuliert.
- `neuDran`: Erst diese Abmachung hat das Ziel auf «dran» gesetzt (beim Entfernen wird es wieder «neu»).
- Der Lernstand steht nicht hier, sondern nur im Teil `lernziele`. Das Gespräch ändert dort `dran` und `sitzt`.
  Ältere Gespräche zeigen den Stand ihres Datums, nachgerechnet aus `verlauf`.

**Ältere Gespräche** (ohne `art`) behalten ihre Ansicht:

```json
{
  "version": 1,
  "gespraeche": [
    {
      "datum": "2027-06-20",
      "schuljahr": "2026/27",
      "spieljahr": 3, "band": 1, "konzerte": 2,
      "bewertung": { "barre": { "sus": 2, "wichtig": 5, "lp": 2 } },
      "notizen": { "akkordspiel": "Barré F klappt noch nicht sauber" },
      "ueben": { "ist": 2, "ziel": 4 },
      "handlungen": [ { "ziel": "Akkordspiel: Barré Akkorde", "massnahme": "Täglich 5 min F-Dur", "bis": "Weihnachten" } ],
      "allgemein": "Notizen zum Gespräch",
      "kennzahlen": { "sessions": 120, "uebezeit": 172800, "wochenMitUeben": 34, "akkordeGewusst": 15, "akkordeNeu": ["F", "B7"] }
    }
  ]
}
```

- `bewertung`: pro Kriterium 0–5 Sterne (0 = leer). `sus` = «So gut kann ich es», `wichtig` =
  «So wichtig ist es mir» (beides Schüler/in), `lp` = Einschätzung der Lehrperson.
- Kriterien-IDs (aus der Vorlage «Schülergespräch»): `minis`, `akkorde1`, `barre`, `daumengriff`,
  `akkordeFinden`, `toene1`, `tab`, `riffs`, `percussive`, `improvisieren`, `fingersatz`,
  `daumenschlag`, `pickMelodie`, `tirando`, `chickenPick`, `fingerstyle`, `daumen`, `pickBegleitung`,
  `spanisch`, `schoenerTon`, `verstaerker`, `ausDenHaenden`, `gestaltung`, `improvisation`, `band`,
  `vorspiel`, `motivation`. IDs nie umbenennen, nur neue ergänzen.
- `notizen`: pro Thema (z. B. `akkordspiel`, `anschlagMelodie`) ein freier Text.
- `ueben`: «Wie ist es» und «Was nehmen wir uns vor», je 0–5.
- `kennzahlen`: Zusammenfassung des Schuljahres aus Übe-Timer und Würfel beim Gespräch
  (`uebezeit` in Sekunden), damit sie auch später im Gespräch stehen.
- Schuljahr = 1. August bis 31. Juli.

## Teil `lernziele` (Version 1)

Lernstand auf der Lernlandkarte. Die Ziele mit ihren Kennungen stehen in `lernziele.js` (Projekt CAGEDSystem).

```json
{
  "version": 1,
  "ziele": { "offene-dur": { "stand": "sitzt", "seit": "2026-12-27T14:05:00.000Z" } },
  "verlauf": [ { "zeit": "2026-12-27T14:05:00.000Z", "ziel": "offene-dur", "stand": "sitzt" } ]
}
```

- `ziele`: `stand` ist `dran` oder `sitzt`. Ziele, die nicht dastehen, sind «neu».
- `verlauf`: jede Änderung, älteste zuerst, höchstens eine pro Ziel und Tag. So lässt sich der Stand
  an einem früheren Datum nachrechnen (Standortbestimmung).
- Kennungen werden nie umbenannt. Unbekannte bleiben beim Speichern erhalten.

## Teil `unterricht` (Version 1)

Lektionen, von der Lehrperson festgehalten auf marcscheidegger.ch/mappe.html.

```json
{
  "version": 1,
  "lektionen": [
    {
      "id": "mjz3k1ab4c9d", "geaendert": "2027-01-11T15:10:00.000Z",
      "datum": "2027-01-11", "ausgefallen": false, "geuebt": "ja",
      "ziele": [ "im-tempo-bleiben" ], "neuDran": [], "stuecke": [ "Beispielstück" ],
      "blaetter": [ "mjz3k9qv1x7r" ], "material": [ "0f8b1c1e-4a57-4f0e-9d2b-6c3a5e7f9a10" ],
      "auftrag": [ { "thema": "Im Tempo bleiben", "ziel": "im-tempo-bleiben", "minuten": 5, "erledigt": "teils" } ],
      "notiz": ""
    }
  ],
  "blaetter": [
    {
      "id": "mjz3k9qv1x7r", "geaendert": "2027-01-11T15:05:00.000Z",
      "titel": "Offene Dur-Akkorde", "ziel": "offene-dur",
      "inhalt": "{\"art\":\"baukasten-blatt\",\"fassung\":1,\"blatt\":\"bau=1&…\",\"bilder\":[…]}"
    }
  ],
  "material": [
    {
      "id": "0f8b1c1e-4a57-4f0e-9d2b-6c3a5e7f9a10", "geaendert": "2027-01-11T15:06:00.000Z",
      "titel": "Shuffle begleiten", "interpret": "",
      "links": [ { "id": "7c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f", "titel": "Shuffle Arbeitsblatt", "link": "https://example.ch/shuffle" } ],
      "ganz": true
    }
  ],
  "repertoire": [ { "id": "0f8b1c1e-4a57-4f0e-9d2b-6c3a5e7f9a10", "seit": "2025-05-01" } ]
}
```

- `geuebt`: seit der letzten Lektion, `ja`, `etwas`, `nein`, `unbekannt` oder leer (nicht gefragt).
- `ziele`: was in der Lektion gemacht wurde, Kennungen aus `lernziele.js`. `neuDran`: davon jene, die erst
  diese Lektion auf «dran» gesetzt hat.
- `auftrag`: bis zum nächsten Mal. `erledigt` (`ja`, `teils`, `nein`) kommt in der nächsten Lektion dazu.
  Der Auftrag der neusten Lektion wird als `plan` in den Teil `uebetimer` geschrieben (Ausnahme zur Regel oben).
- `blaetter` in der Lektion: Kennungen der Arbeitsblätter. Die Blätter selbst stehen einmal in `blaetter` des Teils,
  auch wenn mehrere Lektionen daran weiterarbeiten. `ziel` nur, wenn das Blatt zu einem Lernziel begonnen wurde.
- `inhalt`: die Blattdatei des Arbeitsblatt-Baukastens **als Text**, mit Handschrift und Ausschnitten. Als JSON in der
  Mappe würden die vielen Zahlen der Handschrift je eine Zeile belegen. Wer ihn liest, prüft ihn wie jede fremde Datei.
  `zentral: true` heisst: Das Blatt liegt verschlüsselt auf Marcs SuS-Seite. Hier steht nur der Titel, `inhalt` ist `"{}"`.
- `material`: Einträge aus Marcs Bibliothek (bibliothek.marcscheidegger.ch) mit ihren Links. `id` ist die bleibende Kennung
  des Eintrags dort: Kommt er nochmals, ersetzt er den alten. Lektionen (`material`) und Punkte im Auftrag (`material`)
  verweisen darauf. Wer die Links braucht, muss nichts nachladen und braucht kein Login.
  Die `id` bei den Links und `ganz` (Sammlung mit allen Teilen, auch späteren) sind freiwillig: Damit bringt Marcs SuS-Seite
  Titel und Links beim Öffnen auf den Stand der Bibliothek.
- `repertoire`: Stücke und Inhalte von früher, ohne Lektion. `id` wie bei `material`, `seit` ist freiwillig.
- `id` und `geaendert` sind da, damit sich zwei Fassungen einer Mappe später zusammenführen lassen.
- Keine internen Bemerkungen: Die Mappe kann weitergegeben werden.

**Grösse:** Ein ganzes Schuljahr mit rund 250 Übesessions, 1000 Würfel-Antworten und
Gesprächen ergibt etwa 0.4 MB – kein Problem für WhatsApp oder Mail.
Arbeitsblätter kommen dazu: Blatt mit etwas Handschrift einige Dutzend KB, Ausschnitte aus PDFs deutlich mehr.
Übe-Timer, Würfel und Landkarte halten die ganze Mappe im localStorage (rund 5 MB); mappe.html warnt ab 1.5 MB Blättern.

## Weitere Tools

Ein neues Tool bekommt einen eigenen Schlüssel unter `tools` (z. B. `wuerfel`) mit eigener
`version` und wird hier beschrieben.
