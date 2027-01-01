/*
 * Einwilligungs-Modul (Cookie-Banner) fuer start.kaspareit-trading.com, seit 15.10.2026.
 *
 * Grundsatz: Das Banner erscheint NUR, wenn in WERKZEUGE mindestens ein nicht notwendiges
 * Werkzeug eingetragen ist (z. B. Meta-Pixel). Solange die Liste leer ist, passiert nichts:
 * kein Banner, kein Speichern, keine Anfrage an Dritte. So bleibt die Seite ohne Tracking banner-frei.
 *
 * Abnahme/Test: ?einwilligung=test an die Adresse haengen. Dann erscheint das Banner mit der
 * Besucherstatistik, die im Test nichts sendet (nur Konsole); gespeichert wird getrennt unter "kt-einwilligung-test".
 *
 * Besucherstatistik (live seit 22.12.2026): laeuft nur, wenn STAT_AN = true ist. Bei false bleibt die
 * Seite wie bisher ohne Banner. Umschalten nur nach Alex' Ja und nachdem der Zaehler auf dem KT-Chat-Server laeuft.
 *
 * Werkzeug freischalten (spaeter, z. B. Meta-Pixel): Eintrag in WERKZEUGE mit id, Name, Zweck
 * (DE/EN) und laden()-Funktion. laden() laeuft erst nach Zustimmung, bei jedem Seitenaufruf.
 * Vorher die Datenschutzerklaerung um das Werkzeug ergaenzen.
 *
 * Gespeichert wird nur die Entscheidung selbst (localStorage "kt-einwilligung"), das ist fuer
 * den gewuenschten Dienst unbedingt erforderlich (Paragraf 25 Abs. 2 Nr. 2 TDDDG).
 * Eingebunden wird die Datei von scripts\veroeffentlichen.ps1 (Marker EINWILLIGUNG-START/-ENDE) (nur start).
 */
(function () {
  'use strict';

  var VERSION = 1; // erhoehen, wenn neue Werkzeuge dazukommen: dann wird neu gefragt
  var WERKZEUGE = [
    // Beispiel fuer spaeter (NICHT aktiv). Zweck-Text muss Anbieter und Drittland nennen (Meta, USA):
    // { id: 'meta', name: 'Meta-Pixel', zweck: { de: 'Misst, ob Besucher aus unserer Werbung bei Facebook und Instagram kommen. Anbieter Meta, Datenübermittlung in die USA.', en: 'Measures whether visitors come from our ads on Facebook and Instagram. Provider Meta, data transfer to the USA.' },
    //   laden: function () { /* Pixel-Code */ },
    //   entfernen: function () { ['_fbp', '_fbc'].forEach(function (n) { ['', '; domain=.kaspareit-trading.com'].forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; }); }); } }
  ];

  var test = /[?&]einwilligung=test\b/.test(location.search);

  // BESUCHERSTATISTIK (Alex 22.12.2026 ueber den Vorstand: „Mit Banner“). Zaehlt nur nach Zustimmung und nur auf den
  // Seiten in STAT_SEITEN: Aufruf, Herkunftsgruppe, Preisbereich gesehen, Preis-Klick, Kasse. Kein Cookie, keine Kennung,
  // im Browser wird nur die Entscheidung gespeichert. Meldet der Browser Global Privacy Control oder Do Not Track,
  // wird gar nicht gefragt und nicht gezaehlt. Server: KT-Chat /api/besuch (Entwurf outputs\entwurf-besucherzaehler-2026-12-17).
  // Im Test (?einwilligung=test) erscheint das Banner auf jeder Seite, gesendet wird dann nichts (nur Konsole).
  var STAT_AN = true; // LIVE-SCHALTER: an seit 22.12.2026 (Ja Alex ueber den Vorstand). Rueckweg: false, dann veroeffentlichen.ps1
  var STAT_ZIEL = 'https://chat.kaspareit-trading.com:8443/api/besuch';
  var STAT_SEITEN = { 'start.kaspareit-trading.com/': 'kt-start', 'start.kaspareit-trading.com/angebot/': 'kt-angebot' }; // alltime-high.com bewusst nicht (Alex 22.12.2026: „Erst zwei Seiten“), Entscheidung ab 05.01.2027
  var statSeite = STAT_SEITEN[location.host + location.pathname];
  var gpc = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  if ((STAT_AN && statSeite && !gpc) || test) {
    WERKZEUGE.push({ id: 'statistik', name: 'Besucherstatistik', name_en: 'Visitor statistics',
      zweck: { de: 'Zählt auf unserem eigenen Server, wie oft diese Seite aufgerufen wird, aus welcher Art von Quelle Besuche kommen (zum Beispiel Suchmaschine oder YouTube) und ob Preisbereich und Kaufknöpfe gesehen oder angeklickt werden. Dauerhaft gespeichert werden nur Summen je Tag, ohne Cookies, ohne Kennung.',
               en: 'Counts on our own server how often this page is opened, what kind of source visits come from (for example a search engine or YouTube) and whether the price section and buy buttons are seen or clicked. Only daily totals are stored permanently, no cookies, no identifier.' },
      laden: function () { statStarten(test ? null : statSeite); },
      entfernen: function () { statAktiv = false; } });
  }
  if (!WERKZEUGE.length) return;

  var statAktiv = false;
  function statStarten(seite) {
    if (statAktiv || !window.fetch) return;
    statAktiv = true;
    var schon = {};
    function senden(e, h) {
      if (!statAktiv) return;
      if (!seite) { if (window.console) console.log('[Einwilligung] Statistik (Test, nichts gesendet):', e, h || ''); return; }
      try { fetch(STAT_ZIEL + '?s=' + seite + '&e=' + e + (h ? '&h=' + h : ''), { method: 'POST', mode: 'no-cors', credentials: 'omit', cache: 'no-store', keepalive: true, referrerPolicy: 'strict-origin' }).catch(function () {}); } catch (x) {}
    }
    function einmal(e) { if (!schon[e]) { schon[e] = 1; senden(e); } }
    // Herkunft nur als Gruppe. Die Adresse der vorigen Seite verlaesst den Browser nicht.
    function herkunft() {
      var q = new URLSearchParams(location.search), u = (q.get('utm_source') || '').toLowerCase(), r = '';
      if (u) return /youtube|^yt$/.test(u) ? 'youtube' : /meta|facebook|^fb$|instagram|^ig$/.test(u) ? 'meta' : /newsletter|mail/.test(u) ? 'newsletter' : 'kampagne';
      if (q.has('fbclid')) return 'meta';
      try { r = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (x) {}
      if (!r) return 'direkt';
      if (r === location.hostname) return 'intern';
      var hat = function (re) { return re.test(r); };
      if (hat(/(^|\.)(kaspareit-trading\.(com|de)|alltime-high\.com)$/)) return 'eigene';
      if (hat(/(^|\.)(youtube\.com|youtu\.be)$/)) return 'youtube';
      if (hat(/(^|\.)(facebook\.com|instagram\.com|fb\.com|fb\.me)$/)) return 'meta';
      if (hat(/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai)$/)) return 'ki';
      if (hat(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|startpage\.com|qwant\.com|search\.brave\.com)$/)) return 'suche';
      if (hat(/(^|\.)(t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|tiktok\.com|reddit\.com|discord\.com|t\.me|whatsapp\.com)$/)) return 'social';
      return 'andere';
    }
    // Neu laden und Zurueck (z. B. von der Kasse) zaehlen nicht als neuer Aufruf.
    var nav = ((performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}).type;
    if (nav !== 'reload' && nav !== 'back_forward') senden('aufruf', herkunft());
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
      var a = t.closest('a[href]'), h = a ? a.getAttribute('href') : '';
      if (h === '#preise' || h === '#preis' || t.closest('.abo-schalter')) einmal('preis_klick');
      else if (a && /copecart\.com\/products\//.test(a.href)) einmal('kasse');
    }, true);
    var p = document.getElementById('preise') || document.getElementById('preis');
    if (p && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { einmal('preis_gesehen'); io.disconnect(); return; } }, { rootMargin: '0px 0px -40% 0px' });
      io.observe(p);
    }
  }

  var SCHLUESSEL = test ? 'kt-einwilligung-test' : 'kt-einwilligung';
  var en = /^en/i.test(document.documentElement.lang || '');
  var einzeln = WERKZEUGE.length === 1;
  var T = en ? {
    titel: 'Your privacy',
    text: 'With your consent we count on this page how often it is opened, what kind of source visits come from (for example a search engine or YouTube) and whether the price section and buy buttons are seen or clicked. For this, a small script reports these events one by one to our own server; as with every page request, your IP address and browser details are sent along. Only daily totals are stored permanently, without cookies and without an identifier. Declining has no disadvantages. You can change your choice at any time via “Privacy settings” at the bottom of the page.',
    alle: einzeln ? 'Agree' : 'Accept all', keine: einzeln ? 'Decline' : 'Necessary only', einstellungen: 'Settings', speichern: 'Save selection',
    notwendig: 'Necessary', notwendigText: 'Stores only your choice in this banner. Always active.',
    datenschutz: 'Privacy policy', datenschutzUrl: '/datenschutz/', link: 'Privacy settings'
  } : {
    titel: 'Deine Privatsphäre',
    text: 'Mit deiner Zustimmung zählen wir auf dieser Seite, wie oft sie aufgerufen wird, aus welcher Art von Quelle die Besuche kommen (zum Beispiel Suchmaschine oder YouTube) und ob Preisbereich und Kaufknöpfe gesehen oder angeklickt werden. Dafür meldet ein kleines Skript diese Ereignisse einzeln an unseren eigenen Server; wie bei jedem Seitenaufruf gehen deine IP-Adresse und die Angabe deines Browsers mit. Dauerhaft gespeichert werden nur Tagessummen, ohne Cookies und ohne Kennung. Ablehnen hat keine Nachteile. Deine Wahl kannst du jederzeit unten auf der Seite über „Datenschutz-Einstellungen“ ändern.',
    alle: einzeln ? 'Zustimmen' : 'Alle akzeptieren', keine: einzeln ? 'Ablehnen' : 'Nur notwendige', einstellungen: 'Einstellungen', speichern: 'Auswahl speichern',
    notwendig: 'Notwendig', notwendigText: 'Speichert nur deine Auswahl in diesem Banner. Immer aktiv.',
    datenschutz: 'Datenschutzerklärung', datenschutzUrl: '/datenschutz/', link: 'Datenschutz-Einstellungen'
  };

  var MAX_ALTER = 365 * 24 * 3600 * 1000; // nach 12 Monaten neu fragen
  function lesen() {
    try {
      var s = JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null');
      if (!s || s.v !== VERSION || !s.werkzeuge) return null;
      if (!(Date.now() - new Date(s.datum).getTime() < MAX_ALTER)) return null;
      // neues Werkzeug ohne gespeicherte Entscheidung: neu fragen
      for (var i = 0; i < WERKZEUGE.length; i++) if (!(WERKZEUGE[i].id in s.werkzeuge)) return null;
      return s;
    } catch (e) { return null; }
  }
  function weg(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  function jedes(liste, fn) { Array.prototype.forEach.call(liste, fn); }
  function schreiben(auswahl) {
    var s = { v: VERSION, datum: new Date().toISOString(), werkzeuge: auswahl };
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch (e) {}
    return s;
  }

  var geladen = {};
  function anwenden(s) {
    WERKZEUGE.forEach(function (w) {
      if (s.werkzeuge[w.id] && !geladen[w.id]) {
        geladen[w.id] = true;
        try { w.laden(); } catch (e) {}
      }
    });
    try { document.dispatchEvent(new CustomEvent('kt-einwilligung', { detail: s })); } catch (e) {}
    // Widerruf eines bereits geladenen Werkzeugs: dessen Cookies loeschen (entfernen()), dann neu laden.
    var widerrufen = WERKZEUGE.filter(function (w) { return geladen[w.id] && !s.werkzeuge[w.id]; });
    widerrufen.forEach(function (w) { try { if (w.entfernen) w.entfernen(); } catch (e) {} });
    if (widerrufen.length) location.reload();
  }

  var css = '' +
    '#kt-ew{position:fixed;max-height:calc(100vh - 16px);overflow-y:auto;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;' +
    'background:#0f1617;color:#e7eced;border:1px solid rgba(64,198,204,.35);border-radius:14px;' +
    'box-shadow:0 18px 50px rgba(0,0,0,.55);padding:20px 20px 16px;font:15px/1.55 Manrope,-apple-system,"Helvetica Neue",Arial,sans-serif}' +
    '#kt-ew h2{outline:none;margin:0 0 6px;font-size:17px;font-weight:700;color:#e7eced;letter-spacing:0}' +
    '#kt-ew p{margin:0 0 12px;color:#bac4c6}' +
    '#kt-ew a{color:#40C6CC}' +
    '#kt-ew .kt-ew-knoepfe{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}' +
    '#kt-ew button{flex:1 1 150px;min-height:44px;border-radius:10px;font:inherit;font-weight:700;cursor:pointer;padding:10px 14px}' +
    '#kt-ew .kt-ew-ja,#kt-ew .kt-ew-nein{background:#D8AE5E;color:#0a0f10;border:1px solid #D8AE5E}' +
    '#kt-ew .kt-ew-mehr{background:transparent;color:#e7eced;border:1px solid rgba(231,236,237,.35)}' +
    '#kt-ew button:focus-visible{outline:2px solid #40C6CC;outline-offset:2px}' +
    '#kt-ew .kt-ew-liste{display:none;margin:4px 0 12px;border-top:1px solid rgba(231,236,237,.12)}' +
    '#kt-ew.kt-ew-offen .kt-ew-liste{display:block}' +
    '#kt-ew label{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid rgba(231,236,237,.12);cursor:pointer}' +
    '#kt-ew label b{display:block;color:#e7eced}' +
    '#kt-ew label span{color:#8f999b;font-size:14px}' +
    '#kt-ew input{margin-top:4px;width:18px;height:18px;accent-color:#40C6CC;flex:0 0 auto}' +
    // Handy (01.01.2027): kompakter, Wortlaut und Auswahl unveraendert. Die Hauptknoepfe der Startseite ruecken ueber das Banner
    // (Abstand --kt-ew-platz aus platz()), der Rest des ersten Bildschirms, den das Banner sonst verdecken wuerde, erscheint nach der Wahl.
    '@media (max-width:760px){#kt-ew{left:8px;right:8px;bottom:8px;padding:11px 12px 10px;font-size:13px;line-height:1.36}' +
    '#kt-ew h2{font-size:15px;margin:0 0 3px}#kt-ew p{margin:0 0 8px}#kt-ew .kt-ew-knoepfe{flex-wrap:nowrap;gap:6px;margin-top:0}' +
    '#kt-ew button{flex:1 1 0;min-width:0;padding:8px 2px}' +
    'html.kt-ew-da .hero-sticky .hero-content{padding-bottom:var(--kt-ew-platz,84px)}' +
    'html.kt-ew-da .hero-content .sub,html.kt-ew-da .hero-content .saeulen-liste,html.kt-ew-da .hero-content .vertrauen{display:none}' +
    'html.kt-ew-da .hero-content h1{font-size:clamp(25px,8.6vw,40px);margin:8px 0 16px}' +
    'html.kt-ew-da .hero-content .hero-cta{flex-wrap:nowrap;gap:10px}html.kt-ew-da .hero-content .hero-cta .btn{flex:1 1 auto;padding-left:12px;padding-right:12px;text-align:center;white-space:nowrap}}' +
    '@media (max-width:359px){#kt-ew button{font-size:12px}}' +
    '@media (max-width:760px) and (max-height:700px){html.kt-ew-da .hero-content .kicker{display:none}html.kt-ew-da .hero-content h1{font-size:clamp(17px,6.9vw,30px);margin:0 0 12px}}' +
    '@media (max-width:760px) and (max-height:600px){html.kt-ew-da .hero-content h1{font-size:17px;margin:0 0 8px}}' +
    // Chat-Knopf (KT-Chat) liegt sonst auf schmalen Bildschirmen ueber dem Knopf "Einstellungen". Er kommt nach der Wahl wieder.
    '@media (max-width:720px){html.kt-ew-da #ktc-knopf{visibility:hidden}}';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var box = null;
  // Platz unter den Hauptknoepfen, solange das Banner offen ist: von der Oberkante des Banners bis zum Ende des ersten Bildschirms.
  function platz() {
    var h = document.querySelector('.hero-sticky');
    if (!box || !h || box.classList.contains('kt-ew-offen')) return;
    document.documentElement.style.setProperty('--kt-ew-platz', Math.max(84, Math.round(h.offsetHeight - box.getBoundingClientRect().top + 14)) + 'px');
  }
  window.addEventListener('resize', platz);
  function zeigen(offen) {
    weg(box);
    var s = lesen();
    var st = document.getElementById('kt-ew-css');
    if (!st) { st = document.createElement('style'); st.id = 'kt-ew-css'; st.textContent = css; document.head.appendChild(st); }
    box = document.createElement('div');
    box.id = 'kt-ew';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-labelledby', 'kt-ew-titel');
    var liste = '<label><input type="checkbox" checked disabled><span><b>' + esc(T.notwendig) + '</b>' + esc(T.notwendigText) + '</span></label>';
    WERKZEUGE.forEach(function (w) {
      var an = s ? !!s.werkzeuge[w.id] : false;
      liste += '<label><input type="checkbox" data-id="' + esc(w.id) + '"' + (an ? ' checked' : '') + '><span><b>' + esc(en && w.name_en ? w.name_en : w.name) + '</b>' + esc(en ? w.zweck.en : w.zweck.de) + '</span></label>';
    });
    box.innerHTML = '<h2 id="kt-ew-titel" tabindex="-1">' + esc(T.titel) + '</h2>' +
      '<p>' + esc(T.text) + ' <a href="' + T.datenschutzUrl + '" target="_top">' + esc(T.datenschutz) + '</a></p>' +
      '<div class="kt-ew-liste">' + liste + '</div>' +
      '<div class="kt-ew-knoepfe">' +
      '<button type="button" class="kt-ew-nein">' + esc(T.keine) + '</button>' +
      '<button type="button" class="kt-ew-ja">' + esc(T.alle) + '</button>' +
      '<button type="button" class="kt-ew-mehr">' + esc(T.einstellungen) + '</button>' +
      '</div>';
    if (offen) box.className = 'kt-ew-offen';
    // an den Anfang von body, damit Tastatur und Screenreader das Banner zuerst erreichen
    document.body.insertBefore(box, document.body.firstChild);
    document.documentElement.classList.add('kt-ew-da');
    platz();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(platz);
    try { box.querySelector('#kt-ew-titel').focus({ preventScroll: true }); } catch (e) {}

    function fertig(auswahl) {
      var neu = schreiben(auswahl); weg(box); box = null; document.documentElement.classList.remove('kt-ew-da'); anwenden(neu);
      var l = document.getElementById('kt-ew-link');
      if (l && offen) { try { l.focus({ preventScroll: true }); } catch (e) {} }
    }
    function alle(wert) { var a = {}; WERKZEUGE.forEach(function (w) { a[w.id] = wert; }); return a; }
    box.querySelector('.kt-ew-ja').onclick = function () { fertig(alle(true)); };
    box.querySelector('.kt-ew-nein').onclick = function () { fertig(alle(false)); };
    var mehr = box.querySelector('.kt-ew-mehr');
    function mehrAnpassen() {
      var o = box.classList.contains('kt-ew-offen');
      mehr.textContent = o ? T.speichern : T.einstellungen;
    }
    mehr.onclick = function () {
      if (!box.classList.contains('kt-ew-offen')) { box.classList.add('kt-ew-offen'); mehrAnpassen(); return; }
      var a = {};
      jedes(box.querySelectorAll('input[data-id]'), function (i) { a[i.getAttribute('data-id')] = i.checked; });
      fertig(a);
    };
    mehrAnpassen();
  }

  function fusszeilenLink() {
    var ziel = document.querySelector('p.cpy');
    if (!ziel) { var ds = document.querySelector('footer a[href*="datenschutz"]'); ziel = ds && ds.parentNode; }
    if (!ziel || document.getElementById('kt-ew-link')) return;
    var a = document.createElement('a');
    a.id = 'kt-ew-link'; a.href = '#'; a.textContent = T.link;
    a.onclick = function (e) { e.preventDefault(); zeigen(true); };
    ziel.appendChild(document.createTextNode(' ·  '));
    ziel.appendChild(a);
  }

  window.ktEinwilligung = { oeffnen: function () { zeigen(true); }, stand: lesen };

  function start() {
    fusszeilenLink();
    var s = lesen();
    if (s) anwenden(s); else zeigen(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
