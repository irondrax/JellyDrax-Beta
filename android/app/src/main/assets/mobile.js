/* =====================================================================
   JellyDrax Mobile – was am Smartphone anders ist als in der Windows-App.
   Läuft vor jellydrax.js auf den Seiten des eigenen Servers. jellydrax.js selbst bleibt unverändert.
   - NativeShell: Schnittstelle, über die Jellyfin Downloads und Vollbild an die App gibt
   - Navigation unten, Fenster „Medien“ und „Mehr“
   - Download-Knopf auf Film-, Serien- und Folgenseiten
   - Einstellungen ohne Wirkung am Smartphone ausblenden
   ===================================================================== */
(function () {
  'use strict';
  if (window.top !== window || window.JDXM || !window.jdxHost) return;
  var M = window.__JDXM__ || {}, HOST = window.jdxHost, root = document.documentElement;
  function post(m) { HOST.postMessage(m); }
  function api() { return window.ApiClient; }
  function uid() { try { return api() && api().getCurrentUserId(); } catch (e) { return null; } }

  root.classList.add('jdxm');
  root.style.setProperty('--jdxm-top', (M.top || 0) + 'px');
  // Schriftzug im Kopf: jellydrax.css zeigt unter 900 px nur das Symbol, weil dort die Navigation Platz braucht. Hier ist er frei.
  window.__JDX_CSS__ = (function (css) {
    var at = css.search(/width: 216px;\r?\n {2}height: 51px;/);
    if (at < 0) return css;
    var rule = css.slice(at, css.indexOf('\n}', at)).split(/\r?\n/).filter(function (l) { return /^ *(background|linear-gradient|-webkit-mask|mask)/.test(l); }).join('\n');
    var bar = ' .MuiAppBar-root .MuiToolbar-root:not(.MuiToolbar-root + .MuiToolbar-root):not(#jdx-x)::before { width: 144px; height: 34px; ';
    var dark = rule + ' background-size: contain, 55px 100% !important; }';
    return css + '\nhtml.jdxm.jdx:not(.jdx-flix):not(.transparentDocument)' + bar + dark +
      '\nhtml.jdxm.jdx.jdx-flix-dark:not(.transparentDocument)' + bar + dark +
      '\nhtml.jdxm.jdx.jdx-flix:not(.jdx-flix-dark):not(.transparentDocument)' + bar + ' background-size: contain !important; }';
  })(window.__JDX_CSS__ || '');
  root.style.setProperty('--jdxm-bottom', (M.bottom || 0) + 'px');

  // ------------------------------------------------------ Jellyfin ↔ App

  var SUPPORTS = ['filedownload', 'displaylanguage', 'displaymode', 'externallinks', 'htmlaudioautoplay', 'htmlvideoautoplay', 'targetblank',
    'physicalvolumecontrol', 'remotecontrol', 'remotevideo', 'subtitleappearancesettings', 'subtitleburnsettings', 'fileinput'];
  window.NativeShell = {
    getPlugins: function () { return []; },
    enableFullscreen: function () { post({ jdxm: 'video', on: true }); },
    disableFullscreen: function () { post({ jdxm: 'video', on: false }); },
    openUrl: function (url) { post({ jdxm: 'open', url: url }); },
    updateMediaSession: function () {}, hideMediaSession: function () {}, updateVolumeLevel: function () {},
    downloadFiles: function (items) { download(items.map(function (i) { return i.itemId || idFromUrl(i.url); }).filter(Boolean)); },
    downloadFile: function (i) { this.downloadFiles([i]); },
    openDownloadManager: function () { post({ jdxm: 'downloads' }); },
    selectServer: function () { post({ jdxm: 'changeServer' }); },
    AppHost: {
      init: function () { return { deviceId: M.deviceId, deviceName: M.deviceName, appName: 'JellyDrax Mobile', appVersion: M.version }; },
      appName: function () { return 'JellyDrax Mobile'; },
      appVersion: function () { return M.version; },
      deviceId: function () { return M.deviceId; },
      deviceName: function () { return M.deviceName; },
      exit: function () { post({ jdxm: 'exit' }); },
      getDefaultLayout: function () { return 'modern'; },
      supports: function (f) { return SUPPORTS.indexOf(String(f).toLowerCase()) >= 0; },
      getDeviceProfile: function (build) { return build({ enableMkvProgressive: false, disableHlsVideoAudioCodecs: ['ac3', 'eac3'] }); }
    }
  };
  function idFromUrl(u) { var m = /\/Items\/([0-9a-f-]{32,36})\/Download/i.exec(u || ''); return m && m[1]; }
  function download(ids) { if (ids.length) post({ jdxm: 'download', user: uid(), ids: ids }); }

  // ------------------------------------------------------ Vorgaben fürs Smartphone

  // Gilt nur für den Stand in dieser App. Glas-Blöcke um jede Rubrik, das Zusammenrücken der Startseite und die Aufteilung
  // der Filmseiten sind für breite Fenster gedacht; ohne sie gehört die ganze Breite den Bildern.
  function forPhone(s) {
    if (!s || typeof s !== 'object') return s;
    [s].concat(Object.values(s.designState || {}), Object.values(s.themeState || {})).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      if (o.home) o.home.blocks = false;
      if (o.detailLayout) o.detailLayout = 'duo';
      if (o.mediaBar && o.mediaBar.style === 'diagonal') o.mediaBar.style = 'card';
    });
    return s;
  }
  forPhone(window.__JDX_SETTINGS__);
  // Vorgaben, die ein Design beim ersten Auswählen setzt (jellydrax.js läuft direkt nach diesem Skript)
  function presets() { var t = window.JellyDrax && JellyDrax.themes; if (t) Object.keys(t).forEach(function (k) { if (t[k].home) t[k].home.blocks = false; }); }

  // ------------------------------------------------------ Leisten beim Scrollen

  // Nach unten: Kopf und Navigation fahren aus dem Bild. Nach oben, am Seitenanfang und bei jedem Seitenwechsel sind sie wieder da.
  var lastY = 0, turnY = 0;
  function bars(show) { root.classList.toggle('jdxm-away', !show); }
  window.addEventListener('scroll', function () {
    var y = Math.max(0, window.scrollY), down = y > lastY;
    if (y < 48) { bars(true); turnY = y; }
    else if (down) { if (root.classList.contains('jdxm-away')) turnY = y; else if (y - turnY > 24) { bars(false); turnY = y; } }
    else if (!root.classList.contains('jdxm-away')) turnY = y;
    else if (turnY - y > 16) { bars(true); turnY = y; }
    lastY = y;
  }, { passive: true });

  // ------------------------------------------------------ Top 10

  // jellydrax.js zeigt in Flix eine Liste und daneben das Poster des Titels unter der Maus. Hier bekommt jeder Platz sein
  // eigenes Poster und die Liste wird zur Reihe zum Wischen; Antippen öffnet die Seite des Titels.
  function topPosters() {
    document.querySelectorAll('.jdx-top-line:not([data-jdxm])').forEach(function (li) {
      li.setAttribute('data-jdxm', '');
      var id = li.getAttribute('data-id');
      if (id && api()) li.style.setProperty('--jdxm-poster', 'url("' + api().getUrl('Items/' + id + '/Images/Primary', { maxHeight: 480, quality: 90 }) + '")');
    });
  }

  // ------------------------------------------------------ Bausteine

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function icon(n) { var i = el('span', 'material-icons ' + n); i.setAttribute('aria-hidden', 'true'); return i; }
  function button(cls, ic, label, fn) {
    var b = el('button', cls); b.type = 'button';
    b.appendChild(icon(ic)); b.appendChild(el('span', 'jdxm-label', label));
    b.addEventListener('click', fn);
    return b;
  }
  var toastEl = null, toastTimer = 0;
  function toast(t) {
    if (!toastEl) { toastEl = el('div', 'jdxm-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = t; toastEl.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3500);
  }

  // ------------------------------------------------------ Navigation unten

  var NAV = [['home', 'home', 'Start'], ['media', 'video_library', 'Medien'], ['search', 'search', 'Suche'], ['downloads', 'download', 'Downloads'], ['more', 'menu', 'Mehr']];
  var nav = null, sheet = null, user = null, userFor = '';

  function buildNav() {
    nav = el('nav', 'jdxm-nav'); nav.setAttribute('aria-label', 'Navigation');
    NAV.forEach(function (n) { var b = button('jdxm-tab', n[1], n[2], function () { go(n[0]); }); b.setAttribute('data-to', n[0]); nav.appendChild(b); });
    document.body.appendChild(nav);
    document.body.appendChild(el('div', 'jdxm-clock'));
  }
  function go(to) {
    var was = sheet && sheet.getAttribute('data-kind');
    closeSheet();
    if (window.JellyDrax && document.getElementById('jdx-settings')) JellyDrax.toggleSettings();
    if (to === 'home') { if (/^#\/home/.test(location.hash)) window.scrollTo(0, 0); location.hash = '#/home'; }
    else if (to === 'search') location.hash = '#/search';
    else if (to === 'downloads') post({ jdxm: 'downloads' });
    else if (was !== to) (to === 'media' ? openMedia : openMore)();
  }
  function openSheet(kind, title) {
    closeSheet();
    bars(true);
    sheet = el('div', 'jdxm-sheet'); sheet.setAttribute('data-kind', kind); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', title);
    var box = el('div', 'jdxm-sheet-box');
    box.appendChild(el('h2', '', title));
    sheet.appendChild(box);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    document.body.appendChild(sheet);
    mark();
    return box;
  }
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; mark(); } }
  function entry(box, ic, label, fn) { box.appendChild(button('jdxm-row', ic, label, function () { closeSheet(); fn(); })); }

  var TYPES = { movies: 'movie', tvshows: 'tv', music: 'library_music', books: 'book', homevideos: 'photo_library', musicvideos: 'music_video', boxsets: 'collections', playlists: 'queue_music', livetv: 'live_tv' };
  function openMedia() {
    var box = openSheet('media', 'Medien'), mine = sheet;
    entry(box, 'favorite', 'Favoriten', function () { location.hash = '#/home?tab=1'; });
    api().getUserViews({}, uid()).then(function (r) {
      if (sheet !== mine) return;
      r.Items.forEach(function (v) { entry(box, TYPES[v.CollectionType] || 'folder', v.Name, function () { location.hash = viewUrl(v); }); });
    }, function () { box.appendChild(el('p', '', 'Die Bibliotheken konnten nicht geladen werden.')); });
  }
  function viewUrl(v) {
    var q = '?topParentId=' + v.Id + '&collectionType=' + (v.CollectionType || '');
    return { movies: '#/movies' + q, tvshows: '#/tv' + q, music: '#/music' + q, livetv: '#/livetv' + q, homevideos: '#/homevideos' + q }[v.CollectionType] ||
      '#/list?parentId=' + v.Id + '&serverId=' + v.ServerId;
  }
  function openMore() {
    var box = openSheet('more', user ? user.Name : 'Mehr');
    entry(box, 'palette', 'Design und Startseite', function () { window.JellyDrax && JellyDrax.openSettings('design'); });
    // Profil, Einstellungen, Übersicht und Abmelden stehen im Menü hinter dem Profilbild
    entry(box, 'dns', 'Anderen Server wählen', function () { post({ jdxm: 'changeServer' }); });
  }
  function mark() {
    if (!nav) return;
    var h = location.hash, at = sheet ? sheet.getAttribute('data-kind') : /^#\/search/.test(h) ? 'search' : /^#\/(home(\.html)?)?(\?(?!.*tab=1).*)?$/.test(h) || !h ? 'home' :
      /^#\/(movies|tv|music|livetv|list|homevideos|home)/.test(h) ? 'media' : '';
    nav.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-to') === at; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }

  // ------------------------------------------------------ Download-Knopf

  var have = {}, lastId = '', lastType = '', busy = '';
  var CAN = { Movie: 'Film herunterladen', Episode: 'Folge herunterladen', Season: 'Staffel herunterladen', Series: 'Ganze Serie herunterladen', Video: 'Video herunterladen', MusicVideo: 'Video herunterladen', BoxSet: 'Sammlung herunterladen' };
  function mayDownload() { return !!(user && user.Policy && user.Policy.EnableContentDownloading); }
  function detailButton() {
    var page = document.querySelector('.itemDetailPage:not(.hide)');
    var m = /^#\/details\?(?:.*&)?id=([0-9a-f-]+)/i.exec(location.hash);
    var old = page && page.querySelector('.jdxm-dl');
    if (!page || !m || !mayDownload()) { if (old) old.remove(); return; }
    var id = m[1], bar = page.querySelector('.mainDetailButtons');
    if (!bar) return;
    if (lastId !== id) {
      if (busy === id) return;
      busy = id;
      api().getItem(uid(), id).then(function (i) { busy = ''; lastId = id; lastType = i.Type; detailButton(); }, function () { busy = ''; });
      return;
    }
    if (!CAN[lastType]) { if (old) old.remove(); return; }
    if (!old) {
      old = button('jdxm-dl button-flat detailButton emby-button', 'download', 'Laden', function () {
        if (have[lastId]) post({ jdxm: 'downloads' });
        else if (lastType !== 'Series' && lastType !== 'BoxSet') download([lastId]);
        else ask();
      });
      var play = bar.querySelector('.btnPlay:not(.hide), .btnReplay:not(.hide)');
      bar.insertBefore(old, play ? play.nextSibling : bar.firstChild);
    }
    var done = !!have[lastId], label = done ? 'Schon geladen, Downloads öffnen' : CAN[lastType];
    if (old.title !== label) { old.title = label; old.setAttribute('aria-label', label); old.firstChild.className = 'material-icons ' + (done ? 'download_done' : 'download'); }
  }
  // Serien und Sammlungen können sehr groß sein: vorher fragen
  function ask() {
    var id = lastId, series = lastType === 'Series', box = openSheet('ask', series ? 'Serie herunterladen' : 'Sammlung herunterladen'), mine = sheet;
    if (series) api().getSeasons(id, { userId: uid() }).then(function (r) {
      if (sheet !== mine) return;
      r.Items.filter(function (s) { return s.LocationType !== 'Virtual'; }).forEach(function (s) { entry(box, 'download', s.Name, function () { download([s.Id]); }); });
      entry(box, 'library_add', 'Alle Staffeln', function () { download([id]); });
    });
    else entry(box, 'download', 'Alle Titel herunterladen', function () { download([id]); });
  }

  // ------------------------------------------------------ Einstellungsfenster

  // Zeilen, die es nur mit Maus oder Fenster gibt
  var GONE = ['Leiste links ausgeklappt', 'Poster klappt auf', 'Beim Überfahren mit der Maus anhalten', 'Vorschau',
    'Rubriken als Glas-Blöcke', 'Kompakt-Modus', 'Scrollleiste ausblenden', 'Rubriken-Reihe zentrieren', 'Größe der Tipp-Karte'];
  // Überschriften, deren Auswahl darunter am Smartphone nichts ändert
  var GONE_TILES = ['Film- und Serienseiten', 'Art der Tipp-Karte'];
  // Beschreibungen, die den Aufbau am PC nennen: [bisher beginnt mit, hier]
  var WORDS = [
    ['Glasfläche über weichen Farbflächen', 'Dunkles Glas über weichen Farbflächen, runde Karten, schwebende Leiste unten'],
    ['Flache Farbkacheln ohne Rundung', 'Flache Farbkacheln ohne Rundung, Bibliotheken als bunte Felder unter der Media Bar'],
    ['Bilder laufen weich', 'Bilder laufen weich in den dunklen Hintergrund aus, der die Farben des Titels annimmt'],
    ['Links eine feste Empfehlung', 'Oben die Media Bar, darunter eine feste Empfehlung'],
    ['Empfehlung links', 'Empfehlung'],
    ['Posterreihen: je eine Reihe', 'Posterreihen: je eine Reihe mit Postern und Rangzahl. Farbige Rangliste: Zeilen in den Farben des Designs'],
    ['Abgerundete Karte, Text unten links', 'Abgerundete Karte, Text unten links'],
    ['Links die Media Bar als große Kachel', 'Oben die Media Bar als große Kachel, darunter deine Bibliotheken als farbige Felder'],
    ['Ein Glasblock: links das Bild', 'Oben das Bild, darunter Titel, Infos und Knöpfe'],
    ['Ein fester Titel neben der Media Bar', 'Ein fester Titel unter der Media Bar, der nicht wechselt']
  ];
  // Nur schreiben, was sich ändert: der Beobachter unten meldet jede Änderung, auch die eigenen. Neuere WebViews ersetzen
  // den Text einer option auch dann, wenn er gleich bleibt; das lief endlos und die App fror ein.
  function setText(n, t) { if (n.textContent !== t) n.textContent = t; }
  function trimSettings() {
    var s = document.getElementById('jdx-settings');
    if (!s) return;
    s.querySelectorAll('.jdx-row').forEach(function (r) {
      var l = r.querySelector('label'), t = l && l.firstChild ? (l.firstChild.textContent || '').trim() : '';
      if (GONE.indexOf(t) >= 0) r.classList.add('jdxm-gone');
    });
    s.querySelectorAll('.jdx-content h3').forEach(function (h) {
      if (GONE_TILES.indexOf(h.textContent.trim()) >= 0 && h.nextElementSibling) [].forEach.call(h.nextElementSibling.children, function (n) { if (!n.classList.contains('jdx-row')) n.classList.add('jdxm-gone'); });
      if (/^Hover/.test(h.textContent)) { h.classList.add('jdxm-gone'); var n = h.nextElementSibling; if (n && !n.classList.contains('jdx-row')) n.classList.add('jdxm-gone'); }
    });
    // der schräge Schnitt läuft im Hochformat mitten durch den Text
    s.querySelectorAll('.jdx-content button').forEach(function (b) { if (/^Diagonal/.test(b.textContent) && !b.closest('.jdx-row')) b.classList.add('jdxm-gone'); });
    // Gruppen, in denen nichts übrig ist, samt Überschrift
    s.querySelectorAll('.jdx-group-body').forEach(function (g) {
      if (g.children.length && [].every.call(g.children, function (n) { return n.classList.contains('jdxm-gone'); })) g.parentElement.classList.add('jdxm-gone');
    });
    s.querySelectorAll('.jdx-content small, .jdx-content span, .jdx-content p, .jdx-content label').forEach(function (n) {
      [].forEach.call(n.childNodes, function (c) {
        if (c.nodeType !== 3) return;
        var w = WORDS.filter(function (x) { return c.data.indexOf(x[0]) === 0 && c.data !== x[1]; })[0];
        if (w) setText(c, w[1]);
      });
    });
    s.querySelectorAll('option').forEach(function (o) {
      if (o.value === 'segoe') setText(o, 'Standard (Roboto)');
      else if (o.value === 'bahnschrift' || o.value === 'condensed') { if (!o.selected) o.remove(); }
    });
    var b = s.querySelector('.jdx-brand div'); if (b && b.firstChild.nodeType === 3) setText(b.firstChild, 'JellyDrax Mobile BETA');
  }

  // ------------------------------------------------------ Wischen und Suche

  // Reihen bleiben stehen, wo der Finger sie loslässt. jellydrax.js schiebt sie sonst nach jedem Wischen von selbst zur
  // nächsten Karte und zieht damit gegen den nächsten Wisch.
  window.addEventListener('scrollend', function (e) {
    if (e.target && e.target.matches && e.target.matches('.emby-scroller')) e.stopImmediatePropagation();
  }, true);

  // Jellyfin lädt die Suchseite erst beim Öffnen nach; hinter den Bildern der Startseite dauert das Sekunden. Also vorab holen.
  var searchReady = false;
  function preloadSearch() {
    if (searchReady || !window.webpackChunk) return;
    searchReady = true;
    try {
      window.webpackChunk.push([['jdxm-search'], {}, function (req) {
        var id = /(\d+):"search"/.exec(req.u.toString());
        if (id) req.e(id[1]).catch(function () { searchReady = false; });
      }]);
    } catch (e) { /* andere Jellyfin-Version: die Suche lädt dann wie bisher beim Öffnen */ }
  }

  // ------------------------------------------------------ Takt
  function trimHeader() {
    var bar = document.querySelector('.MuiAppBar-root'), h = bar && bar.offsetHeight;
    if (h > 40 && h !== barH) { barH = h; root.style.setProperty('--jdxm-bar', h + 'px'); }
    var admin = document.body.classList.contains('dashboardDocument');
    document.querySelectorAll('.MuiAppBar-root .MuiToolbar-root > .MuiIconButton-root, .MuiAppBar-root .MuiToolbar-root > .MuiBox-root > .MuiIconButton-root').forEach(function (b) {
      var dup = !b.querySelector('.MuiAvatar-root') && ((/#\/search/.test(b.getAttribute('href') || '')) || (b.querySelector('[data-testid="MenuIcon"]') && !admin) || /jdx-/.test(b.className) || (b.querySelector('svg:not([data-testid])') && !b.querySelector('.material-icons')));
      b.classList.toggle('jdxm-dup', !!dup);
    });
  }

  var lastLook = '', lastAuth = '', lastVideo = false;
  var barH = 0;
  function look() {
    var c = getComputedStyle(root), g = function (n) { return c.getPropertyValue(n).trim(); };
    if (!g('--jdx-bg')) return;
    var l = { theme: root.getAttribute('data-jdx-theme'), design: root.classList.contains('jdx-fade') ? 'fade' : root.classList.contains('jdx-kachel') ? 'kachel' : 'flix',
      bg: g('--jdx-bg'), surface: g('--jdx-surface'), surface2: g('--jdx-surface2'), text: g('--jdx-text'), muted: g('--jdx-muted'), accent: g('--jdx-accent'), onAccent: g('--jdx-on-accent'),
      radius: parseInt(g('--jdx-radius'), 10) || 0, image: g('--jdx-bg-image') }, k = JSON.stringify(l);
    if (k !== lastLook) { lastLook = k; post({ jdxm: 'look', look: l }); }
  }
  function tick() {
    if (!document.body) return;
    var on = /^#\/video/.test(location.hash);
    if (on !== lastVideo) { lastVideo = on; post({ jdxm: 'video', on: on }); }
    root.classList.toggle('jdxm-video', on);
    if (document.hidden) return;
    if (root.getAttribute('data-jdx-hover') && root.getAttribute('data-jdx-hover') !== 'none') root.setAttribute('data-jdx-hover', 'none');   // kein Überfahren am Touchscreen
    var id = uid(), token = id && api().accessToken && api().accessToken();
    root.classList.toggle('jdxm-user', !!token);
    if (token) {
      if (lastAuth !== id + token) { lastAuth = id + token; post({ jdxm: 'auth', user: id, token: token }); post({ jdxm: 'badge' }); }
      if (userFor !== id) { userFor = id; api().getCurrentUser().then(function (u) { user = u; detailButton(); }, function () { userFor = ''; }); }
      if (!nav) buildNav();
      preloadSearch();
      topPosters();
      detailButton();
    } else { user = null; userFor = ''; closeSheet(); }
    mark();
    look();
    trimHeader();
  }
  HOST.addEventListener('message', function (ev) {
    var m = ev.data || {};
    if (m.jdxm === 'toast') toast(m.text);
    else if (m.jdxm === 'nav') go(m.to);
    else if (m.jdxm === 'badge') {
      have = {}; m.ids.forEach(function (i) { have[i] = 1; });
      var b = nav && nav.querySelector('[data-to="downloads"]');
      if (b) { if (m.open) b.setAttribute('data-count', m.open); else b.removeAttribute('data-count'); }
      detailButton();
    }
  });
  document.addEventListener('DOMContentLoaded', function () {
    presets();
    tick();
    // höchstens einmal je Bild, und die eigenen Änderungen zählen nicht
    var queued = false, mo = new MutationObserver(function () {
      if (queued || !document.getElementById('jdx-settings')) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; trimSettings(); mo.takeRecords(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  });
  window.addEventListener('hashchange', function () { closeSheet(); bars(true); lastY = turnY = 0; setTimeout(tick, 30); });
  document.addEventListener('viewshow', function () { setTimeout(tick, 60); }, true);
  setInterval(tick, 700);

  window.JDXM = {
    // Zurück-Geste: erst offene Fenster schließen. true = erledigt
    back: function () {
      if (sheet) { closeSheet(); return true; }
      if (document.getElementById('jdx-settings')) { JellyDrax.toggleSettings(); return true; }
      var menu = [].filter.call(document.querySelectorAll('.MuiPopover-root .MuiBackdrop-root, .MuiDrawer-modal .MuiBackdrop-root'), function (m) {
        // Jellyfin hält manche Menüs unsichtbar bereit, die zählen nicht
        return m.getClientRects().length && getComputedStyle(m).visibility !== "hidden" && !m.closest("[aria-hidden=\"true\"].MuiModal-hidden");
      })[0];
      if (menu) { menu.click(); return true; }
      var at = location.hash;
      if (/^#\/home(\?tab=0)?$/.test(at)) return 'home';
      if (!/^#\//.test(at) || !root.classList.contains('jdxm-user')) return false;
      history.back();
      // kein Eintrag davor (etwa nach einem Neustart auf einer Unterseite): zur Startseite
      setTimeout(function () { if (location.hash === at) location.hash = '#/home'; }, 400);
      return true;
    }
  };
})();
