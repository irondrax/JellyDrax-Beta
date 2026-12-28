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
    // Beim Video richtet sich die App nach der Adresse (tick), hier geht es nur um die Leser für Bücher, Comics und PDF
    enableFullscreen: function () { if (document.querySelector(READER)) reading(true); },
    disableFullscreen: function () { reading(false); },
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
  var READER = '#bookPlayer, #comicsPlayer, #pdfPlayer', isReading = false;
  function reading(on) { if (on !== isReading) { isReading = on; post({ jdxm: 'full', on: on }); } }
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
  function track(y) {
    var down = y > lastY;
    if (y < 48) { bars(true); turnY = y; }
    else if (down) { if (root.classList.contains('jdxm-away')) turnY = y; else if (y - turnY > 24) { bars(false); turnY = y; } }
    else if (!root.classList.contains('jdxm-away')) turnY = y;
    else if (turnY - y > 16) { bars(true); turnY = y; }
    lastY = y;
  }
  window.addEventListener('scroll', function () { if (!page) track(Math.max(0, window.scrollY)); }, { passive: true });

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
    closeSheet(); closePage();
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

  var TYPES = { movies: 'movie', tvshows: 'tv', music: 'library_music', books: 'book', homevideos: 'photo_library', musicvideos: 'music_video', boxsets: 'video_library', playlists: 'queue_music', livetv: 'live_tv', trailers: 'local_movies' };
  // Eigenes Symbol wie in der Windows-App; für Jellyfin ist so eine Bibliothek nur eine weitere Serien-Bibliothek
  function viewIcon(v) { return /anime|cartoon|zeichentrick/i.test(v.Name) ? 'jdx-anime' : TYPES[v.CollectionType] || 'folder'; }
  function openMedia() {
    var box = openSheet('media', 'Medien'), mine = sheet;
    entry(box, 'favorite', 'Favoriten', function () { location.hash = '#/home?tab=1'; });
    api().getUserViews({}, uid()).then(function (r) {
      if (sheet !== mine) return;
      r.Items.forEach(function (v) { entry(box, viewIcon(v), v.Name, function () { location.hash = viewUrl(v); }); });
    }, function () { box.appendChild(el('p', '', 'Die Bibliotheken konnten nicht geladen werden.')); });
  }
  function viewUrl(v) {
    var q = '?topParentId=' + v.Id + '&collectionType=' + (v.CollectionType || '');
    return { movies: '#/movies' + q, tvshows: '#/tv' + q, music: '#/music' + q, livetv: '#/livetv' + q, homevideos: '#/homevideos' + q }[v.CollectionType] ||
      '#/list?parentId=' + v.Id + '&serverId=' + v.ServerId;
  }
  function openMore() {
    var box = openSheet('more', user ? user.Name : 'Mehr');
    entry(box, 'bar_chart', 'Statistik', openStats);
    entry(box, 'palette', 'Design und Startseite', function () { window.JellyDrax && JellyDrax.openSettings('design'); });
    if (M.canPip) {
      var pip = button('jdxm-row', 'picture_in_picture_alt', 'Minifenster', function () {
        M.pip = !M.pip; pip.setAttribute('aria-checked', String(M.pip)); post({ jdxm: 'pip', on: M.pip });
      });
      pip.setAttribute('role', 'switch'); pip.setAttribute('aria-checked', String(!!M.pip));
      pip.lastChild.appendChild(el('small', '', 'Video läuft weiter, wenn du die App verlässt'));
      pip.appendChild(el('i', 'jdxm-sw')); box.appendChild(pip);
    }
    // Profil, Einstellungen, Übersicht und Abmelden stehen im Menü hinter dem Profilbild
    entry(box, 'dns', 'Anderen Server wählen', function () { post({ jdxm: 'changeServer' }); });
  }
  function mark() {
    if (!nav) return;
    var h = location.hash, at = sheet ? sheet.getAttribute('data-kind') : page ? 'more' : /^#\/search/.test(h) ? 'search' : /^#\/(home(\.html)?)?(\?(?!.*tab=1).*)?$/.test(h) || !h ? 'home' :
      /^#\/(movies|tv|music|livetv|list|homevideos|home)/.test(h) ? 'media' : '';
    nav.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-to') === at; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }

  // ------------------------------------------------------ Gesten im Video

  // Links hoch und runter: Helligkeit, rechts: Lautstärke (beides stellt die App ein, PlayerGestures.kt). Antippen hält an und
  // spielt weiter. Knöpfe, Zeitleiste und offene Menüs behalten ihre eigenen Berührungen.
  var drag = null, dragEnd = 0;
  function onPicture(t) {
    return root.classList.contains('jdxm-video') && t && t.closest && t.closest('#videoOsdPage, .videoPlayerContainer') &&
      !t.closest('.videoOsdBottom:not(.videoOsdBottom-hidden), .upNextContainer, button, a, input, .dialogContainer, .MuiPopover-root, .MuiAppBar-root, .skinHeader') &&
      !document.querySelector('.dialogContainer .opened, .MuiPopover-root:not(.MuiModal-hidden)');
  }
  function dragDone() { if (drag && drag.on) { post({ jdxm: 'gesture', at: 'end' }); dragEnd = Date.now(); } drag = null; }
  document.addEventListener('touchstart', function (e) {
    var p = e.touches[0];
    dragDone();
    if (e.touches.length === 1 && onPicture(e.target) && p.clientY > 24 && p.clientY < innerHeight - 24) drag = { x: p.clientX, y: p.clientY, on: false };
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!drag) return;
    var p = e.touches[0], dx = p.clientX - drag.x, dy = p.clientY - drag.y;
    if (!drag.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      if (Math.abs(dy) <= Math.abs(dx)) { drag = null; return; }
      drag.on = true;
      post({ jdxm: 'gesture', at: 'start', side: drag.x < innerWidth / 2 ? 'left' : 'right' });
      drag.y = p.clientY;
    }
    if (e.cancelable) e.preventDefault();
    post({ jdxm: 'gesture', at: 'move', by: (drag.y - p.clientY) / (innerHeight * 0.8) });
  }, { capture: true, passive: false });
  ['touchend', 'touchcancel'].forEach(function (n) { document.addEventListener(n, dragDone, { capture: true, passive: true }); });
  // Jellyfin blendet beim Antippen nur die Bedienung ein und aus
  window.addEventListener('click', function (e) {
    if (!e.isTrusted || !onPicture(e.target)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var b = document.querySelector('#videoOsdPage:not(.hide) .btnPause');
    if (b && Date.now() - dragEnd > 400) b.click();
  }, true);

  // ------------------------------------------------------ Minifenster und „Nur hören“

  // Die App (Mini.kt) braucht Titel, Stand und Bildgröße für das Minifenster und die Medienanzeige von Android
  var lastPlay = '';
  function film() { return document.querySelector('.videoPlayerContainer video') || document.querySelector('video'); }
  function tellPlay() {
    // erst nachdem tick() der App das Video gemeldet hat, vorher verwirft sie den Stand
    if (!lastVideo || !/^#\/video/.test(location.hash)) { lastPlay = ''; return; }
    var v = film(); if (!v) return;
    var t = document.querySelector('#videoOsdPage .osdTitle, .MuiAppBar-root h1, .skinHeader .pageTitle');
    var m = { jdxm: 'play', on: !v.paused && !v.ended, title: (t && t.textContent.trim()) || '', w: v.videoWidth, h: v.videoHeight,
      pos: Math.round(v.currentTime * 1000), dur: isFinite(v.duration) ? Math.round(v.duration * 1000) : 0 };
    var k = [m.on, m.title, m.w, m.h, m.dur, Math.round((Date.now() - m.pos) / 3000) * (m.on ? 1 : 0)].join('|');
    if (k !== lastPlay) { lastPlay = k; post(m); }
  }
  ['play', 'playing', 'pause', 'ended', 'seeked', 'loadedmetadata', 'resize'].forEach(function (n) {
    document.addEventListener(n, function (e) { if (e.target && e.target.tagName === 'VIDEO') tellPlay(); }, true);
  });

  // ------------------------------------------------------ Seite „Statistik“

  // Die Statistik der Startseite steht hier auf einer eigenen Seite, in jedem Design mit eigenem Aussehen (mobile.css). jellydrax.js rechnet und legt das Ergebnis
  // unter „jellydrax-stats“ ab; hier wird es nur gezeigt und erneuert, sobald sich dort etwas ändert.
  var page = null, pageSig = '', pageAt = 0;
  var DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  function statsData() {
    var n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() - (n.getDay() + 6) % 7);
    var key = m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2) + '-' + ('0' + m.getDate()).slice(-2);
    try { var c = JSON.parse(localStorage.getItem('jellydrax-stats')); return c && c.uid === uid() && c.week === key ? c.r : null; } catch (e) { return null; }
  }
  function span(sec) {
    if (sec < 3570) return [String(Math.round(sec / 60)), 'Min.'];
    var h = sec / 3600;
    return [h < 9.95 ? h.toFixed(1).replace(/\.0$/, '').replace('.', ',') : String(Math.round(h)), 'Std.'];
  }
  function openStats() {
    closeSheet(); closePage(); bars(true);
    page = el('div', 'jdxm-page'); page.setAttribute('role', 'dialog'); page.setAttribute('aria-label', 'Statistik');
    page.addEventListener('scroll', function () { track(page.scrollTop); }, { passive: true });
    document.body.appendChild(page); root.classList.add('jdxm-paged');
    pageSig = ''; pageAt = Date.now(); lastY = turnY = 0;
    // gerechnet wird nur, solange die Startseite offen ist
    if (!statsData() && !/^#\/home/.test(location.hash)) { keepPage = true; location.hash = '#/home'; }
    drawStats(); mark();
  }
  var keepPage = false;
  function closePage() { if (page) { page.remove(); page = null; root.classList.remove('jdxm-paged'); bars(true); lastY = turnY = Math.max(0, window.scrollY); mark(); } }
  function drawStats() {
    if (!page) return;
    var off = window.JellyDrax && JellyDrax.settings.stats && !JellyDrax.settings.stats.enabled, d = off ? null : statsData();
    var late = !d && Date.now() - pageAt > 15000, sig = JSON.stringify([off, d, late, new Date().getDay()]);
    if (sig === pageSig) return;
    pageSig = sig; page.textContent = '';
    var head = el('header'), back = button('jdxm-page-back', 'arrow_back', 'Zurück', closePage);
    back.setAttribute('aria-label', 'Zurück'); back.lastChild.remove();
    head.appendChild(back); head.appendChild(el('h1', '', 'Statistik')); page.appendChild(head);
    if (!d) {
      page.appendChild(el('p', 'jdxm-st-note', off ? 'Die Statistik ist ausgeschaltet. Du kannst sie unter „Design und Startseite“ im Bereich „Startseite“ einschalten.' : late ? 'Die Statistik konnte nicht geladen werden.' : 'Wird geladen …'));
      return;
    }
    var t = span(d.sec), top = el('div', 'jdxm-st-top'), time = el('div', 'jdxm-st-time'), num = el('b', '', t[0]);
    num.appendChild(el('i', '', t[1])); time.appendChild(num); time.appendChild(el('span', '', 'diese Woche')); top.appendChild(time);
    var streak = el('div', 'jdxm-st-streak'), n = el('b', '', String(d.streak)); n.insertBefore(icon('local_fire_department'), n.firstChild);
    streak.appendChild(n); streak.appendChild(el('span', '', d.streak === 1 ? 'Tag in Folge' : 'Tage in Folge')); top.appendChild(streak);
    page.appendChild(top);

    var today = (new Date().getDay() + 6) % 7, week = d.week || [], max = Math.max.apply(null, week.concat([1])), ul = el('ul', 'jdxm-st-week');
    var days = el('section'); days.appendChild(el('h2', '', 'Woche'));
    week.forEach(function (s, i) {
      var seen = s >= 30, v = span(s), li = el('li', i === today ? 'is-today' : i > today ? 'is-next' : ''), col = el('span', 'jdxm-st-col'), fill = el('i');
      li.setAttribute('aria-label', DAYS[i] + ': ' + (seen ? v.join(' ') : i > today ? 'noch nicht' : 'nichts geschaut'));
      li.appendChild(el('em', '', seen ? v.join(' ') : ''));
      fill.style.height = seen ? Math.max(4, s / max * 100).toFixed(1) + '%' : '0'; col.appendChild(fill); li.appendChild(col);
      li.appendChild(el('small', '', DAYS[i].slice(0, 2))); ul.appendChild(li);
    });
    days.appendChild(ul); page.appendChild(days);

    var kinds = el('section'); kinds.appendChild(el('h2', '', 'Genres')); page.appendChild(kinds);
    if (d.genres.length) {
      var box = el('div', 'jdxm-st-genres'), ring = el('div', 'jdxm-st-ring'), at = 0, gap = d.genres.length > 1 ? 1.4 : 0, list = el('ul');
      ring.setAttribute('aria-hidden', 'true');
      ring.innerHTML = '<svg viewBox="0 0 42 42"><circle class="is-track" cx="21" cy="21" r="16.5"/><g transform="rotate(-90 21 21)">' + d.genres.map(function (g, i) {
        var len = Math.max(0.4, +g.pct - gap), s = '<circle class="c' + (g.other ? 'x' : i) + '" cx="21" cy="21" r="16.5" pathLength="100" stroke-dasharray="' + len + ' ' + (100 - len) + '" stroke-dashoffset="' + (-at) + '"/>';
        at += +g.pct; return s;
      }).join('') + '</g></svg>';
      d.genres.forEach(function (g, i) {
        var li = el('li', 'c' + (g.other ? 'x' : i)); li.style.setProperty('--p', Math.max(1, +g.pct)); li.appendChild(el('span', 'jdxm-st-dot')); li.appendChild(el('span', '', g.label)); li.appendChild(el('b', '', g.pct + ' %')); list.appendChild(li);
      });
      box.appendChild(ring); box.appendChild(list); kinds.appendChild(box);
    } else kinds.appendChild(el('p', 'jdxm-st-note', d.sec ? 'Ohne Genre-Angaben' : 'Diese Woche noch nichts geschaut'));
    page.appendChild(el('p', 'jdxm-st-note', 'Seit Montag, alle Geräte deines Kontos zusammen.'));
  }

  // ------------------------------------------------------ Download-Knopf

  var have = {}, lastId = '', lastType = '', busy = '';
  var CAN = { Movie: 'Film herunterladen', Episode: 'Folge herunterladen', Season: 'Staffel herunterladen', Series: 'Ganze Serie herunterladen', Video: 'Video herunterladen', MusicVideo: 'Video herunterladen', BoxSet: 'Sammlung herunterladen' };
  function mayDownload() { return !!(user && user.Policy && user.Policy.EnableContentDownloading); }
  function shownId() { var m = /^#\/details\?(?:.*&)?id=([0-9a-f-]+)/i.exec(location.hash); return m && m[1]; }
  function detailButton() {
    var page = document.querySelector('.itemDetailPage:not(.hide)'), id = shownId();
    var old = page && page.querySelector('.jdxm-dl');
    if (!page || !id || !mayDownload()) { if (old) old.remove(); return; }
    var bar = page.querySelector('.mainDetailButtons');
    if (!bar) return;
    if (lastId !== id) {
      if (old) old.remove();   // gehört noch zum vorigen Titel
      if (busy === id) return;
      busy = id;
      api().getItem(uid(), id).then(function (i) { busy = ''; lastId = id; lastType = i.Type; detailButton(); }, function () { busy = ''; });
      return;
    }
    if (!CAN[lastType]) { if (old) old.remove(); return; }
    if (!old) {
      old = button('jdxm-dl button-flat detailButton emby-button', 'download', 'Laden', function () {
        if (shownId() !== lastId) return;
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
    'Rubriken als Glas-Blöcke', 'Kompakt-Modus', 'Scrollleiste ausblenden', 'Rubriken-Reihe zentrieren', 'Größe der Tipp-Karte',
    'Höhe'];   // Höhe der Media Bar: das Bild ist hier immer 16:9
  // Überschriften, deren Auswahl darunter am Smartphone nichts ändert
  var GONE_TILES = ['Film- und Serienseiten', 'Art der Tipp-Karte'];
  // Beschreibungen, die den Aufbau am PC nennen: [bisher beginnt mit, hier]
  var WORDS = [
    ['Glasfläche über weichen Farbflächen', 'Dunkles Glas über weichen Farbflächen, runde Karten, schwebende Leiste unten'],
    ['Flache Farbkacheln ohne Rundung', 'Flache Farbkacheln ohne Rundung'],
    ['Bilder laufen weich', 'Bilder laufen weich in den dunklen Hintergrund aus, der die Farben des Titels annimmt'],
    ['Links eine feste Empfehlung', 'Oben die Media Bar, darunter eine feste Empfehlung'],
    ['Empfehlung links', 'Empfehlung'],
    ['Posterreihen: je eine Reihe', 'Posterreihen: je eine Reihe mit Postern und Rangzahl. Farbige Rangliste: Zeilen in den Farben des Designs'],
    ['Statistik der Woche anzeigen', 'Statistik der Woche'],
    ['Geschaute Stunden seit Montag', 'Geschaute Stunden seit Montag, Genres und Tage in Folge, zusammen für alle Geräte deines Kontos. Zu finden unter „Mehr“'],
    ['Volle Breite, Text links', 'Bild über die ganze Breite, darunter Titel, Infos und Beschreibung'],
    ['Abgerundete Karte, Text unten links', 'Abgerundete Karte: oben das Bild, darunter Titel und Knöpfe'],
    ['Deckend, nur Bild', 'Bild über die ganze Breite, Titel und Knöpfe mittig darunter'],
    ['Links die Media Bar als große Kachel', 'Das Bild als große Kachel, darunter Titel und Knöpfe'],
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
      // die Beschreibung zeigt nur der Stil Kino
      if (t === 'Beschreibung') r.classList.toggle('jdxm-gone', !document.querySelector('.jdx-mb[data-style="cinema"]'));
    });
    s.querySelectorAll('.jdx-content h3').forEach(function (h) {
      if (h.textContent.trim() === 'Meine Medien') (h.closest('.jdx-group') || h).classList.add('jdxm-gone');   // stehen unter „Medien“ in der Leiste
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
      radius: parseInt(g('--jdx-radius'), 10) || 0, image: g('--jdx-bg-image'),
      classes: ['jdx-fade', 'jdx-flix', 'jdx-flix-dark', 'jdx-kachel'].filter(function (n) { return root.classList.contains(n); }) }, k = JSON.stringify(l);
    if (k !== lastLook) { lastLook = k; post({ jdxm: 'look', look: l }); }
  }
  function tick() {
    if (!document.body) return;
    var on = /^#\/video/.test(location.hash);
    if (on !== lastVideo) { lastVideo = on; post({ jdxm: 'video', on: on }); }
    if (isReading && !document.querySelector(READER)) reading(false);
    root.classList.toggle('jdxm-video', on);
    root.classList.toggle('jdxm-title', /^#\/details/.test(location.hash));
    if (on) tellPlay();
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
    } else { user = null; userFor = ''; closeSheet(); closePage(); }
    drawStats();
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
  window.addEventListener('hashchange', function () { closeSheet(); if (!keepPage) closePage(); keepPage = false; bars(true); lastY = turnY = 0; setTimeout(tick, 30); });
  document.addEventListener('viewshow', function () { setTimeout(tick, 60); }, true);
  setInterval(tick, 700);

  window.JDXM = {
    pip: function (on) { root.classList.toggle('jdxm-pip', on); },
    media: function (what, ms) {
      var v = film(); if (!v) return;
      if (what === 'toggle') { if (v.paused) v.play(); else v.pause(); }
      else if (what === 'pause') v.pause();
      else if (what === 'seek') v.currentTime = ms / 1000;
    },
    // Zurück-Geste: erst offene Fenster schließen. true = erledigt
    back: function () {
      if (sheet) { closeSheet(); return true; }
      if (page) { closePage(); return true; }
      if (document.getElementById('jdx-settings')) { JellyDrax.toggleSettings(); return true; }
      var menu = [].filter.call(document.querySelectorAll('.MuiPopover-root .MuiBackdrop-root, .MuiDrawer-modal .MuiBackdrop-root'), function (m) {
        // Jellyfin hält manche Menüs unsichtbar bereit, die zählen nicht
        return m.getClientRects().length && getComputedStyle(m).visibility !== "hidden" && !m.closest("[aria-hidden=\"true\"].MuiModal-hidden");
      })[0];
      if (menu) { menu.click(); return true; }
      // Jellyfins Fenster (Untertitel, Tonspur, Drei-Punkte-Menü): ein Schritt zurück schließt nur sie, die Adresse bleibt gleich
      var dlg = document.querySelector('.dialogContainer .dialog.opened');
      if (dlg) { if (dlg.getAttribute('data-history') === 'true') history.back(); else dlg.closest('.dialogContainer').click(); return true; }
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
