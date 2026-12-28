// =============================================================================
// Übe-Timer: das Programm hinter der Seite
// =============================================================================
// Die Seite (index.html) hat drei Ansichten, von denen immer nur eine sichtbar ist:
//   «setup» = Übeprogramm zusammenstellen, «run» = Timer läuft, «done» = Journal.
// Diese Datei ist in Abschnitte geteilt («---------- Titel ----------»):
// Hilfsfunktionen, Uhr, Programm, Übemappe, Farben, Ton, Ablauf, Journal, Start.
// Eine Übersicht und eine Wörterliste stehen in AUFBAU.md.
// «'use strict'» (nächste Zeile): Der Browser prüft den Code strenger, z. B. auf
// Tippfehler in Namen.

'use strict';

// ---------- Hilfsfunktionen ----------

// Kurzschreibweise: $('#startBtn') holt das Element mit id="startBtn" aus index.html.
const $ = (sel) => document.querySelector(sel);
// Unter diesen Namen merkt sich der Browser Programm und Ton-Einstellung («localStorage»).
const PLAN_KEY = 'uebetimer.plan.v1';
const SOUND_KEY = 'uebetimer.sound.v1';

// Zufällige Kennung, damit jede Übung eindeutig ist.
const uid = () => Math.random().toString(36).slice(2, 10);

// Sekunden als Zeit schreiben: 75 -> "01:15", 3700 -> "1:01:40".
// «%» ist der Rest einer Division, «padStart» ergänzt eine führende Null.
function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Uhrzeit und Datum in Schweizer Schreibweise.
const fmtClock = (d) => d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
const fmtDate = (d) => d.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Zeigt eine der drei Ansichten und versteckt die anderen.
function show(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
    window.scrollTo(0, 0);
}

// ---------- Skala der Uhr ----------
// Die Skala passt sich der Dauer an (5, 10, 20, 30, 60, 120 Min ...).
// Gewählt wird die kleinste, in die die Dauer passt.

// total: Minuten für eine volle Umdrehung. major, minor: Abstand der grossen und kleinen Striche.
const SCALES = [
    { total: 5, major: 1, minor: 0.25 },
    { total: 10, major: 1, minor: 0.5 },
    { total: 20, major: 5, minor: 1 },
    { total: 30, major: 5, minor: 1 },
    { total: 60, major: 5, minor: 1 },
    { total: 120, major: 10, minor: 2 },
    { total: 180, major: 15, minor: 3 },
];

// Findet die passende Skala für eine Dauer in Sekunden.
function scaleFor(sec) {
    const min = sec / 60;
    const s = SCALES.find((sc) => min <= sc.total);
    if (s) return s;
    const total = Math.ceil(min / 60) * 60;
    return { total, major: total / 12, minor: total / 60 };
}

// Stellt Striche und Zahlen einer Uhr ein. Die Striche zeichnet uebe.css;
// hier werden nur die Winkel übergeben (CSS-Variablen, die mit «--» beginnen).
function buildDial(el, scale) {
    el.style.setProperty('--minor', 360 / (scale.total / scale.minor) + 'deg');
    el.style.setProperty('--major', 360 / (scale.total / scale.major) + 'deg');
    const numbers = el.querySelector('.numbers');
    if (!numbers) return;
    numbers.textContent = '';
    for (let v = 0; v < scale.total; v += scale.major) {
        const span = document.createElement('span');
        span.textContent = v;
        span.style.setProperty('--a', (-v / scale.total) * 360 + 'deg');
        numbers.append(span);
    }
}

// Grösse der farbigen Scheibe: die übrige Zeit als Winkel (360 Grad = volle Skala).
function setSweep(el, remainingSec, scale) {
    const deg = Math.min(360, Math.max(0, (remainingSec / 60 / scale.total) * 360));
    el.style.setProperty('--sweep', deg + 'deg');
}

// ---------- Programm (Setup) ----------

// Das Übeprogramm: eine Liste von { id, topic (Thema), sec (Dauer in Sekunden), links? }.
// links: [ { titel, link } ] gibt die Lehrperson in der Übemappe mit, z. B. ein Video oder ein Arbeitsblatt.
let plan = loadPlan();

// Das letzte Programm aus dem Browser holen, sonst drei Beispiele.
// «try … catch»: Ist der Speicher gesperrt, geht es ohne weiter.
function loadPlan() {
    try {
        const data = JSON.parse(localStorage.getItem(PLAN_KEY));
        if (Array.isArray(data) && data.length) return data;
    } catch (e) { /* ohne Speicher weiter */ }
    return [
        { id: uid(), topic: 'Einspielen', sec: 5 * 60 },
        { id: uid(), topic: 'Tonleitern', sec: 10 * 60 },
        { id: uid(), topic: 'Stück', sec: 15 * 60 },
    ];
}

// Speichern, im Browser und in der Übemappe.
function savePlan() {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch (e) { /* egal */ }
    planInMappe();
}

// ---------- Übemappe (Datei-Format: mappe.js, MAPPE.md) ----------
// Übeprogramm und Journal kommen in den Teil "uebetimer" der Übemappe. Die Mappe wird im
// Browser gemerkt und lässt sich als Datei speichern, teilen und wieder öffnen.

let mappe = Mappe.laden();

// Der Abschnitt des Übe-Timers in der Mappe. Fehlende Listen werden ergänzt.
function timerTeil() {
    const t = Mappe.teil(mappe, 'uebetimer', () => ({ version: 1, plan: [], journal: [] }));
    if (!Array.isArray(t.plan)) t.plan = [];
    if (!Array.isArray(t.journal)) t.journal = [];
    return t;
}

// Programm in die Mappe schreiben (dort mit deutschen Namen, siehe MAPPE.md).
function planInMappe() {
    timerTeil().plan = plan.map((p) => ({ thema: p.topic, sekunden: p.sec, ...(p.links && p.links.length ? { links: p.links } : {}) }));
    Mappe.merken(mappe);
}

// Zeitpunkt als Text im internationalen Format, z. B. "2026-11-19T14:05:00.000Z".
const iso = (d) => (d ? new Date(d).toISOString() : null);

// Eine beendete Übesession als Journal-Eintrag der Mappe
function sessionEintrag(s) {
    return {
        start: iso(s.startedAt),
        ende: iso(s.endedAt),
        notizen: $('#generalNotes').value.trim(),
        uebungen: s.items.map((it) => ({
            thema: it.topic,
            geplant: Math.round(it.planned),
            geuebt: Math.round(it.actual),
            start: iso(it.start),
            ende: iso(it.end),
            status: it.status,
            notiz: (it.note || '').trim(),
        })),
    };
}

// ---------- Farben ----------
// Eine feste Farbe für alle Übungen oder "gemischt": jede Übung bekommt zufällig
// eine der hellen Farben, nie zweimal dieselbe hintereinander.

// Farben als Hex-Code: je zwei Zeichen für den Rot-, Grün- und Blauanteil.
const COLORS = {
    rot: '#d8262c',
    gruen: '#5cc96b',
    hellblau: '#4fb6ea',
    orange: '#f5922f',
    gelb: '#f7c925',
};
const MIX = ['gruen', 'hellblau', 'orange', 'gelb'];
const COLOR_KEY = 'uebetimer.farbe.v1';

// colorMode: die gewählte Farbe. mixSeq: die gewürfelte Reihenfolge bei «gemischt».
let colorMode = 'rot';
let mixSeq = [];
try {
    const saved = localStorage.getItem(COLOR_KEY);
    if (saved in COLORS || saved === 'gemischt') colorMode = saved;
} catch (e) { /* egal */ }

// Farbe für die Übung an Position i
function colorAt(i) {
    if (colorMode !== 'gemischt') return COLORS[colorMode];
    while (mixSeq.length <= i) {
        const prev = mixSeq[mixSeq.length - 1];
        const options = MIX.filter((c) => c !== prev);
        mixSeq.push(options[Math.floor(Math.random() * options.length)]);
    }
    return COLORS[mixSeq[i]];
}

// Buttons und Akzente in der Timerfarbe; Text dunkel auf hellen Farben
// «light» schätzt die Helligkeit: Das Auge sieht Grün viel heller als Blau.
function setAccent(hex) {
    const root = document.documentElement.style;
    if (!hex) {
        // "gemischt": neutrale Buttons in Schriftfarbe
        root.setProperty('--accent', 'var(--ink)');
        root.setProperty('--accent-ink', 'var(--panel)');
        return;
    }
    const n = parseInt(hex.slice(1), 16);
    const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140;
    root.setProperty('--accent', hex);
    root.setProperty('--accent-ink', light ? '#1d1d1f' : '#ffffff');
}

// Den gewählten Farbknopf markieren und die Akzentfarbe setzen.
function applyColorMode() {
    for (const b of document.querySelectorAll('.swatch')) {
        b.setAttribute('aria-pressed', String(b.dataset.color === colorMode));
    }
    setAccent(colorMode === 'gemischt' ? null : COLORS[colorMode]);
}

for (const b of document.querySelectorAll('.swatch')) {
    // Klick auf einen Farbknopf: Wahl merken und Liste neu zeichnen.
    b.addEventListener('click', () => {
        colorMode = b.dataset.color;
        mixSeq = []; // bei jedem Klick auf "gemischt" neu würfeln
        try { localStorage.setItem(COLOR_KEY, colorMode); } catch (e) { /* egal */ }
        applyColorMode();
        renderPlan();
    });
}

// Nur echte Internetadressen übernehmen: Die Mappe kann von irgendwoher kommen.
const linksVon = (l) => (Array.isArray(l) ? l : [])
    .filter((x) => x && /^https?:\/\//i.test(x.link)).map((x) => ({ titel: String(x.titel || x.link), link: x.link }));

// Die Links einer Übung zum Antippen. Mehr als vier stehen zugeklappt.
function linkListe(l) {
    const ul = document.createElement('ul');
    ul.className = 'links';
    for (const x of l) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.textContent = x.titel;
        a.href = x.link;
        a.target = '_blank';
        a.rel = 'noopener';
        li.append(a);
        ul.append(li);
    }
    if (l.length <= 4) return ul;
    const d = document.createElement('details');
    d.className = 'links-mehr';
    const s = document.createElement('summary');
    s.textContent = `${l.length} Links`;
    d.append(s, ul);
    return d;
}

// Baut die Liste der Übungen neu auf: pro Übung eine Kopie der Vorlage «planItemTpl»
// aus index.html, mit den Werten gefüllt und mit Reaktionen verbunden.
// focusId: Bei dieser Übung steht danach der Cursor.
function renderPlan(focusId) {
    const list = $('#planList');
    const tpl = $('#planItemTpl');
    list.textContent = '';

    plan.forEach((item, i) => {
        const li = tpl.content.firstElementChild.cloneNode(true);
        const dial = li.querySelector('.dial');
        const topic = li.querySelector('.topic');
        const min = li.querySelector('.min');
        const sec = li.querySelector('.sec');

        topic.value = item.topic;
        min.value = Math.floor(item.sec / 60);
        sec.value = item.sec % 60;
        dial.style.setProperty('--disc', colorAt(i));

        // Die kleine Uhr neben der Übung.
        const updateDial = () => {
            const sc = scaleFor(item.sec);
            buildDial(dial, sc);
            setSweep(dial, item.sec, sc);
        };
        updateDial();

        topic.addEventListener('input', () => { item.topic = topic.value; savePlan(); });

        // Minuten oder Sekunden geändert. «|| 0»: Ein leeres Feld zählt als 0.
        const onDuration = () => {
            const m = Math.max(0, parseInt(min.value, 10) || 0);
            const s = Math.min(59, Math.max(0, parseInt(sec.value, 10) || 0));
            item.sec = m * 60 + s;
            updateDial();
            updateTotal();
            savePlan();
        };
        min.addEventListener('input', onDuration);
        sec.addEventListener('input', onDuration);
        sec.addEventListener('change', () => { sec.value = item.sec % 60; });

        // Pfeile und Löschen. «splice» entfernt einen Eintrag aus der Liste.
        const up = li.querySelector('.up');
        const down = li.querySelector('.down');
        up.disabled = i === 0;
        down.disabled = i === plan.length - 1;
        up.addEventListener('click', () => move(i, -1));
        down.addEventListener('click', () => move(i, 1));
        li.querySelector('.del').addEventListener('click', () => {
            plan.splice(i, 1);
            savePlan();
            renderPlan();
        });

        const links = linksVon(item.links);
        if (links.length) li.append(linkListe(links));

        list.append(li);
        if (item.id === focusId) topic.focus();
    });

    updateTotal();
}

// Übung um eins nach oben (dir = -1) oder unten (1): Die zwei Einträge tauschen.
function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= plan.length) return;
    [plan[i], plan[j]] = [plan[j], plan[i]];
    savePlan();
    renderPlan();
}

// Gesamtdauer anzeigen. «reduce» zählt eine Liste zu einem Wert zusammen.
// Ohne Übung mit Dauer ist der Startknopf gesperrt.
function updateTotal() {
    const valid = plan.filter((p) => p.sec > 0);
    const total = valid.reduce((sum, p) => sum + p.sec, 0);
    $('#planTotal').textContent = valid.length
        ? `${valid.length} ${valid.length === 1 ? 'Übung' : 'Übungen'} · Gesamtdauer ${fmt(total)}`
        : 'Noch keine Übung mit Dauer';
    $('#startBtn').disabled = !valid.length;
}

// Neue, leere Übung mit 5 Minuten.
$('#addBtn').addEventListener('click', () => {
    const item = { id: uid(), topic: '', sec: 5 * 60 };
    plan.push(item);
    savePlan();
    renderPlan(item.id);
});

// ---------- Ton ----------

// «Web Audio»: Der Gong wird berechnet, es gibt keine Tondatei.
// Browser erlauben Ton erst nach einem Klick.
let audioCtx = null;
const soundToggle = $('#soundToggle');
try { soundToggle.checked = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { /* egal */ }
soundToggle.addEventListener('change', () => {
    try { localStorage.setItem(SOUND_KEY, soundToggle.checked ? 'on' : 'off'); } catch (e) { /* egal */ }
});

// Tonausgabe beim Start bereit machen.
function ensureAudio() {
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { audioCtx = null; }
}

// Gong: zwei Sinustöne, bei times > 1 mehrfach hintereinander
// «osc» erzeugt den Ton, «gain» regelt die Lautstärke: rasch laut, dann ausklingen.
function chime(times = 1) {
    if (!audioCtx || !soundToggle.checked) return;
    const t0 = audioCtx.currentTime + 0.05;
    for (let i = 0; i < times; i++) {
        [880, 1320].forEach((freq, j) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const t = t0 + i * 0.7 + j * 0.18;
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
            osc.connect(gain).connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + 1.5);
        });
    }
}

// ---------- Bildschirm wach halten ----------

let wakeLock = null;
// Bittet das Gerät, den Bildschirm nicht abzuschalten. «?.» heisst: nur, wenn der
// Browser das kann.
async function requestWakeLock() {
    try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) { wakeLock = null; }
}
// Der Bildschirm darf wieder abschalten.
function releaseWakeLock() {
    try { wakeLock?.release(); } catch (e) { /* egal */ }
    wakeLock = null;
}

// ---------- Ablauf ----------
// Die Zeit wird immer aus Date.now() berechnet, nicht durch Mitzählen.
// So bleibt der Timer auch genau, wenn der Tab im Hintergrund gedrosselt wird.

const bigDial = $('#bigDial');
// «session» beschreibt das laufende Üben. null = es läuft nichts.
let session = null;
let loopId = null;

// Start: Aus dem Programm wird eine neue «session», danach läuft «tick» alle 0.2 Sekunden.
function startProgram() {
    // Farbe nach Position in der Liste, so wie bei den kleinen Uhren
    const items = plan.map((p, i) => ({ ...p, color: colorAt(i) })).filter((p) => p.sec > 0);
    if (!items.length) return;
    ensureAudio();

    session = {
        startedAt: new Date(),
        endedAt: null,
        index: 0,
        paused: false,
        segStart: 0,   // Zeitpunkt (ms), seit dem das aktuelle Stück läuft
        accum: 0,      // Sekunden, die vor der letzten Pause schon gelaufen sind
        scale: null,
        items: items.map((p) => ({
            topic: p.topic.trim() || 'Ohne Thema',
            planned: p.sec,
            color: p.color,
            links: linksVon(p.links),
            actual: 0,
            start: null,
            end: null,
            status: 'nicht geübt',
            note: '',
        })),
    };

    buildProgress();
    show('run');
    requestWakeLock();
    beginItem(0, Date.now());
    loopId = setInterval(tick, 200);
}

// Übung Nummer i beginnt zum Zeitpunkt startMs (in Millisekunden). Gezählt wird ab 0.
function beginItem(i, startMs) {
    session.index = i;
    session.accum = 0;
    session.segStart = startMs;
    session.paused = false;
    const item = session.items[i];
    $('#runLinks').replaceChildren(...(item.links.length ? [linkListe(item.links)] : []));
    item.start = new Date(startMs);
    item.status = 'läuft';
    bigDial.style.setProperty('--disc', item.color);
    setAccent(item.color);
    rebuildScale();
    renderRun();
}

// Skala der grossen Uhr zur aktuellen Übung.
function rebuildScale() {
    session.scale = scaleFor(current().planned);
    buildDial(bigDial, session.scale);
}

// Die Übung, die gerade läuft.
const current = () => session.items[session.index];

// Wie viele Sekunden der aktuellen Übung schon vorbei sind (ohne Pausen).
function elapsed() {
    return session.accum + (session.paused ? 0 : (Date.now() - session.segStart) / 1000);
}

// Fünfmal pro Sekunde: Ist die Übung fertig, kommt die nächste, sonst nur die Anzeige auffrischen.
function tick() {
    if (!session || session.endedAt) return;
    // Falls der Tab lange im Hintergrund war, können mehrere Übungen fällig sein
    while (!session.paused && elapsed() >= current().planned) {
        const item = current();
        const endMs = session.segStart + (item.planned - session.accum) * 1000;
        item.actual = item.planned;
        item.end = new Date(endMs);
        item.status = 'erledigt';
        if (session.index + 1 < session.items.length) {
            chime(1);
            beginItem(session.index + 1, endMs);
        } else {
            chime(3);
            finishProgram();
            return;
        }
    }
    renderRun();
}

// Anzeige während des Übens: Nummer, Thema, Restzeit, Scheibe, Balken, Titel des Tabs.
function renderRun() {
    const item = current();
    const remaining = item.planned - elapsed();
    const n = session.items.length;

    $('#runCount').textContent = `Übung ${session.index + 1} von ${n}`;
    $('#runTopic').textContent = item.topic;
    $('#runTime').textContent = fmt(Math.ceil(remaining));
    setSweep(bigDial, remaining, session.scale);

    const next = session.items[session.index + 1];
    $('#runNext').textContent = next ? `Als Nächstes: ${next.topic} (${fmt(next.planned)})` : 'Letzte Übung – gleich geschafft!';

    $('#run').classList.toggle('paused', session.paused);
    $('#pauseBtn').textContent = session.paused ? '▶ Weiter' : '❚❚ Pause';
    document.title = `${fmt(Math.ceil(remaining))} · ${item.topic} – Übe-Timer`;

    // Fortschrittsbalken
    const bars = $('#runProgress').children;
    session.items.forEach((it, i) => {
        let frac = 0;
        if (i < session.index) frac = 1;
        else if (i === session.index) frac = Math.min(1, elapsed() / it.planned);
        bars[i].firstChild.style.width = frac * 100 + '%';
    });
}

// Ein Balken pro Übung, so breit wie ihre Dauer.
function buildProgress() {
    const bar = $('#runProgress');
    bar.textContent = '';
    for (const it of session.items) {
        const span = document.createElement('span');
        span.style.flex = String(it.planned);
        span.title = it.topic;
        span.style.setProperty('--disc', it.color);
        span.append(document.createElement('i'));
        bar.append(span);
    }
}

// Pause merkt sich die gelaufene Zeit, «Weiter» setzt den Startpunkt neu.
function togglePause() {
    if (!session || session.endedAt) return;
    if (session.paused) {
        session.segStart = Date.now();
        session.paused = false;
    } else {
        session.accum = elapsed();
        session.paused = true;
    }
    renderRun();
}

// Die laufende Übung um eine Minute verlängern.
function addMinute() {
    if (!session || session.endedAt) return;
    current().planned += 60;
    const bar = $('#runProgress').children[session.index];
    bar.style.flex = String(current().planned);
    rebuildScale();
    renderRun();
}

// Zur nächsten Übung springen.
function skipItem() {
    if (!session || session.endedAt) return;
    const item = current();
    item.actual = elapsed();
    item.end = new Date();
    item.status = 'übersprungen';
    if (session.index + 1 < session.items.length) {
        beginItem(session.index + 1, Date.now());
    } else {
        finishProgram();
    }
}

// Abbrechen, nach Rückfrage.
function stopProgram() {
    if (!session || session.endedAt) return;
    if (!confirm('Übeprogramm jetzt beenden?')) return;
    const item = current();
    item.actual = elapsed();
    item.end = new Date();
    item.status = item.actual >= 1 ? 'abgebrochen' : 'nicht geübt';
    finishProgram();
}

// Ende: Journal zeigen und in die Übemappe schreiben.
function finishProgram() {
    clearInterval(loopId);
    session.endedAt = new Date();
    releaseWakeLock();
    document.title = 'Übe-Timer – Marc Scheidegger';
    applyColorMode();
    renderJournal();
    // Session ins Journal der Mappe; Notizen werden laufend nachgetragen
    const journal = timerTeil().journal;
    session.mappeIndex = journal.length;
    journal.push(sessionEintrag(session));
    Mappe.merken(mappe);
    mappeAnzeigen();
    show('done');
}

// Notizen nach dem Üben in den Mappen-Eintrag übernehmen
function eintragAktualisieren() {
    if (!session || session.mappeIndex === undefined) return;
    const journal = timerTeil().journal;
    if (!journal[session.mappeIndex]) return;
    journal[session.mappeIndex] = sessionEintrag(session);
    Mappe.merken(mappe);
}

// Die Knöpfe mit den Funktionen verbinden.
$('#startBtn').addEventListener('click', startProgram);
$('#pauseBtn').addEventListener('click', togglePause);
$('#plusBtn').addEventListener('click', addMinute);
$('#skipBtn').addEventListener('click', skipItem);
$('#stopBtn').addEventListener('click', stopProgram);

// Leertaste = Pause, ausser man tippt gerade in ein Feld.
document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || $('#run').hidden) return;
    if (e.target.closest('input, textarea, button')) return;
    e.preventDefault();
    togglePause();
});

// Zurück auf der Seite: Bildschirm wieder wach halten und die Zeit sofort nachrechnen.
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && session && !session.endedAt) {
        requestWakeLock();
        tick();
    }
});

// Warnung, wenn man die Seite mitten im Üben schliessen will.
window.addEventListener('beforeunload', (e) => {
    if (session && !session.endedAt) e.preventDefault();
});

// ---------- Journal ----------

// Tatsächlich geübte Zeit aller Übungen.
function totalPracticed() {
    return session.items.reduce((sum, it) => sum + it.actual, 0);
}

// Zusammenfassung und pro Übung ein Notizfeld.
// Text in `…${x}…` wird mit den Werten gefüllt. «createElement» baut neue Elemente.
// «textContent» setzt reinen Text: Eingaben werden nie als Code ausgeführt.
function renderJournal() {
    const done = session.items.filter((it) => it.status === 'erledigt').length;
    const planned = session.items.reduce((sum, it) => sum + it.planned, 0);
    $('#doneSummary').textContent =
        `${fmtDate(session.startedAt)}, ${fmtClock(session.startedAt)}–${fmtClock(session.endedAt)} · ` +
        `geübt ${fmt(totalPracticed())} von ${fmt(planned)} · ${done} von ${session.items.length} Übungen erledigt`;

    const list = $('#doneList');
    list.textContent = '';
    for (const it of session.items) {
        const li = document.createElement('li');
        const row = document.createElement('div');
        row.className = 'row';

        const topic = document.createElement('span');
        topic.className = 'j-topic';
        topic.textContent = it.topic;

        const meta = document.createElement('span');
        meta.className = 'j-meta';
        const when = it.start && it.end ? `${fmtClock(it.start)}–${fmtClock(it.end)} · ` : '';
        meta.textContent = `${when}${fmt(it.actual)} / ${fmt(it.planned)}`;

        const badge = document.createElement('span');
        badge.className = 'badge' + (it.status === 'erledigt' ? ' ok' : '');
        badge.textContent = it.status;

        row.append(topic, meta, badge);

        const note = document.createElement('textarea');
        note.rows = 2;
        note.placeholder = 'Notiz zu dieser Übung (Tempo, Fortschritt, Probleme …)';
        note.addEventListener('input', () => { it.note = note.value; eintragAktualisieren(); });

        li.append(row, note);
        list.append(li);
    }
    $('#generalNotes').value = '';
}

// Dasselbe Journal als reiner Text zum Herunterladen.
function journalText() {
    const s = session;
    const planned = s.items.reduce((sum, it) => sum + it.planned, 0);
    const lines = [
        'ÜBE-JOURNAL',
        '===========',
        '',
        `Datum:   ${fmtDate(s.startedAt)}`,
        `Zeit:    ${fmtClock(s.startedAt)}–${fmtClock(s.endedAt)}`,
        `Geübt:   ${fmt(totalPracticed())} (geplant ${fmt(planned)})`,
        '',
        'ÜBUNGEN',
        '-------',
    ];
    s.items.forEach((it, i) => {
        const when = it.start && it.end ? `, ${fmtClock(it.start)}–${fmtClock(it.end)}` : '';
        lines.push(`${i + 1}. ${it.topic}`);
        lines.push(`   ${fmt(it.actual)} von ${fmt(it.planned)} · ${it.status}${when}`);
        if (it.note.trim()) {
            for (const l of it.note.trim().split('\n')) lines.push(`   > ${l}`);
        }
        lines.push('');
    });
    const general = $('#generalNotes').value.trim();
    if (general) {
        lines.push('NOTIZEN', '-------', general, '');
    }
    return lines.join('\n');
}

// Aus dem Text eine Datei bauen und den Download anstossen, ganz ohne Server.
$('#downloadBtn').addEventListener('click', () => {
    const d = session.startedAt;
    const pad = (n) => String(n).padStart(2, '0');
    const name = `uebe-journal-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.txt`;
    const blob = new Blob(['﻿' + journalText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Zurück zum Programm.
$('#backBtn').addEventListener('click', () => {
    session = null;
    renderPlan();
    show('setup');
});

$('#generalNotes').addEventListener('input', eintragAktualisieren);

// ---------- Übemappe: Anzeige und Knöpfe ----------

const fmtTag = (d) => new Date(d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// Name, Anzahl Einträge und letzter Übetag.
function mappeAnzeigen() {
    const journal = timerTeil().journal;
    $('#mappeName').value = mappe.name || '';
    const letzte = journal[journal.length - 1];
    $('#mappeStatus').textContent = journal.length
        ? `${journal.length} ${journal.length === 1 ? 'Eintrag' : 'Einträge'} im Journal · zuletzt geübt am ${fmtTag(letzte.start)}`
        : 'Noch keine Einträge – nach dem Üben kommt jede Session automatisch ins Journal.';
    $('#mappeJournalBtn').hidden = !journal.length;
    if (!$('#mappeJournal').hidden) journalListe();
}

// Alle Sessions der Mappe, neueste zuerst
function journalListe() {
    const box = $('#mappeJournal');
    box.textContent = '';
    const journal = timerTeil().journal.slice().reverse();
    for (const e of journal) {
        const sec = document.createElement('section');
        sec.className = 'mappe-eintrag';
        const kopf = document.createElement('h3');
        const geuebt = e.uebungen.reduce((sum, u) => sum + (u.geuebt || 0), 0);
        const geplant = e.uebungen.reduce((sum, u) => sum + (u.geplant || 0), 0);
        kopf.textContent = `${fmtTag(e.start)}, ${fmtClock(new Date(e.start))}–${e.ende ? fmtClock(new Date(e.ende)) : '?'}`;
        const sub = document.createElement('p');
        sub.className = 'j-meta';
        sub.textContent = `geübt ${fmt(geuebt)} von ${fmt(geplant)}`;
        const ol = document.createElement('ol');
        ol.className = 'journal';
        for (const u of e.uebungen) {
            const li = document.createElement('li');
            const row = document.createElement('div');
            row.className = 'row';
            const topic = document.createElement('span');
            topic.className = 'j-topic';
            topic.textContent = u.thema;
            const meta = document.createElement('span');
            meta.className = 'j-meta';
            meta.textContent = `${fmt(u.geuebt)} / ${fmt(u.geplant)}`;
            const badge = document.createElement('span');
            badge.className = 'badge' + (u.status === 'erledigt' ? ' ok' : '');
            badge.textContent = u.status;
            row.append(topic, meta, badge);
            li.append(row);
            if (u.notiz) {
                const n = document.createElement('p');
                n.className = 'j-notiz';
                n.textContent = u.notiz;
                li.append(n);
            }
            ol.append(li);
        }
        sec.append(kopf, sub, ol);
        if (e.notizen) {
            const n = document.createElement('p');
            n.className = 'j-notiz';
            n.textContent = e.notizen;
            sec.append(n);
        }
        box.append(sec);
    }
}

// Teilen (iPad/Handy) bzw. herunterladen (Computer)
const teilenMoeglich = Mappe.kannTeilen();
// Mappe teilen oder speichern. Der Knopf zeigt kurz «Gespeichert».
function mappeWeitergeben(knopf) {
    if (session && session.mappeIndex !== undefined) eintragAktualisieren();
    const gespeichert = () => {
        if (!knopf) return;
        const alt = knopf.textContent;
        knopf.textContent = 'Gespeichert ✓';
        setTimeout(() => { knopf.textContent = alt; }, 1800);
    };
    if (teilenMoeglich) {
        // Kann der Browser die Datei doch nicht teilen, wird sie heruntergeladen
        Mappe.teilen(mappe).then((r) => { if (r === 'heruntergeladen') gespeichert(); });
    } else {
        Mappe.herunterladen(mappe);
        gespeichert();
    }
}
for (const id of ['#mappeTeilenBtn', '#doneMappeBtn']) {
    $(id).textContent = teilenMoeglich ? '↗ Mappe teilen' : '⬇ Mappe speichern';
    $(id).addEventListener('click', (e) => mappeWeitergeben(e.currentTarget));
}

// Name in der Mappe nachführen.
$('#mappeName').addEventListener('input', (e) => {
    mappe.name = e.target.value.trim();
    Mappe.merken(mappe);
});

// Frühere Sessions ein- und ausblenden.
$('#mappeJournalBtn').addEventListener('click', (e) => {
    const box = $('#mappeJournal');
    box.hidden = !box.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!box.hidden));
    e.currentTarget.textContent = box.hidden ? 'Journal ansehen' : 'Journal ausblenden';
    if (!box.hidden) journalListe();
});

// Mappe öffnen: ersetzt die Mappe im Browser und übernimmt das Übeprogramm daraus
$('#mappeDatei').addEventListener('change', (e) => {
    const datei = e.target.files[0];
    e.target.value = '';
    if (!datei) return;
    Mappe.oeffnen(datei).then((m) => {
        const bisher = timerTeil().journal.length;
        if (bisher && !confirm(`Die geöffnete Mappe ersetzt die aktuelle (${bisher} ${bisher === 1 ? 'Eintrag' : 'Einträge'} im Journal). Weiter?`)) return;
        mappe = m;
        const t = timerTeil();
        if (t.plan.length) {
            plan = t.plan.map((p) => ({ id: uid(), topic: String(p.thema || ''), sec: Math.max(0, Math.round(Number(p.sekunden) || 0)), links: linksVon(p.links) }));
            try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch (err) { /* egal */ }
            renderPlan();
        } else {
            planInMappe();   // Mappe ohne Übeprogramm: das aktuelle übernehmen
        }
        Mappe.merken(mappe);
        mappeAnzeigen();
        $('#mappeMeldung').textContent = `Mappe${mappe.name ? ' von ' + mappe.name : ''} geöffnet – ${t.journal.length} ${t.journal.length === 1 ? 'Eintrag' : 'Einträge'} im Journal.`;
    }).catch((err) => {
        $('#mappeMeldung').textContent = err.message;
    });
});

// Leere Mappe beginnen, nach Rückfrage.
$('#mappeNeuBtn').addEventListener('click', () => {
    const bisher = timerTeil().journal.length;
    if (bisher && !confirm('Neue, leere Mappe beginnen? Das Journal der aktuellen Mappe wird aus diesem Browser entfernt – speichere oder teile sie vorher, wenn du sie behalten willst.')) return;
    mappe = Mappe.neu();
    planInMappe();
    mappeAnzeigen();
    $('#mappeMeldung').textContent = 'Neue Mappe begonnen.';
});

// ---------- Aufgaben aus einem Link ----------
// Die Lehrperson teilt Übeaufgaben als Link: …/#auftrag=1.<Text>. Der Text ist die Liste
// [ [Thema, Minuten, [ [Titel, Link], … ]], … ] als JSON, verpackt in Base64 («-» und «_» statt «+» und «/»).
// Was hinter «#» steht, schickt der Browser nicht an den Server. Gebaut wird der Link in
// sus-dashboard.js im Projekt Bibliothek. Das Journal bleibt, und das bisherige Programm lässt sich zurückholen.
let planVorher = null;

// Liest die Aufgaben aus der Adresse. null = dort steht kein gültiger Auftrag.
function auftragLesen(adresse) {
    const m = /^#auftrag=1\.([\w-]+)$/.exec(adresse);
    if (!m) return null;
    try {
        const roh = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
        const liste = JSON.parse(new TextDecoder().decode(Uint8Array.from(roh, (z) => z.charCodeAt(0))));
        const neu = liste.slice(0, 12).filter((a) => Array.isArray(a) && String(a[0] || '').trim()).map((a) => ({
            id: uid(),
            topic: String(a[0]).trim().slice(0, 80),
            sec: Math.min(600, Math.max(1, Math.round(Number(a[1]) || 5))) * 60,
            links: linksVon((Array.isArray(a[2]) ? a[2] : []).slice(0, 12).map((l) => ({ titel: l && l[0], link: l && l[1] }))),
        }));
        return neu.length ? neu : null;
    } catch (e) { return null; }
}

function auftragUebernehmen() {
    if (!location.hash.startsWith('#auftrag=')) return;
    const neu = auftragLesen(location.hash);
    // Adresse wieder kürzen: Sonst käme der Auftrag bei jedem Neuladen zurück und überschriebe eigene Änderungen
    history.replaceState(null, '', location.pathname + location.search);
    if (neu) {
        if (!planVorher) planVorher = plan;   // denselben Link zweimal geöffnet: das eigene Programm bleibt greifbar
        plan = neu;
        savePlan();
        renderPlan();
    }
    $('#auftragText').textContent = neu
        ? `Neue Aufgaben übernommen: ${neu.length} ${neu.length === 1 ? 'Übung' : 'Übungen'}. Viel Spass beim Üben!`
        : 'Dieser Link ist nicht vollständig. Öffne ihn noch einmal oder frag deine Lehrperson.';
    $('#auftragZurueck').hidden = !neu;
    $('#auftragHinweis').hidden = false;
}

$('#auftragZurueck').addEventListener('click', () => {
    plan = planVorher;
    savePlan();
    renderPlan();
    $('#auftragHinweis').hidden = true;
});
// Der Übe-Timer ist schon offen, und jemand öffnet einen Link
window.addEventListener('hashchange', auftragUebernehmen);

// ---------- Start ----------
// Beim Laden der Seite einmal alles anzeigen. Ab hier wartet das Programm auf Klicks.

applyColorMode();
renderPlan();
planInMappe();
mappeAnzeigen();
auftragUebernehmen();
