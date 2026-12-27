/* =====================================================================
   JellyDrax – Client-Erweiterung für das Jellyfin-Web-Interface
   Wird von der Desktop-App beim Laden jeder Seite eingefügt.
   - eigenes Farbschema (Themes + eigene Farben)
   - eigene Media Bar auf der Startseite
   - Hover-/Seiten-Animationen
   - Einstellungsfenster (Zahnrad/Palette in der Kopfleiste, Strg+,)
   Der Video-Player wird nicht verändert; abgespielt wird immer über den
   normalen Jellyfin-Player, damit Server-Plugins greifen.
   ===================================================================== */
(function () {
  'use strict';
  if (window.top !== window || window.JellyDrax) return;
  if (!/^https?:$/.test(location.protocol)) return;

  var VERSION = window.__JDX_VERSION__ || 'dev';
  // Verbindung zur Desktop-App: WebView2 unter Windows, Electron-Preload (window.jdxHost) unter Linux
  var HOST = (window.chrome && window.chrome.webview) || window.jdxHost || null;
  // Fähigkeiten der Desktop-App (z. B. Updates nur unter Windows)
  var FEATURES = window.__JDX_FEATURES__ || {};
  var CSS = window.__JDX_CSS__ || '';
  var STORAGE_KEY = 'jellydrax-settings';

  // ------------------------------------------------------------- Themes

  var THEMES = {
    // Seit 2.20 gibt es nur noch Flix-Designs: Flix (hell), Flix Dunkel und die dunklen Varianten
    // Neon, Graphit und AMOLED (gleiches Layout, nur andere Farben, siehe CSS data-jdx-theme).
    // Flix: bunte Farbflächen hinter einer großen Glasscheibe, Navigation als Symbol-Leiste links,
    // Startseite mit Empfehlung + Media Bar (Stil „Duo“). Flix Dunkel: dieselbe Optik in dunkel.
    flix: { name: 'Flix', design: 'flix', variantName: 'Hell', flix: true,
      preset: { font: 'segoe', radius: 24, bgStyle: 'theme', texture: 'none', hover: 'lift', headingOrnament: false }, home: { blocks: true },
      mediaBar: { style: 'duo', height: 'medium', indicator: 'dots' },
      // etwas gedämpft (blendet weniger), bleibt aber ein helles Design
      bgImage: 'radial-gradient(circle at 6% 34%, rgba(238,202,172,0.45) 0 7vmax, transparent calc(7vmax + 1px)), radial-gradient(circle at 96% 62%, rgba(156,206,204,0.43) 0 9vmax, transparent calc(9vmax + 1px)), radial-gradient(circle at 58% 104%, rgba(184,172,228,0.43) 0 11vmax, transparent calc(11vmax + 1px)), radial-gradient(circle at 40% -6%, rgba(232,186,206,0.4) 0 8vmax, transparent calc(8vmax + 1px)), radial-gradient(44% 54% at 10% 16%, rgba(232,186,156,0.36), transparent 70%), radial-gradient(40% 50% at 90% 10%, rgba(146,196,204,0.36), transparent 70%), radial-gradient(48% 58% at 80% 90%, rgba(170,162,216,0.36), transparent 70%), radial-gradient(42% 52% at 18% 94%, rgba(128,158,206,0.32), transparent 70%), radial-gradient(30% 38% at 52% 46%, rgba(214,176,196,0.18), transparent 70%), linear-gradient(165deg, #74879a 0%, #4f6478 100%)',
      bg: '#5a6e82', surface: '#64788c', surface2: '#738699', text: '#ffffff', muted: '#e6ecf2', accent: '#0f1720', accent2: '#2b3a4b' },
    flixdark: { name: 'Flix Dunkel', design: 'flix', variantName: 'Dunkel', flix: true, flixDark: true,
      preset: { font: 'segoe', radius: 24, bgStyle: 'theme', texture: 'none', hover: 'lift', headingOrnament: false }, home: { blocks: true },
      mediaBar: { style: 'duo', height: 'medium', indicator: 'dots' },
      // neutral grau: Farbflächen gedämpft und entsättigt, Grund ein mittleres Anthrazit statt Blauschwarz
      bgImage: 'radial-gradient(circle at 6% 34%, rgba(118,110,150,0.32) 0 7vmax, transparent calc(7vmax + 1px)), radial-gradient(circle at 96% 62%, rgba(92,124,126,0.28) 0 9vmax, transparent calc(9vmax + 1px)), radial-gradient(circle at 58% 104%, rgba(136,104,124,0.26) 0 11vmax, transparent calc(11vmax + 1px)), radial-gradient(circle at 40% -6%, rgba(140,118,96,0.22) 0 8vmax, transparent calc(8vmax + 1px)), radial-gradient(44% 54% at 12% 16%, rgba(112,106,140,0.22), transparent 70%), radial-gradient(40% 50% at 90% 10%, rgba(88,118,120,0.2), transparent 70%), radial-gradient(48% 58% at 82% 92%, rgba(128,98,116,0.18), transparent 70%), radial-gradient(42% 52% at 16% 94%, rgba(130,110,90,0.16), transparent 70%), linear-gradient(165deg, #232427 0%, #141517 100%)',
      bg: '#141517', surface: '#1e1f22', surface2: '#292a2e', text: '#f4f5f6', muted: '#acafb4', accent: '#f4f5f6', accent2: '#cfd1d5' },
    // leuchtend wie Leuchtreklame: kräftige Farbflächen in Magenta, Cyan und Violett hinter einer
    // transparenteren Glasscheibe, durch die die Farben schimmern
    flixneon: { name: 'Neon', design: 'flix', variantName: 'Neon', flix: true, flixDark: true,
      preset: { font: 'segoe', radius: 24, bgStyle: 'theme', texture: 'none', hover: 'lift', headingOrnament: false }, home: { blocks: true },
      mediaBar: { style: 'duo', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(circle at 6% 34%, rgba(236, 50, 190, 0.55) 0 8vmax, transparent calc(8vmax + 1px)), radial-gradient(circle at 96% 62%, rgba(30, 210, 240, 0.5) 0 10vmax, transparent calc(10vmax + 1px)), radial-gradient(circle at 58% 104%, rgba(130, 70, 240, 0.5) 0 12vmax, transparent calc(12vmax + 1px)), radial-gradient(circle at 40% -6%, rgba(255, 80, 150, 0.4) 0 9vmax, transparent calc(9vmax + 1px)), radial-gradient(48% 58% at 12% 16%, rgba(236, 50, 190, 0.42), transparent 70%), radial-gradient(44% 54% at 90% 10%, rgba(130, 70, 240, 0.4), transparent 70%), radial-gradient(52% 62% at 82% 92%, rgba(30, 210, 240, 0.36), transparent 70%), radial-gradient(46% 56% at 16% 94%, rgba(255, 80, 150, 0.3), transparent 70%), radial-gradient(34% 42% at 52% 48%, rgba(130, 70, 240, 0.22), transparent 70%), linear-gradient(165deg, #120c24 0%, #07050f 100%)',
      bg: '#0b0816', surface: '#151026', surface2: '#1f1834', text: '#f6f2ff', muted: '#b3a9cc', accent: '#f6f2ff', accent2: '#d8cdf5' },
    // neutrales Grau ohne Farbflächen: glatter grauer Verlauf hinter einer transparenten grauen Glasscheibe,
    // deckende dunkelgraue Blöcke
    flixgraphite: { name: 'Graphit', design: 'flix', variantName: 'Graphit', flix: true, flixDark: true,
      preset: { font: 'segoe', radius: 24, bgStyle: 'theme', texture: 'none', hover: 'lift', headingOrnament: false }, home: { blocks: true },
      mediaBar: { style: 'duo', height: 'medium', indicator: 'dots' },
      bgImage: 'linear-gradient(165deg, #2b2c2f 0%, #17181a 100%)',
      bg: '#17181a', surface: '#212225', surface2: '#2c2d31', text: '#f3f4f5', muted: '#a9acb1', accent: '#f3f4f5', accent2: '#cfd1d5' },
    // echtes Schwarz (spart Strom auf OLED-Bildschirmen), nur ein kaum sichtbarer Schimmer oben links
    flixamoled: { name: 'AMOLED', design: 'flix', variantName: 'AMOLED', flix: true, flixDark: true,
      preset: { font: 'segoe', radius: 24, bgStyle: 'theme', texture: 'none', hover: 'lift', headingOrnament: false }, home: { blocks: true },
      mediaBar: { style: 'duo', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(60% 50% at 8% 0%, rgba(255, 255, 255, 0.035), transparent 70%), linear-gradient(#000, #000)',
      bg: '#000000', surface: '#0b0b0c', surface2: '#161618', text: '#f4f4f5', muted: '#a1a1a6', accent: '#f4f4f5', accent2: '#d4d4d8' },
    // Kacheln (ab 2.20.0-beta.39): eigenes Layout (nicht Flix), flach und eckig – farbige Kacheln ohne Glas,
    // Media-Bar-Stil „Kacheln“ (links die Media Bar, rechts die Bibliotheken als Farbkacheln). CSS: html.jdx-kachel
    kachel: { name: 'Kacheln', design: 'kachel', variantName: 'Bunt', kachel: true, kachelDark: true,
      preset: { font: 'segoe', radius: 0, bgStyle: 'theme', texture: 'none', hover: 'ktbar', headingOrnament: false }, home: { blocks: false },
      mediaBar: { style: 'kachel', height: 'large', indicator: 'bars' },
      bgImage: 'linear-gradient(#101418, #101418)',
      prevImage: ktPrev(['#2563eb', '#16a34a', '#db2777', '#ea580c', '#7c3aed']),
      bg: '#101418', surface: '#1b222a', surface2: '#252e38', text: '#ffffff', muted: '#9aa4ae', accent: '#2563eb', accent2: '#ffffff' },
    // Fade (ab 2.20.0-beta.62): keine Kästen, die Bilder laufen weich in den dunklen Hintergrund aus; dessen Farbe kommt
    // aus dem gerade gezeigten Titel (siehe „Stimmung“). Navigation als Leiste links, ein- und ausklappbar. CSS: html.jdx-fade
    fade: { name: 'Fade', design: 'fade', variantName: 'Standard', fade: true,
      preset: { font: 'segoe', radius: 18, bgStyle: 'theme', texture: 'none', hover: 'glow', headingOrnament: false }, home: { blocks: false },
      mediaBar: { style: 'block', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(60vw 60vh at 22% 12%, #232a45 0, transparent 70%), radial-gradient(55vw 60vh at 78% 24%, #33233c 0, transparent 70%), radial-gradient(60vw 60vh at 62% 96%, #33261f 0, transparent 70%), linear-gradient(#0c0d14, #0c0d14)',
      // mood: Farbe, die über das weichgezeichnete Bild gelegt wird, wie dicht (oben, unten), wie bunt es bleibt; max: hellste Stelle (sonst 82)
      mood: { rgb: '12, 13, 20', top: 0.5, bottom: 0.7, sat: 1 },
      bg: '#0c0d14', surface: '#1a1c26', surface2: '#272a37', text: '#ffffff', muted: '#c0c8d2', accent: '#ffffff', accent2: '#dfe6ee' },
    // echtes Schwarz (OLED), oben nur ein Hauch der Farben des Titels
    fadeblack: { name: 'Fade Schwarz', design: 'fade', variantName: 'Schwarz', fade: true,
      preset: { font: 'segoe', radius: 18, bgStyle: 'theme', texture: 'none', hover: 'glow', headingOrnament: false }, home: { blocks: false },
      mediaBar: { style: 'block', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(60vw 60vh at 22% 0%, #16161c 0, transparent 70%), linear-gradient(#000, #000)',
      mood: { rgb: '0, 0, 0', top: 0.67, bottom: 1, sat: 0.95, max: 70 },
      bg: '#000000', surface: '#0e0e10', surface2: '#1a1a1d', text: '#ffffff', muted: '#b4b4ba', accent: '#ffffff', accent2: '#d4d4d8' },
    // neutrales Dunkelgrau, die Farben des Titels stark gedämpft
    fadegraphite: { name: 'Fade Graphit', design: 'fade', variantName: 'Graphit', fade: true,
      preset: { font: 'segoe', radius: 18, bgStyle: 'theme', texture: 'none', hover: 'glow', headingOrnament: false }, home: { blocks: false },
      mediaBar: { style: 'block', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(60vw 60vh at 22% 12%, #303136 0, transparent 70%), radial-gradient(60vw 60vh at 78% 96%, #28292d 0, transparent 70%), linear-gradient(#141517, #141517)',
      mood: { rgb: '22, 23, 25', top: 0.56, bottom: 0.73, sat: 0.35 },
      bg: '#141517', surface: '#212225', surface2: '#2e2f33', text: '#ffffff', muted: '#c2c4c9', accent: '#f3f4f5', accent2: '#cfd1d5' },
    // warm wie ein Kinosaal: dunkles Braun, Knöpfe und Akzente in Gold
    fadekino: { name: 'Fade Kino', design: 'fade', variantName: 'Kino', fade: true,
      preset: { font: 'segoe', radius: 18, bgStyle: 'theme', texture: 'none', hover: 'glow', headingOrnament: false }, home: { blocks: false },
      mediaBar: { style: 'block', height: 'medium', indicator: 'dots' },
      bgImage: 'radial-gradient(60vw 60vh at 22% 12%, #45261a 0, transparent 70%), radial-gradient(60vw 60vh at 78% 96%, #38260f 0, transparent 70%), linear-gradient(#140d0b, #140d0b)',
      mood: { rgb: '24, 14, 10', top: 0.54, bottom: 0.71, sat: 0.8 },
      bg: '#140d0b', surface: '#241814', surface2: '#35251e', text: '#ffffff', muted: '#d6c8ba', accent: '#f2c879', accent2: '#e0a85a' }
  };
  // Vorschau der Kachel-Varianten: Mosaik aus Farbflächen (nur in den Auswahl-Kacheln der Einstellungen)
  function ktPrev(c) {
    return 'linear-gradient(' + c[0] + ',' + c[0] + ') no-repeat 8% 14% / 40% 34%, linear-gradient(' + c[1] + ',' + c[1] + ') no-repeat 54% 14% / 18% 34%, ' +
      'linear-gradient(' + c[2] + ',' + c[2] + ') no-repeat 92% 14% / 18% 34%, linear-gradient(' + c[3] + ',' + c[3] + ') no-repeat 8% 86% / 18% 34%, ' +
      'linear-gradient(' + c[4] + ',' + c[4] + ') no-repeat 92% 86% / 40% 34%, linear-gradient(#101418, #101418)';
  }

  // Hauptdesigns (ab 2.20.0-beta.36): Die Auswahl ist zweistufig – erst das Design, dann seine Farbvariante.
  // Die Varianten sind die Themes oben (IDs bleiben gleich). Anpassungen werden je Design gemerkt (S.designState).
  var DESIGNS = {
    flix: { name: 'Flix', desc: 'Glasfläche über weichen Farbflächen, Symbol-Leiste links, Media Bar „Duo“',
      variants: ['flix', 'flixdark', 'flixneon', 'flixgraphite', 'flixamoled'], def: 'flixdark' },
    kachel: { name: 'Kacheln', desc: 'Flache Farbkacheln ohne Rundung, Bibliotheken als bunte Kacheln neben der Media Bar',
      variants: ['kachel'], def: 'kachel' },
    fade: { name: 'Fade', desc: 'Bilder laufen weich in den dunklen Hintergrund aus, der die Farben des Titels annimmt; ausklappbare Leiste links',
      variants: ['fade', 'fadeblack', 'fadegraphite', 'fadekino'], def: 'fade' }
  };
  function isFade() { return !!(THEMES[S.theme] && THEMES[S.theme].fade); }
  function designOf(themeId) { return (THEMES[themeId] && THEMES[themeId].design) || 'flix'; }

  var FONTS = {
    segoe: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
    bahnschrift: 'Bahnschrift, "Segoe UI", system-ui, sans-serif',
    noto: '"Noto Sans", "Segoe UI", sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: '"Cascadia Mono", Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace',
    condensed: '"Bahnschrift SemiCondensed", "Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", sans-serif'
  };

  var DEFAULTS = {
    theme: '',   // leer: beim Laden Flix Dunkel mit seinen Vorgaben (siehe migrate)
    designState: {},   // gemerkte Anpassungen je Hauptdesign (vorher themeState je Theme)
    detailLayout: 'duo',   // Film- und Serienseiten: duo | kino | panel
    bgStyle: 'glow',
    headingOrnament: true,
    hideCastSync: true,
    texture: 'grain',
    textureStrength: 35,
    radius: 12,
    font: 'segoe',
    hover: 'lift',
    speed: 1,
    pageAnim: 'rise',
    backdrops: false,
    ignoreServerCss: true,
    hideScrollbar: true,
    genres: {
      enabled: true,
      position: 'after',
      types: 'both',
      sort: 'random',
      count: 24,
      selected: null
    },
    top10: {
      enabled: true,
      movies: true,
      series: true,
      layout: 'rows'   // Design Kacheln: 'rows' = Posterreihen, 'list' = farbige Rangliste (andere Designs: immer Rangliste)
    },
    stats: { enabled: true },   // Statistik der Woche: messen und anzeigen
    admin: {
      closed: ['livetv', 'plugins'],   // zugeklappte Gruppen im Menü des Adminbereichs (server, devices, livetv, plugins, advanced)
      fold: {}                         // auf langen Seiten von Hand umgestellte Abschnitte: { 'Seite|Überschrift': 1 (offen) oder 0 }
    },
    home: {
      blocks: false,
      compact: true,       // Kompakt-Modus (Vorgabe ab 2.20.0-beta.31): kleinere Karten und Überschriften, engere Abstände
      continue: { merge: true, style: 'stacked', shape: 'backdrop', tab: 'resume', suggest: true },   // suggest: freie Plätze mit Vorschlägen füllen (Design Fade)
      sections: {
        continue: { size: 'medium', titles: true },
        latest: { size: 'medium', titles: true, maxDays: 7 },   // maxDays: nur Titel der letzten X Tage (0 = alle)
        libraries: { size: 'medium', titles: true },
        genres: { size: 'medium', titles: true, shape: 'portrait' }
      }
    },
    fade: {
      expand: false,       // Poster klappt beim Überfahren zum Breitbild auf
      poster: 3,           // Größe der Poster: 1 (sehr klein) bis 5 (sehr groß), überall außer in den Bibliotheken
      thumb: 3,            // Größe der Miniaturen (Querformat), ebenso
      lib: 3,              // Größe der Karten in den Bibliotheken
      libs: {},            // eigene Größe einzelner Bibliotheken: { ID: 1 bis 5 }, 0 oder fehlt = wie lib
      side: true,          // Leiste links ausgeklappt (mit Namen)
      glow: 50             // wie stark der Filmhintergrund durchscheint: 0 (gar nicht) bis 100 %; 50 = Werte unter mood bei den Themes
    },
    hideFirstTitle: true,
    centerLibraries: true,
    customCss: '#indexPage .section3 .cardText { display: none; }\n',
    mediaBar: {
      enabled: true,
      style: 'cinema',
      height: 'large',
      animation: 'fade',
      kenburns: false,     // ab 2.20.0-beta.34 aus: die Kamerafahrt lastet die GPU stark aus
      text: 'rise',
      indicator: 'bars',
      interval: 9,
      source: 'random',
      types: ['Movie', 'Series'],
      count: 12,
      showLogo: true,
      showOverview: true,
      showMeta: true,
      trailers: 'off',
      trailerSound: false,
      pauseOnHover: true,
      transition: 1.2,
      reco: 'daily',
      recoStyle: 'cover',
      recoSize: 'medium'
    },
    reduceMotion: false,
    player: {
      theme: true,
      size: 'compact',
      glass: false,
      centerControls: true,
      episodePanel: true,
      hideDelay: 2,
      hideTopActions: true,
      nextMovie: true      // Vorschlag eines ähnlichen Films am Filmende (ab 2.20.0-beta.32)
    },
    ratings: {
      imdb: true,
      rt: true,
      mc: true,
      community: false,
      inMediaBar: true,
      onDetails: true,
      hideJellyfinRatings: true,
      size: 1,
      style: 'badges',
      omdbKey: ''
    }
  };

  // ---------------------------------------------------------- Helfer

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function merge(base, over) {
    var out = clone(base);
    if (!over || typeof over !== 'object') return out;
    Object.keys(over).forEach(function (k) {
      var v = over[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
        out[k] = merge(out[k], v);
      } else if (v !== undefined) {
        out[k] = v;
      }
    });
    return out;
  }

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }

  function icon(name) { return el('span', { class: 'material-icons ' + name, 'aria-hidden': 'true' }); }

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return [128, 128, 128];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function luminance(c) {
    var v = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ch(c) { return c.map(Math.round).join(' '); }      // MUI: "r g b"
  function cm(c) { return c.map(Math.round).join(', '); }     // eigene: "r, g, b"

  // ------------------------------------------------------ Einstellungen

  function loadSettings() {
    var stored = null;
    if (window.__JDX_SETTINGS__) stored = window.__JDX_SETTINGS__;
    else {
      try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { stored = null; }
    }
    return merge(DEFAULTS, stored);
  }

  // Entfernte Themes, Stile und Animationen auf ähnliche Varianten umstellen
  function migrate(st) {
    // Kacheln Ruhig und Hell entfielen (2.20.0-beta.43): wer sie gewählt hatte, landet bei Kacheln Bunt
    if (st.theme === 'kachelruhig' || st.theme === 'kachelhell') st.theme = 'kachel';
    // alle übrigen Themes wurden in 2.20 entfernt: hell blieb nur „Flix“, alles andere wird „Flix Dunkel“.
    // Ein Wechsel übernimmt die Vorgaben von Flix (Schrift, Rundung, Media Bar „Duo“ …) wie beim ersten Auswählen.
    // 2.20.0-beta.39: die Designs Bauhaus und Schweiz entfallen; wer sie nutzte, bekommt seinen gemerkten Flix-Stand zurück.
    // Entfernte Farbvarianten: auf die Grundvariante desselben Designs umstellen (Einstellungen bleiben erhalten)
    var removedVariants = { kachelpetrol: 'kachel', kachelsand: 'kachel', flixmidnight: 'flixdark', flixember: 'flixdark', flixbordeaux: 'flixdark' };
    if (removedVariants[st.theme]) st.theme = removedVariants[st.theme];
    if (!THEMES[st.theme]) {
      st.theme = 'flixdark';
      var fs = st.designState && typeof st.designState === 'object' && st.designState.flix;
      if (fs && typeof fs === 'object') {
        Object.keys(fs).forEach(function (k) { if (k !== 'mediaBar' && k !== 'home') st[k] = fs[k]; });
        Object.keys(fs.mediaBar || {}).forEach(function (k) { st.mediaBar[k] = fs.mediaBar[k]; });
        Object.keys(fs.home || {}).forEach(function (k) { st.home[k] = fs.home[k]; });
      } else presetInto(st, THEMES.flixdark);
      migratedToFlix = true;
    }
    if (st.designState && typeof st.designState === 'object') Object.keys(st.designState).forEach(function (k) { if (!DESIGNS[k]) delete st.designState[k]; });
    if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) { if (!THEMES[k]) delete st.themeState[k]; });
    delete st.liquid; delete st.refraction; delete st.fxAnim;
    // 2.20.0-beta.15: Optionen ohne Wirkung im Flix-Design entfernt (Pillen-Leiste, Navigation mittig,
    // Kopfleiste als Inseln, Glas-Optik, Glas-Kopfleiste, eigene Farben) – auch aus den pro Theme gemerkten Werten
    var gone = ['navPills', 'navCenter', 'headerIslands', 'glass', 'glassHeader', 'colors', 'hidePluginBar'];
    gone.forEach(function (k) { delete st[k]; });
    if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) {
      var ts = st.themeState[k];
      if (ts && typeof ts === 'object') gone.forEach(function (g) { delete ts[g]; });
    });
    delete st.detailBanner;   // 2.20: die Detailseite zeigt immer das Hintergrundbild (Layouts Duo, Kino, Panel)
    if (['duo', 'kino', 'panel'].indexOf(st.detailLayout) < 0) st.detailLayout = 'duo';
    // entfernte Media-Bar-Stile und Übergänge -> ähnliche Variante
    // (ab 2.20.0-beta.18 auch Banner, Geteilt und Spotlight), auch in den pro Theme gemerkten Werten
    var styles = { center: 'cinema', compact: 'card', stage: 'card', carousel: 'card', poster: 'card', magazine: 'card',
      billboard: 'cinema', letterbox: 'cinema', mosaic: 'card', strips: 'card', portal: 'card',
      banner: 'card', split: 'card', spotlight: 'cinema', bauhaus: 'duo', schweiz: 'duo' };
    if (styles[st.mediaBar.style]) st.mediaBar.style = styles[st.mediaBar.style];
    if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) {
      var mb = st.themeState[k] && st.themeState[k].mediaBar;
      if (mb && styles[mb.style]) mb.style = styles[mb.style];
    });
    var anims = { dip: 'fade', focus: 'zoom', cube: 'slide', flip: 'rise', circle: 'wipe', kenburns: 'fade', blinds: 'fade', depth: 'fade' };
    if (anims[st.mediaBar.animation]) {
      if (st.mediaBar.animation === 'kenburns') st.mediaBar.kenburns = true;
      st.mediaBar.animation = anims[st.mediaBar.animation];
    }
    // Kachelanimationen: nur noch „3D-Neigung“ oder keine (ab 2.20.0-beta.9), auch in den pro Theme gemerkten Werten
    var okHover = function (h) { return ['lift', 'tilt3d', 'ktbar', 'ktzoom', 'ktframe', 'glow', 'none'].indexOf(h) >= 0; };
    if (!okHover(st.hover)) st.hover = 'lift';
    if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) {
      var ts = st.themeState[k];
      if (ts && ts.hover !== undefined && !okHover(ts.hover)) ts.hover = 'lift';
    });
    // 2.20.0-beta.31 (Variante „Dicht“): einmalig Kompakt-Modus an, und die bisherigen Flix-Vorgaben Rundung 18 und
    // „3D-Neigung“ werden zu Rundung 24 und „Anheben“; selbst gewählte andere Werte bleiben. Alles lässt sich in den
    // Einstellungen zurückstellen.
    if (!st.uiRev) {
      if (st.home) st.home.compact = true;
      var calm = function (o) { if (o && typeof o === 'object') { if (o.radius === 18) o.radius = 24; if (o.hover === 'tilt3d') o.hover = 'lift'; } };
      calm(st);
      if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) { calm(st.themeState[k]); });
      st.uiRev = 1;
    }
    // 2.20.0-beta.34: Kamerafahrt (Ken Burns) einmalig aus – sie setzte 60-mal pro Sekunde das ganze Fenster neu
    // zusammen (über 50 % GPU). Lässt sich unter Media Bar wieder einschalten.
    if (st.uiRev < 2) {
      if (st.mediaBar) st.mediaBar.kenburns = false;
      if (st.themeState && typeof st.themeState === 'object') Object.keys(st.themeState).forEach(function (k) {
        var mb = st.themeState[k] && st.themeState[k].mediaBar;
        if (mb && typeof mb === 'object') mb.kenburns = false;
      });
      st.uiRev = 2;
    }
    // 2.20.0-beta.36: Anpassungen je Hauptdesign statt je Farbvariante. Was gerade zu sehen ist, wird der
    // gemerkte Stand von Flix; die alten Stände je Variante entfallen.
    if (st.uiRev < 3) {
      st.designState = {};
      delete st.themeState;
      st.uiRev = 3;
    }
    // 2.20.0-beta.62: In Fade gibt es zwei Größen für alle Seiten statt einer je Rubrik; die bisherige Wahl wird übernommen
    if (st.uiRev < 4) {
      var hs = st.home && st.home.sections || {}, step = { small: 2, medium: 3, large: 4 };
      var sizeOf = function (k) { return step[hs[k] && hs[k].size] || 3; };
      if (st.fade) { st.fade.poster = sizeOf('latest') !== 3 ? sizeOf('latest') : sizeOf('genres'); st.fade.thumb = sizeOf('continue'); }
      st.uiRev = 4;
    }
    // 2.20.0-beta.62: Die Bibliotheken haben eine eigene Größe; sie beginnt mit der bisherigen gemeinsamen
    if (st.uiRev < 5) {
      if (st.fade) { st.fade.lib = st.fade.poster || 3; st.fade.libs = {}; delete st.fade.follow; }
      st.uiRev = 5;
    }
    if (st.font === 'lcars') st.font = 'condensed';
    if (st.font === 'helvetica') st.font = 'segoe';   // Schrift „Helvetica / Arial“ entfiel mit dem Design Schweiz (2.20.0-beta.39)
    if (st.top10 && st.top10.types) {   // bis 2.15: eine gemeinsame Liste
      st.top10.movies = st.top10.types !== 'series';
      st.top10.series = st.top10.types !== 'movies';
      delete st.top10.types;
    }
    if (st.top10) delete st.top10.style;   // ab 2.20.0-beta.9 nur noch das Duo-Design
    if (st.home && st.home.sections) delete st.home.sections.top10;
    return st;
  }

  var migratedToFlix = false;   // gesetzt von migrate(): Fenster beim Start rahmenlos schalten wie bei Flix
  var S = migrate(loadSettings());
  var saveTimer = null;

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 250);
  }

  function flushSave() {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) { /* ignorieren */ }
    try { if (HOST) HOST.postMessage({ jdx: 'save', settings: S }); } catch (e) { /* ignorieren */ }
  }
  window.addEventListener('pagehide', flushSave);

  function palette() {
    var base = THEMES[S.theme] || THEMES.jellydrax;
    var p = {};
    Object.keys(base).forEach(function (k) { p[k] = base[k]; });
    return p;
  }

  // ------------------------------------------------------ Styles anwenden

  var styleBase, styleVars, styleCustom;

  function ensureStyles() {
    var head = document.head || document.documentElement;
    if (!styleBase) {
      styleBase = el('style', { id: 'jdx-style-base' }, [CSS]);
      styleVars = el('style', { id: 'jdx-style-vars' });
      styleCustom = el('style', { id: 'jdx-style-custom' });
    }
    // Immer am Ende des <head> (in dieser Reihenfolge), damit sie nach Jellyfins Theme-CSS greifen.
    // Nur neu einhängen, wenn etwas dahinter eingefügt wurde – jedes Umhängen löst eine
    // Neuberechnung aller Styles der Seite aus.
    if (head.lastElementChild === styleCustom &&
        styleCustom.previousElementSibling === styleVars &&
        styleVars.previousElementSibling === styleBase) return;
    head.appendChild(styleBase);
    head.appendChild(styleVars);
    head.appendChild(styleCustom);
  }

  function buildVars() {
    var p = palette();
    var bg = hexToRgb(p.bg), surface = hexToRgb(p.surface), surface2 = hexToRgb(p.surface2);
    var text = hexToRgb(p.text), muted = hexToRgb(p.muted);
    var accent = hexToRgb(p.accent), accent2 = hexToRgb(p.accent2);
    var white = [255, 255, 255], black = [0, 0, 0];
    var onAccent = luminance(mix(accent, accent2, 0.5)) > 0.45 ? [17, 17, 17] : white;
    var accentDark = mix(accent, black, 0.3), accentLight = mix(accent, white, 0.25);
    var bgImage = 'none';
    var th = THEMES[S.theme] || {};
    if (S.bgStyle === 'theme' && th.bgImage) {
      bgImage = th.bgImage;
    } else if (S.bgStyle === 'glow' || S.bgStyle === 'theme') {
      bgImage = 'radial-gradient(1100px 620px at 12% -8%, rgba(' + cm(accent) + ', 0.16), transparent 62%), ' +
        'radial-gradient(900px 600px at 100% 0%, rgba(' + cm(accent2) + ', 0.10), transparent 60%)';
    } else if (S.bgStyle === 'gradient') {
      bgImage = 'linear-gradient(180deg, ' + rgbToHex(mix(bg, accent, 0.1)) + ' 0%, ' + p.bg + ' 55%)';
    }

    var v = {
      '--jdx-bg': p.bg, '--jdx-bg-rgb': cm(bg),
      '--jdx-surface': p.surface, '--jdx-surface-rgb': cm(surface),
      '--jdx-surface2': p.surface2,
      '--jdx-text': p.text, '--jdx-text-rgb': cm(text),
      '--jdx-muted': p.muted,
      '--jdx-accent': p.accent, '--jdx-accent-rgb': cm(accent),
      '--jdx-accent2': p.accent2, '--jdx-accent2-rgb': cm(accent2),
      '--jdx-on-accent': rgbToHex(onAccent),
      '--jdx-radius': S.radius + 'px',
      '--jdx-font': FONTS[S.font] || FONTS.segoe,
      '--jdx-speed': String(S.speed || 1),
      '--jdx-bg-image': bgImage,

      // Jellyfin/MUI-Palette (Jellyfin 10.11+/12.x nutzt diese Variablen)
      '--jf-palette-primary-main': p.accent, '--jf-palette-primary-mainChannel': ch(accent),
      '--jf-palette-primary-dark': rgbToHex(accentDark), '--jf-palette-primary-darkChannel': ch(accentDark),
      '--jf-palette-primary-light': rgbToHex(accentLight), '--jf-palette-primary-lightChannel': ch(accentLight),
      '--jf-palette-primary-contrastText': rgbToHex(onAccent), '--jf-palette-primary-contrastTextChannel': ch(onAccent),
      '--jf-palette-secondary-main': p.accent, '--jf-palette-secondary-mainChannel': ch(accent),
      '--jf-palette-secondary-dark': rgbToHex(accentDark), '--jf-palette-secondary-light': rgbToHex(accentLight),
      '--jf-palette-secondary-contrastText': rgbToHex(onAccent),
      '--jf-palette-background-default': p.bg, '--jf-palette-background-defaultChannel': ch(bg),
      '--jf-palette-background-paper': p.surface, '--jf-palette-background-paperChannel': ch(surface),
      '--jf-palette-background-defaultImage': 'none',
      '--jf-palette-text-primary': p.text, '--jf-palette-text-primaryChannel': ch(text),
      '--jf-palette-text-secondary': p.muted, '--jf-palette-text-secondaryChannel': ch(muted),
      '--jf-palette-divider': 'rgba(' + cm(text) + ', 0.12)', '--jf-palette-dividerChannel': ch(text),
      '--jf-palette-action-hover': 'rgba(' + cm(text) + ', 0.08)',
      '--jf-palette-action-focus': 'rgba(' + cm(text) + ', 0.12)',
      '--jf-palette-action-selected': 'rgba(' + cm(accent) + ', 0.2)',
      '--jf-palette-AppBar-defaultBg': p.surface,
      '--jf-palette-AppBar-transparentBg': 'rgba(' + cm(bg) + ', 0.4)',
      '--jf-palette-AppBar-gradient': 'none',
      '--jf-palette-FilledInput-bg': p.surface2,
      '--jf-palette-FilledInput-hoverBg': rgbToHex(mix(surface2, text, 0.06)),
      '--jf-palette-FilledInput-borderColor': 'rgba(' + cm(text) + ', 0.1)',
      '--jf-palette-SnackbarContent-bg': p.surface2,
      '--jf-palette-SnackbarContent-color': p.text,
      '--jf-palette-Button-inheritContainedBg': p.surface2,
      '--jf-palette-Button-inheritContainedHoverBg': rgbToHex(mix(surface2, text, 0.1)),
      '--jf-card-borderRadius': S.radius + 'px'
    };
    var body = Object.keys(v).map(function (k) { return '  ' + k + ': ' + v[k] + ' !important;'; }).join('\n');
    return 'html.jdx, html.jdx[data-theme] {\n' + body + '\n}\n' +
      '#jdx-settings, .jdx-mb {\n' + body + '\n}\n';
  }

  // Startseite schon an der Adresse erkennen (nicht erst, wenn Jellyfin den Reiter aktiv setzt): so steht z. B. das
  // eingerückte Logo im Design Kacheln von Anfang an richtig und springt nicht beim Laden
  function routeClass() {
    var h = location.hash || '';
    var home = /^(#\/?)?(home(\.html)?)?(\?|$)/.test(h) && !/[?&]tab=1(&|$)/.test(h);
    if (document.documentElement.classList.contains('jdx-route-home') !== home) document.documentElement.classList.toggle('jdx-route-home', home);
  }
  function applyClasses() {
    var r = document.documentElement;
    routeClass();
    r.classList.add('jdx');
    r.classList.toggle('jdx-nobackdrop', !S.backdrops);
    r.classList.add('jdx-glassmode');
    r.setAttribute('data-jdx-texture', S.texture || 'none');
    r.style.setProperty('--jdx-texture-strength', String((S.textureStrength || 0) / 100));
    r.setAttribute('data-jdx-detail', S.detailLayout || 'duo');
    r.classList.toggle('jdx-reduce-motion', !!S.reduceMotion);
    r.classList.toggle('jdx-noscrollbar', !!S.hideScrollbar);
    r.classList.toggle('jdx-player', !!S.player.theme);
    r.classList.toggle('jdx-player-compact', S.player.size === 'compact');
    r.classList.toggle('jdx-player-glass', !!S.player.glass);
    r.classList.toggle('jdx-hide-castsync', !!S.hideCastSync);
    r.classList.toggle('jdx-ornament', !!S.headingOrnament);
    r.classList.toggle('jdx-flix', !!(THEMES[S.theme] && THEMES[S.theme].flix));
    r.classList.toggle('jdx-flix-dark', !!(THEMES[S.theme] && THEMES[S.theme].flixDark));
    r.classList.toggle('jdx-kachel', !!(THEMES[S.theme] && THEMES[S.theme].kachel));
    r.classList.toggle('jdx-fade', isFade());
    r.classList.toggle('jdx-fade-expand', isFade() && !!S.fade.expand);
    // „Weiterschauen“ von JellyDrax: Jellyfins eigene Rubriken sofort per CSS ausblenden (nicht erst beim nächsten tick)
    r.classList.toggle('jdx-cont-merge', !!S.home.continue.merge);
    r.setAttribute('data-jdx-theme', S.theme || '');
    r.classList.toggle('jdx-epanel', !!(S.player.theme && S.player.episodePanel));
    r.classList.toggle('jdx-hide-osd-actions', !!S.player.hideTopActions);
    r.classList.toggle('jdx-own-ratings', !!(S.ratings.onDetails && S.ratings.hideJellyfinRatings));
    r.style.setProperty('--jdx-rating-scale', String(S.ratings.size || 1));
    r.setAttribute('data-jdx-rating-style', S.ratings.style || 'badges');
    r.classList.add('jdx-hide-plugin-bar');   // Media Bar eines Server-Plugins immer ausblenden
    r.classList.toggle('jdx-hide-first-title', !!S.hideFirstTitle);
    r.classList.toggle('jdx-center-libs', !!S.centerLibraries);
    r.classList.toggle('jdx-blocks', !!S.home.blocks);
    r.classList.toggle('jdx-compact-home', !!S.home.compact);
    r.setAttribute('data-jdx-hover', S.hover);
    r.setAttribute('data-jdx-page', S.pageAnim);
  }

  function applyAll() {
    fitGen++;   // Einstellungen geändert: Kartenbreiten neu berechnen (fitCards)
    ensureStyles();
    styleVars.textContent = buildVars();
    styleCustom.textContent = S.customCss || '';
    applyClasses();
    if (MB.el) applyMediaBarAttrs();
    moodRefresh();
    sendWindowColors();
  }

  // Hover „3D-Neigung“: die Karte neigt sich zur Maus (Winkel als CSS-Variable je Karte, max. 1× pro Bild)
  var tilt = { ev: null, raf: 0 };
  document.addEventListener('mousemove', function (e) {
    if (S.hover !== 'tilt3d') return;
    tilt.ev = e;
    if (tilt.raf) return;
    tilt.raf = requestAnimationFrame(function () {
      tilt.raf = 0;
      var ev = tilt.ev, t = ev && ev.target && ev.target.closest && ev.target.closest('.card');
      var box = t && t.querySelector('.cardScalable');
      if (!box) return;
      var r = box.getBoundingClientRect();
      var fx = Math.max(-1, Math.min(1, (ev.clientX - r.left) / r.width * 2 - 1));
      var fy = Math.max(-1, Math.min(1, (ev.clientY - r.top) / r.height * 2 - 1));
      box.style.setProperty('--jdx-tx', (fx * 13).toFixed(2) + 'deg');
      box.style.setProperty('--jdx-ty', (-fy * 13).toFixed(2) + 'deg');
    });
  }, { passive: true });

  // ======================================================== Design „Fade“: Stimmung
  // Der Hintergrund ist das stark weichgezeichnete Bild des Titels, den die Media Bar zeigt. Er wechselt nur mit ihr; auf
  // allen anderen Seiten bleibt der letzte stehen. Gezeichnet wird einmal in eine winzige Leinwand, die der Browser nur noch groß zieht –
  // kein CSS-Weichzeichner, der bei jedem Scrollen neu gerechnet würde.
  // Helligkeit und Sättigung werden angeglichen: Ein knallgelbes Poster färbt sonst die ganze Seite, ein dunkles gar nicht.
  var MOOD = { el: null, front: 0, url: '', theme: '', glow: null, img: null };
  function moodSmall(url) {
    if (!url) return '';
    // Adresse eines Jellyfin-Bildes auf wenige Pixel Breite umstellen (der Server verkleinert es)
    try {
      var u = new URL(url, location.href);
      ['fillWidth', 'fillHeight', 'maxWidth', 'maxHeight', 'width', 'height', 'quality'].forEach(function (k) { u.searchParams.delete(k); });
      u.searchParams.set('maxWidth', '96'); u.searchParams.set('quality', '80');
      return u.href;
    } catch (e) { return url; }
  }
  function cssUrl(v) { var m = /url\((["']?)(.*?)\1\)/.exec(v || ''); return m ? m[2] : ''; }
  function moodLayer() {
    if (MOOD.el && MOOD.el.isConnected) return MOOD.el;
    MOOD.el = el('div', { id: 'jdx-mood', 'aria-hidden': 'true' }, [el('canvas', { width: 64, height: 36 }), el('canvas', { width: 64, height: 36 })]);
    MOOD.url = ''; MOOD.glow = MOOD.img = null;
    document.body.insertBefore(MOOD.el, document.body.firstChild);
    return MOOD.el;
  }
  // Regler „Filmhintergrund“: Deckkraft a gilt bei 50 %, darunter bis ganz deckend, darüber bis auf 40 % davon
  function moodGlow() { var v = +S.fade.glow; return isNaN(v) ? 50 : Math.max(0, Math.min(100, v)); }
  function moodAlpha(a) { var v = moodGlow() / 50; return (v <= 1 ? 1 - (1 - a) * v : a * (1 - 0.6 * (v - 1))).toFixed(3); }
  function moodDraw(cv, img) {
    var c = cv.getContext('2d', { willReadFrequently: true }), W = cv.width, H = cv.height;
    var k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.filter = 'none';
    c.clearRect(0, 0, W, H);
    c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    var bright = 0.75, sat = 1, tone = THEMES[S.theme].mood;
    try {
      var d = c.getImageData(0, 0, W, H).data, lum = 0, chroma = 0, n = d.length / 4;
      for (var i = 0; i < d.length; i += 4) {
        lum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        chroma += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
      }
      lum /= n * 255; chroma /= n * 255;
      bright = Math.max(0.42, Math.min(2.3, 0.36 / Math.max(lum, 0.01)));
      sat = Math.max(0.55, Math.min(1.35, 0.42 / Math.max(chroma, 0.01)));
    } catch (e) { /* Bild von fremder Adresse: ohne Angleichung */ }
    // etwas größer zeichnen, damit der Weichzeichner am Rand nicht ins Leere greift
    c.filter = 'blur(6px) brightness(' + bright.toFixed(2) + ') saturate(' + (sat * tone.sat).toFixed(2) + ')';
    c.drawImage(img, (W - w * 1.35) / 2, (H - h * 1.35) / 2, w * 1.35, h * 1.35);
    c.filter = 'none';
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(' + tone.rgb + ', ' + moodAlpha(tone.top) + ')'); g.addColorStop(1, 'rgba(' + tone.rgb + ', ' + moodAlpha(tone.bottom) + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // sehr helle Stellen dämpfen (y: empfundene Helligkeit, höchstens max), damit graue Schrift bei jeder Reglerstellung lesbar bleibt
    var max = tone.max || 82, knee = max * 0.68;
    try {
      var px = c.getImageData(0, 0, W, H), p = px.data;
      for (var j = 0; j < p.length; j += 4) {
        var y = Math.pow(0.2126 * Math.pow(p[j], 2.2) + 0.7152 * Math.pow(p[j + 1], 2.2) + 0.0722 * Math.pow(p[j + 2], 2.2), 1 / 2.2);
        if (y > knee) { var f = (knee + (max - knee) * (1 - Math.exp((knee - y) / (max - knee)))) / y; p[j] *= f; p[j + 1] *= f; p[j + 2] *= f; }
      }
      c.putImageData(px, 0, 0);
    } catch (e) { /* Bild von fremder Adresse */ }
  }
  function moodShow(url) {
    url = moodSmall(url);
    if (!url || url === MOOD.url) return;
    var box = moodLayer();
    MOOD.url = url;
    var img = new Image();
    img.onload = function () {
      if (MOOD.url !== url || !isFade()) return;
      var layers = box.querySelectorAll('canvas'), next = layers[1 - MOOD.front];
      try { moodDraw(next, img); } catch (e) { return; }
      MOOD.img = img;
      next.classList.add('is-on'); layers[MOOD.front].classList.remove('is-on');
      MOOD.front = 1 - MOOD.front;
    };
    img.onerror = function () { if (MOOD.url === url) MOOD.url = ''; };
    img.src = url;
  }
  // Titel der Media Bar; leer: der letzte Hintergrund bleibt stehen
  function moodBase() {
    var it = tabShown(homeTab()) && MB.items[MB.idx];
    if (it) return imageUrl(it, 'Backdrop', { maxWidth: 96 });
    if (MOOD.url) return '';
    // Start auf einer anderen Seite oder ohne Media Bar: einmal gibt der geöffnete Titel oder die erste Karte die Farben vor
    var page = detailPage();
    if (page) return cssUrl(page.style.getPropertyValue('--jdx-detail-bg'));
    var card = document.querySelector('.mainAnimatedPage:not(.hide) .card .cardImageContainer');
    return card ? cardPicture(card.closest('.card')) : '';
  }
  function moodRefresh() {
    if (!isFade()) { if (MOOD.el) { MOOD.el.remove(); MOOD.el = MOOD.img = null; MOOD.url = ''; } return; }
    if (document.documentElement.classList.contains('transparentDocument')) return;   // Videoplayer
    moodLayer();
    var glow = moodGlow();
    if (MOOD.glow !== glow) {   // Regler bewegt: das gezeigte Bild sofort neu tönen, ohne Überblenden
      MOOD.glow = glow;
      MOOD.el.style.setProperty('--fd-rail-k', glow > 50 ? 1.5 - glow / 100 : 1);
      if (MOOD.img) try { moodDraw(MOOD.el.querySelectorAll('canvas')[MOOD.front], MOOD.img); } catch (e) { /* bleibt beim alten Ton */ }
    }
    var last = MOOD.url;
    if (MOOD.theme !== S.theme) { MOOD.theme = S.theme; MOOD.url = ''; if (last) { moodShow(last); return; } }   // andere Farbvariante: dasselbe Bild neu tönen
    moodShow(moodBase());
  }
  function cardPicture(card) {
    var i = card.querySelector('.cardImageContainer');
    return i ? cssUrl(i.style.backgroundImage) || i.getAttribute('data-src') || (i.querySelector('img') || {}).src || '' : '';
  }
  document.addEventListener('mouseover', function (e) {
    if (!isFade() || !e.target.closest) return;
    var card = e.target.closest('.card');
    if (card) fadeEdge(card);
    if (card && S.fade.expand) fadeWide(card);
  }, { passive: true });
  // Karten am Rand einer Reihe wachsen beim Überfahren nach innen: die Reihe endet genau dort (Abstand zur Reihe daneben)
  function fadeEdge(card) {
    var frame = card.closest('.emby-scroller');
    if (!frame || card.__jdxOver) return;
    card.__jdxOver = true;
    card.addEventListener('mouseleave', function () { card.__jdxOver = false; }, { once: true });
    var c = card.getBoundingClientRect(), f = frame.getBoundingClientRect(), l = Math.abs(c.left - f.left) < 10;
    card.classList.toggle('jdx-edge-l', l);
    // aufgeklappt („Poster klappt auf“) ist die Karte zwei Karten und einen Abstand breit
    var wide = S.fade.expand && /overflowPortrait/.test(card.className) && card.closest('#homeTab') ? c.left + c.width * 2 + FD_GAP : c.right;
    card.classList.toggle('jdx-edge-r', !l && (Math.abs(c.right - f.right) < 10 || Math.abs(wide - f.right) < 10));
  }
  // „Poster klappt auf“: Breitbild des Titels erst beim Überfahren laden
  function fadeWide(card) {
    // am rechten Rand der Reihe (oder in einer kurzen Reihe) ist kein Platz: dort klappt nichts auf, statt abgeschnitten zu werden
    var frame = card.closest('#homeTab .emby-scroller'), base = card.offsetWidth;
    if (frame && !card.__jdxOpen) {
      card.__jdxOpen = true;
      card.addEventListener('mouseleave', function () { card.__jdxOpen = false; }, { once: true });
      card.classList.toggle('jdx-noexpand', card.getBoundingClientRect().left + base * 2 + FD_GAP > frame.getBoundingClientRect().right + 1);
    }
    var id = card.getAttribute('data-id'), a = api();
    if (!id || !a || card.__jdxWide === id || !card.closest('#homeTab') || !/Portrait/.test(card.className)) return;
    card.__jdxWide = id;
    card.style.setProperty('--jdx-wide', 'url("' + a.getScaledImageUrl(id, { type: 'Backdrop', maxWidth: 640, quality: 85 }) + '")');
  }
  // Hover „Lichtschein“: Position der Maus als CSS-Variable auf der Karte (höchstens einmal pro Bild)
  var glow = { ev: null, raf: 0 };
  document.addEventListener('mousemove', function (e) {
    if (S.hover !== 'glow') return;
    glow.ev = e;
    if (glow.raf) return;
    glow.raf = requestAnimationFrame(function () {
      glow.raf = 0;
      var t = glow.ev.target, box = t && t.closest && t.closest('.card') && t.closest('.card').querySelector('.cardBox');
      if (!box) return;
      var r = box.getBoundingClientRect();
      box.style.setProperty('--jdx-gx', Math.round(glow.ev.clientX - r.left) + 'px');
      box.style.setProperty('--jdx-gy', Math.round(glow.ev.clientY - r.top) + 'px');
    });
  }, { passive: true });
  // Jellyfins Pfeile rechnen den Abstand zwischen den Karten nicht mit, nach dem Blättern stünde eine Karte halb am Rand.
  // In Fade blättern sie um ganze Karten weiter.
  document.addEventListener('click', function (e) {
    if (!isFade() || !e.target.closest) return;
    var btn = e.target.closest('.verticalSection > .emby-scrollbuttons .emby-scrollbuttons-button');
    if (!btn) return;
    var sc = btn.closest('.verticalSection').querySelector(':scope > .emby-scroller'), items = sc && sc.querySelector('.itemsContainer');
    if (!items || !sc.scrollToPosition || !sc.getScrollPosition) return;
    var cards = Array.prototype.filter.call(items.children, function (c) { return c.offsetWidth > 0; });
    if (!cards.length) return;
    var gap = parseFloat(getComputedStyle(items).columnGap) || 0, w = cards[0].getBoundingClientRect().width + gap;
    var fit = Math.max(1, Math.floor((items.clientWidth + gap + 2) / w)), dir = btn === btn.parentElement.firstElementChild ? -1 : 1;
    var to = Math.max(0, Math.min(cards.length - fit, Math.round(sc.getScrollPosition() / w) + dir * fit));
    e.preventDefault(); e.stopImmediatePropagation();
    sc.scrollToPosition(Math.round(to * w), false);
  }, true);
  // ---- Leiste links: Jellyfins Navigation steht senkrecht am linken Rand. Ausgeklappt zeigt sie die Namen und der Inhalt
  // rückt nach rechts (Einstellung fade.side). In schmalen Fenstern bleibt sie eingeklappt; dort legt sie sich beim
  // Ausklappen über den Inhalt und schließt sich nach der Auswahl wieder.
  var SIDE = { fly: false };
  var SIDE_STACK = '.MuiAppBar-root .MuiToolbar-root:not(.MuiToolbar-root + .MuiToolbar-root) > .MuiStack-root';
  function sideWide() { return window.innerWidth > 1400; }
  function sideOpen() { return sideWide() ? !!S.fade.side : SIDE.fly; }
  function fadeSide() {
    var r = document.documentElement, fade = isFade(), stack = fade ? document.querySelector(SIDE_STACK) : null, b = document.querySelector('.jdx-side-toggle');
    if (sideWide()) SIDE.fly = false;
    if (!r.classList.contains('transparentDocument') || !fade) r.classList.toggle('jdx-side', !!stack && stack.offsetWidth > 0 && !document.body.classList.contains('dashboardDocument'));
    r.classList.toggle('jdx-side-open', fade && sideWide() && !!S.fade.side);
    r.classList.toggle('jdx-side-fly', fade && !sideWide() && SIDE.fly);
    var a = document.querySelector('.jdx-side-admin');
    if (a && (!stack || a.parentElement !== stack || !isAdmin())) { a.remove(); a = null; }
    if (!stack) { if (b && !fade) b.remove(); return; }
    if (!b || b.parentElement !== stack) {
      if (b) b.remove();
      b = el('button', { type: 'button', class: 'jdx-side-toggle' }, [icon('chevron_left'), el('span', { class: 'jdx-side-label', text: 'Einklappen' })]);
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); sideToggle(); });
      stack.appendChild(b);
    }
    // Weg in den Adminbereich, wie „Übersicht“ im Profilmenü: nur für Administratoren
    if (!a && isAdmin()) stack.insertBefore(el('a', { class: 'jdx-side-admin', href: '#/dashboard' }, [icon('dashboard'), el('span', { class: 'jdx-side-label', text: 'Übersicht' })]), b);
    var open = sideOpen(), label = open ? 'Leiste einklappen' : 'Leiste ausklappen';
    if (b.getAttribute('aria-label') !== label) { b.setAttribute('aria-label', label); b.setAttribute('aria-expanded', String(open)); }
  }
  // Der ganze Inhalt rückt dabei; statt zu springen, blendet die Seite weich in den neuen Stand über
  function sideToggle() {
    hideRailTip();
    if (!sideWide()) { SIDE.fly = !SIDE.fly; fadeSide(); return; }
    var go = function () { S.fade.side = !S.fade.side; save(); fadeHome(); };
    if (document.startViewTransition && !S.reduceMotion) document.startViewTransition(go); else go();
  }
  document.addEventListener('click', function (e) {
    if (SIDE.fly && !(e.target.closest && e.target.closest('.jdx-side-toggle'))) { SIDE.fly = false; fadeSide(); }
  });
  // Startseite: die Reihen so auf das Spaltenraster verteilen, dass jede Zeile gefüllt ist. Normal stehen zwei Reihen
  // nebeneinander (je die Hälfte); eine kurze Reihe („Neue Serien“ mit einer Karte) bekommt nur so viele Spalten, wie
  // sie braucht, den Rest die Reihe oder die Statistik daneben. Bleibt eine Reihe übrig, geht sie über die ganze Breite.
  function fadeSpan(e, n) {
    n = String(n);
    if (e.style.getPropertyValue('--fd-span') !== n) e.style.setProperty('--fd-span', n);
  }
  // ---- Größen: „Poster“ und „Miniaturen“ (Einstellung 1 bis 5) legen fest, wie viele Karten in eine Zeile passen. Jede Stufe
  // ist eine andere Anzahl, wirkt also immer, und die Zeile endet stets mit einer ganzen Karte. Mittel sind auf einem
  // Full-HD-Bildschirm acht Poster oder vier Miniaturen. Die Poster-Anzahl bleibt gerade, damit zwei halbe Reihen aufgehen.
  var FD_GAP = 24, FD_COLS = 24;   // Abstand wie --fd-gap, feines Raster der Startseite (--fd-g)
  var FD = { w: 0, cw: 0, cb: 0 };
  var FADE_SIZES = ['Sehr klein', 'Klein', 'Mittel', 'Groß', 'Sehr groß'];
  // Größe für die geöffnete Bibliothek; 0: keine Bibliothek (Suche, Favoriten …)
  function fadeLibSize() {
    var h = location.hash || '', id = /[?&](?:topParentId|parentId)=([0-9a-f-]+)/i.exec(h);
    if (!/^#\/?(movies|tv|music|musicvideos|homevideos|boxsets|books|playlists|livetv|list)(\.html)?(\?|$)/.test(h)) return 0;
    return id && S.fade.libs && +S.fade.libs[id[1].replace(/-/g, '')] || +S.fade.lib || 3;
  }
  function fadeGrid() {
    var root = document.documentElement, vw = root.clientWidth;
    if (!isFade()) {
      if (root.style.getPropertyValue('--fd-vw')) ['--fd-vw', '--fd-n', '--fd-m', '--fd-ln', '--fd-lm'].forEach(function (k) { root.style.removeProperty(k); });
      return;
    }
    if (!vw) return;
    var cs = getComputedStyle(root), pad = parseFloat(cs.getPropertyValue('--fd-pad')) || 44, side = parseFloat(cs.getPropertyValue('--fd-side')) || 0;
    var w = vw - side - 2 * pad, wide = window.innerWidth > 1180;
    var n = w >= 2500 ? 12 : w >= 1950 ? 10 : wide ? 8 : w >= 660 ? 6 : w >= 440 ? 4 : 3;
    var m = wide ? n / 2 : w >= 660 ? 3 : w >= 440 ? 2 : 1;
    var posters = function (size) { var p = 3 - size; return wide ? n + 2 * p : Math.max(2, n + (p > 0 ? 2 * p : p)); };
    var thumbs = function (size) { return Math.max(1, m + 3 - size); };
    // Bibliotheken: eigene Größe für Poster und Querformat (im CSS auf .libraryPage übernommen)
    var lib = fadeLibSize(), ln = posters(lib || +S.fade.poster || 3), lm = thumbs(lib || +S.fade.thumb || 3);
    n = posters(+S.fade.poster || 3); m = thumbs(+S.fade.thumb || 3);
    [['--fd-vw', vw + 'px'], ['--fd-n', String(n)], ['--fd-m', String(m)], ['--fd-ln', String(ln)], ['--fd-lm', String(lm)]].forEach(function (k) { if (root.style.getPropertyValue(k[0]) !== k[1]) root.style.setProperty(k[0], k[1]); });
    FD.w = w; FD.cw = (w - (n - 1) * FD_GAP) / n; FD.cb = (w - (m - 1) * FD_GAP) / m;
    FD.lcw = (w - (ln - 1) * FD_GAP) / ln; FD.lcb = (w - (lm - 1) * FD_GAP) / lm;
  }
  // Kartenbreite wie --fd-cw und --fd-cb im CSS. Gerechnet statt gemessen: eine gerade aufgeklappte Karte wäre breiter
  function fadeCard(card) { return /Portrait|Square/.test(card.className) ? FD.cw : FD.cb; }
  // Eine Reihe, die nicht über die ganze Seite geht, geht mit diesen Breiten nicht immer auf: dort die Karten leicht
  // anpassen, damit am Ende keine angeschnitten ist
  function fadeFit(sec, n, col, gap) {
    var span = parseInt(sec.style.getPropertyValue('--fd-span'), 10), cards = sec.querySelectorAll('.card:not(.jdx-old, .jdx-sug)'), w = '';
    if (span && cards.length) {
      var cw = fadeCard(cards[0]), row = span * (col + gap) + (sec.__jdxPlus || 0), count = cards.length;
      // „Weiterschauen“ und „Als Nächstes“ nebeneinander: jede hat die halbe Breite
      if (sec === CONT.el && sec.querySelectorAll('.jdx-cont-sub').length > 1) { count = fadeContCount(sec); if (getComputedStyle(sec).display === 'grid') row /= 2; }
      if (count * (cw + gap) > row + 1 || sec.__jdxGrow) {   // __jdxGrow: mit Vorschlägen verbreitert, die Karten füllen die Breite genau
        var fit = Math.floor((row / Math.max(1, Math.round(row / (cw + gap))) - gap) * 100) / 100;
        if (Math.abs(fit - cw) > 0.6) w = fit + 'px';
      }
    }
    ['--fd-cw', '--fd-cb'].forEach(function (p) {
      if (sec.style.getPropertyValue(p) === w) return;
      if (w) sec.style.setProperty(p, w); else sec.style.removeProperty(p);
    });
  }
  function fadeHead(sec) {
    var t = sec.querySelector('.sectionTitleTextButton, .sectionTitle');
    if (!t) return 0;
    var box = t.closest('.sectionTitleContainer') || t, r = document.createRange();
    r.selectNodeContents(box);
    // ohne die Pfeile am rechten Rand: sonst zählte immer die ganze Breite, und die Reihe würde nie wieder schmaler
    var arrows = Array.prototype.filter.call(box.children, function (e) { return e.matches('.jdx-genre-arrows, .jdx-cont-arrows'); })[0];
    if (arrows) r.setEndBefore(arrows);
    return r.getBoundingClientRect().width;
  }
  // Was eine kurze Reihe von ihren Spalten nicht füllt (große oder kleine Karten): das bekommt der Block daneben,
  // damit der Abstand zwischen beiden derselbe bleibt wie überall
  function fadeRest(sec, span, n, col, gap) {
    var cards = sec.querySelectorAll('.card:not(.jdx-old, .jdx-sug)');
    if (!cards.length || !cards[0].offsetWidth) return 0;
    var used = Math.max(cards.length * (fadeCard(cards[0]) + gap) - gap, fadeHead(sec));
    return Math.max(0, Math.floor(span * (col + gap) - gap - used));
  }
  function fadeMargin(e, l, r) {
    [['margin-left', l], ['margin-right', r]].forEach(function (m) {
      var v = m[1] ? m[1] + 'px' : '';
      if (e.style.getPropertyValue(m[0]) === v) return;
      if (v) e.style.setProperty(m[0], v, 'important'); else e.style.removeProperty(m[0]);
    });
  }
  // Spalten, die eine Reihe wirklich braucht (Karten und Überschrift); ohne Karten (lädt noch) unbegrenzt
  function fadeNeed(sec, n, col, gap) {
    var cards = sec.querySelectorAll('.card:not(.jdx-old, .jdx-sug)');
    if (!cards.length || !cards[0].offsetWidth) return 99;
    var cw = fadeCard(cards[0]);
    var w = cards.length * (cw + gap), head = fadeHead(sec);
    return Math.max(1, Math.ceil((w - 2) / (col + gap)), Math.ceil((head + gap) / (col + gap)));
  }
  // „Weiterschauen“: Karten der längsten Reihe (bei Reitern zählen beide, damit beim Umschalten nichts springt)
  function fadeContCount(sec) {
    var c = 0;
    sec.querySelectorAll('.emby-scroller').forEach(function (s) { c = Math.max(c, s.querySelectorAll('.card:not(.jdx-sug)').length); });
    sec.querySelectorAll('.jdx-seg-n').forEach(function (s) { c = Math.max(c, parseInt(s.textContent, 10) || 0); });
    return c;
  }
  // schmales Fenster oder anderes Design: eigene Ränder und Breiten wieder entfernen
  function fadeReset() {
    document.querySelectorAll('#homeTab .verticalSection, .libraryPage > .verticalSection, #jdx-stats').forEach(function (e) {
      if (e.__jdxPlus === undefined) return;
      delete e.__jdxPlus; fadeMargin(e, 0, 0); e.style.removeProperty('--fd-cw'); e.style.removeProperty('--fd-cb');
    });
  }
  // Bibliotheken: Seiten aus Reihen („Vorschläge“, „Genres“). Eine kurze Reihe bekommt nur, was sie braucht, die nächste
  // rückt daneben. Kartengrößen wie im Raster derselben Bibliothek (FD.lcw, FD.lcb)
  function fadeShelf() {
    var page = document.querySelector('.libraryPage:not(.hide, .itemDetailPage, .homePage)');
    if (!page) return;
    var secs = Array.prototype.filter.call(page.children, function (e) { return e.matches('.verticalSection') && e.offsetWidth > 0 && e.querySelector('.emby-scroller .card'); });
    if (!secs.length) return;
    var cs = getComputedStyle(page), n = FD_COLS, gap = parseFloat(cs.columnGap) || FD_GAP;
    var col = (page.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (n - 1) * gap) / n;
    if (!(col > 0) || !FD.lcw) return;
    var keep = [FD.cw, FD.cb], shift = [];
    FD.cw = FD.lcw; FD.cb = FD.lcb;
    for (var p = 0; p < secs.length;) {
      var a = secs[p], b = secs[p + 1], na = fadeNeed(a, n, col, gap), nb = b ? fadeNeed(b, n, col, gap) : 99, rest;
      if (window.innerWidth <= 1180 || !b || (na > n * 5 / 8 && nb > n * 5 / 8)) { fadeSpan(a, n); p++; continue; }
      if (na <= nb) { fadeSpan(a, na); fadeSpan(b, n - na); rest = fadeRest(a, na, n, col, gap); shift.push([a, 0, rest], [b, -rest, 0]); }
      else { fadeSpan(a, n - nb); fadeSpan(b, nb); rest = fadeRest(b, nb, n, col, gap); shift.push([a, 0, -rest], [b, rest, 0]); }
      p += 2;
    }
    secs.forEach(function (e) {
      var m = shift.filter(function (s) { return s[0] === e; })[0] || [e, 0, 0];
      e.__jdxPlus = -(m[1] + m[2]);
      fadeMargin(e, m[1], m[2]);
      fadeFit(e, n, col, gap);
    });
    FD.cw = keep[0]; FD.cb = keep[1];
  }
  function fadeHome() {
    var was = document.documentElement.style.getPropertyValue('--fd-vw');
    fadeSide();
    fadeGrid();
    if (!isFade()) { if (was) fadeReset(); return; }
    fadeShelf();
    var tab = homeTab();
    if (!tab || !tabShown(tab) || window.innerWidth <= 1180) { if (STATS.el) STATS.el.removeAttribute('data-fd'); if (tab && window.innerWidth <= 1180) fadeReset(); return; }
    var cs = getComputedStyle(tab), n = FD_COLS, half = n / 2, gap = parseFloat(cs.columnGap) || FD_GAP;
    var col = (tab.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (n - 1) * gap) / n;
    if (!(col > 0)) return;
    var need = function (e) { return fadeNeed(e, n, col, gap); };
    var stats = STATS.el && STATS.el.isConnected ? STATS.el : null, side = tab.getAttribute('data-jdx-stats') === 'side';
    var all = Array.prototype.filter.call(tab.querySelectorAll('.jdx-mb, .verticalSection, #jdx-top10.jdx-top-duo'), function (e) { return e.offsetWidth > 0 && !(e.parentElement && e.parentElement.closest('.jdx-top-duo')); });
    var wide = function (e) { return e.matches('.jdx-mb:not([data-style="block"]), .jdx-top-duo'); };
    var latest = all.filter(function (e) { return e.getAttribute('data-jdx-kind') === 'latest'; });
    if (CONT.el) CONT.el.__jdxGrow = false;
    var panel = '', shift = [];   // [Block, Rand links, Rand rechts]
    var rest = function (e, span) { return fadeRest(e, span, n, col, gap); };
    if (stats && side) {
      // rechts neben der Media Bar: ein Viertel der Breite, in schmaleren Fenstern mindestens 320 Pixel
      var sw = Math.max(n / 4, Math.ceil((320 + gap) / (col + gap)));
      fadeSpan(stats, sw);
      all = all.filter(function (e) { if (!e.classList.contains('jdx-mb')) return true; fadeSpan(e, n - sw); return false; });
    }
    else if (stats) {
      // Statistik neben die neuen Titel, wenn die nur wenige Karten haben oder sonst eine Reihe übrig bliebe
      var needs = latest.map(need), sum = needs.reduce(function (a, b) { return a + b; }, 0), use = 0;
      // Passt beides in eine Hälfte, rückt die nächste Reihe in die andere nach
      var after = all.filter(function (e) { return e !== CONT.el && latest.indexOf(e) < 0 && !e.classList.contains('jdx-mb'); })[0];
      if (latest.length && sum <= half - n / 4 && after && !wide(after)) {
        latest.forEach(function (e, i) { fadeSpan(e, needs[i]); });
        fadeSpan(stats, half - sum); fadeSpan(after, half);
        use = latest.length;
        all = all.filter(function (e) { return e !== after; });
      } else if (latest.length && sum <= n * 5 / 8) { latest.forEach(function (e, i) { fadeSpan(e, needs[i]); }); fadeSpan(stats, n - sum); use = latest.length; }
      else if (latest.length % 2) { var one = Math.min(half, needs[0]); fadeSpan(latest[0], one); fadeSpan(stats, n - one); use = 1; }
      else fadeSpan(stats, n);
      // nur, wenn die neuen Titel wirklich direkt nach der Statistik kommen
      if (use) {
        var after2 = 0;
        for (var i = use - 1; i >= 0; i--) {
          var own = rest(latest[i], parseInt(latest[i].style.getPropertyValue('--fd-span'), 10));
          shift.push([latest[i], own + after2, -after2]); after2 += own;
        }
        shift.push([stats, 0, -after2]);
      }
      if (use) { panel = 'panel'; all = all.filter(function (e) { return latest.indexOf(e) < 0 || latest.indexOf(e) >= use; }); }
    }
    if (stats && (stats.getAttribute('data-fd') || '') !== panel) { if (panel) stats.setAttribute('data-fd', panel); else stats.removeAttribute('data-fd'); }
    // Zeile für Zeile füllen: zwei lange Reihen teilen sich die Breite; kurze bekommen, was sie brauchen, die lange daneben
    // den Rest. Unter der Media Bar mit Statistik geht „Weiterschauen“ über die ganze Breite
    var solo = function (e) {
      if (wide(e)) return true;
      if (!side || !stats || e !== CONT.el) return false;
      if (e.querySelectorAll('.jdx-cont-sub').length > 1) return true;   // zwei Reihen nebeneinander
      return e.querySelector('.card:is(.overflowPortraitCard, .portraitCard, .squareCard, .overflowSquareCard)') ? need(e) > half : fadeContCount(e) > 2 && fadeContCount(e) * (FD.cb + gap) > 0.6 * n * (col + gap);
    };
    for (var p = 0; p < all.length;) {
      var a = all[p], b = all[p + 1], c = all[p + 2];
      // kurze Reihe direkt vor der Top 10 als Rangliste: die Reihe danach rückt daneben, sonst bliebe die Zeile leer
      // (im Raster füllt „dense“ den freien Platz, die Reihenfolge im Dokument bleibt)
      if (b && c && b.matches('.jdx-top-duo') && !solo(a) && !solo(c) && need(a) <= half) { all[p + 1] = c; all[p + 2] = b; b = c; c = all[p + 2]; }
      if (solo(a) || !b || solo(b)) { fadeSpan(a, n); p++; continue; }
      if (a.classList.contains('jdx-mb')) { fadeSpan(a, half); fadeSpan(b, n - half); p += 2; continue; }
      var na = need(a), nb = need(b), ra, rb;
      if (na < half && nb < half && c && !solo(c) && na + nb <= n * 5 / 8 && need(c) > half) {
        fadeSpan(a, na); fadeSpan(b, nb); fadeSpan(c, n - na - nb);
        ra = rest(a, na); rb = rest(b, nb);
        shift.push([a, 0, ra], [b, -ra, ra + rb], [c, -(ra + rb), 0]);
        p += 3; continue;
      }
      var left = half;
      // „Weiterschauen“ neben einer kurzen Reihe: mit Vorschlägen breiter, wenn die Zeile damit voll wird
      var grow = a === CONT.el && nb < half && S.home.continue.suggest && SUG.list && na + Math.floor(SUG.list.length * (fadeCard(a.querySelector('.card') || a) + gap) / (col + gap)) >= n - nb;
      if (grow) a.__jdxGrow = true;
      if (nb < half && (na > half || grow)) { left = n - nb; rb = rest(b, nb); shift.push([a, 0, -rb], [b, rb, 0]); }
      else if (na < half && nb > half) { left = na; ra = rest(a, na); shift.push([a, 0, ra], [b, -ra, 0]); }
      fadeSpan(a, left); fadeSpan(b, n - left);
      p += 2;
    }
    var rows = Array.prototype.slice.call(tab.querySelectorAll('.verticalSection, .jdx-mb'));
    if (stats) rows.push(stats);
    rows.forEach(function (e) {
      var m = shift.filter(function (s) { return s[0] === e; })[0] || [e, 0, 0];
      e.__jdxPlus = -(m[1] + m[2]);
      if (!e.classList.contains('jdx-mb')) fadeMargin(e, m[1], m[2]);
      if (e.matches('.verticalSection') && e.offsetWidth) fadeFit(e, n, col, gap);
    });
  }
  // Bewertung unter dem Titel der Karten: Community-Wertung aus Jellyfin. Geholt wird sie gesammelt und nur einmal je
  // Titel; sie steht als Attribut an der Karte, damit Jellyfins eigener Aufbau unverändert bleibt.
  var RATE = { map: {}, loading: false };
  function fadeRatings() {
    if (!isFade()) return;
    var a = api(), uid = userId(), ask = [];
    if (!a || !uid) return;
    document.querySelectorAll('.mainAnimatedPage:not(.hide) .card:is([data-type="Movie"], [data-type="Series"])').forEach(function (c) {
      var id = c.getAttribute('data-id'), box = c.querySelector('.cardBox');
      if (!id || !box) return;
      var v = RATE.map[id];
      if (v === undefined) { if (ask.length < 80 && ask.indexOf(id) < 0) ask.push(id); return; }
      if ((box.getAttribute('data-jdx-rate') || '') !== v) { if (v) box.setAttribute('data-jdx-rate', v); else box.removeAttribute('data-jdx-rate'); }
    });
    if (!ask.length || RATE.loading) return;
    RATE.loading = true;
    a.getItems(uid, { Ids: ask.join(','), EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false }).then(function (r) {
      (r && r.Items || []).forEach(function (it) { RATE.map[it.Id] = it.CommunityRating ? it.CommunityRating.toFixed(1).replace('.', ',') : ''; });
    }).catch(function () { /* ohne Bewertung weiter */ }).then(function () {
      ask.forEach(function (id) { if (RATE.map[id] === undefined) RATE.map[id] = ''; });
      RATE.loading = false;
      fadeRatings();
    });
  }

  // Titelleiste des Windows-Fensters an das Theme anpassen (Windows 11)
  var lastWindowColors = '';
  function sendWindowColors() {
    var p = palette();
    var msg = { jdx: 'chrome', caption: p.bg, text: p.text };
    var key = JSON.stringify(msg);
    if (key === lastWindowColors) return;
    lastWindowColors = key;
    try { if (HOST) HOST.postMessage(msg); } catch (e) { /* ignorieren */ }
  }

  // Media Bar eines Server-Plugins: ausgeblendet, aber deren Trailer laufen sonst unsichtbar weiter
  // („Media Bar Enhanced“ startet hier gar nicht erst, siehe mediaBarEnhancedLoaded)
  function silencePluginBar() {
    var c = document.getElementById('slides-container');
    if (!c) return;
    c.querySelectorAll('video').forEach(function (v) { v.muted = true; if (!v.paused) v.pause(); });
    c.querySelectorAll('iframe').forEach(function (f) {
      try {
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
      } catch (e) { /* ignorieren */ }
    });
  }

  // ======================================================== Genre-Rubriken
  // Jedes Genre erscheint nur einmal: Schreibweisen und Sprachen werden zusammengefasst
  // (z. B. "Comedy" + "Komödie", "Science Fiction" + "Sci-Fi"). Die Reihen nutzen Jellyfins
  // Karten-Klassen und sehen daher wie die eigenen Rubriken aus.

  var GENRE_CANON = [
    ['action', 'Action', ['action', 'actionfilm']],
    ['adventure', 'Abenteuer', ['adventure', 'abenteuer', 'abenteuerfilm']],
    ['animation', 'Animation', ['animation', 'animationsfilm', 'zeichentrick', 'zeichentrickfilm', 'animated', 'trickfilm']],
    ['anime', 'Anime', ['anime']],
    ['comedy', 'Komödie', ['comedy', 'komodie', 'komoedie', 'comedies', 'humor', 'humour']],
    ['crime', 'Krimi', ['crime', 'krimi', 'kriminalfilm', 'kriminal']],
    ['documentary', 'Dokumentation', ['documentary', 'documentaries', 'dokumentation', 'dokumentarfilm', 'doku', 'dokumentarisch']],
    ['drama', 'Drama', ['drama', 'dramen']],
    ['family', 'Familie', ['family', 'familie', 'familienfilm', 'kids', 'kinder', 'kinderfilm', 'children']],
    ['fantasy', 'Fantasy', ['fantasy', 'fantasyfilm']],
    ['history', 'Historie', ['history', 'historie', 'historienfilm', 'geschichte', 'historical', 'historisch']],
    ['horror', 'Horror', ['horror', 'horrorfilm']],
    ['music', 'Musik', ['music', 'musik', 'musikfilm']],
    ['musical', 'Musical', ['musical', 'musicals']],
    ['mystery', 'Mystery', ['mystery', 'mysteryfilm']],
    ['romance', 'Liebesfilm', ['romance', 'romantik', 'romantisch', 'liebesfilm', 'liebe', 'romanze', 'romantic']],
    ['scifi', 'Science-Fiction', ['sciencefiction', 'scifi', 'sf']],
    ['thriller', 'Thriller', ['thriller', 'suspense', 'spannung']],
    ['war', 'Kriegsfilm', ['war', 'krieg', 'kriegsfilm']],
    ['politics', 'Politik', ['politics', 'politik']],
    ['western', 'Western', ['western']],
    ['tvmovie', 'TV-Film', ['tvmovie', 'tvfilm', 'fernsehfilm']],
    ['sport', 'Sport', ['sport', 'sports', 'sportfilm']],
    ['biography', 'Biografie', ['biography', 'biografie', 'biographie', 'biopic']],
    ['reality', 'Reality-TV', ['reality', 'realitytv', 'realityshow']],
    ['soap', 'Seifenoper', ['soap', 'seifenoper', 'soapopera']],
    ['talk', 'Talkshow', ['talk', 'talkshow']],
    ['news', 'Nachrichten', ['news', 'nachrichten']],
    ['short', 'Kurzfilm', ['short', 'kurzfilm']],
    ['erotic', 'Erotik', ['erotic', 'erotik']]
  ];
  var GENRE_PREFERRED = ['action', 'comedy', 'scifi', 'fantasy', 'thriller', 'drama', 'animation', 'adventure', 'horror', 'crime', 'family', 'romance'];
  var genreAlias = {};
  GENRE_CANON.forEach(function (g) { g[2].forEach(function (a) { genreAlias[a] = g; }); });

  function genreNorm(name) {
    return String(name || '').toLowerCase()
      .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  }
  function canonGenre(name) {
    var n = genreNorm(name);
    var g = genreAlias[n] || genreAlias[n.replace(/film$/, '')] || genreAlias[n.replace(/s$/, '')];
    return g ? { key: g[0], label: g[1] } : { key: 'x-' + n, label: String(name).trim() };
  }
  // Zusammengesetzte Genres (TMDB-Serien: „Action & Adventure“, „Sci-Fi & Fantasy“, „War & Politics“)
  // zählen für jedes ihrer Teile – nicht nur für das erste. So landet eine reine Fantasy-Serie nicht bei
  // Science-Fiction und ein Politdrama nicht bei den Kriegsfilmen.
  function genreParts(name) {
    var raw = String(name || '').trim();
    if (genreAlias[genreNorm(raw)]) return [canonGenre(raw)];
    var parts = raw.split(/\s*(?:&|\+|\/|,|\bund\b|\band\b)\s*/i).filter(function (x) { return genreNorm(x); });
    if (parts.length < 2) return [canonGenre(raw)];
    var seen = {};
    return parts.map(canonGenre).filter(function (c) { return seen[c.key] ? false : (seen[c.key] = true); });
  }
  function genreKeys(names) {
    var keys = {};
    (names || []).forEach(function (n) { genreParts(n).forEach(function (c) { keys[c.key] = true; }); });
    return keys;
  }

  // Bilder nacheinander und mit niedriger Priorität in den Zwischenspeicher holen, für den nächsten Start
  var quiet = [], quietOn = false;
  function quietLoad(urls, first) {
    urls = urls.filter(function (u) { return u && quiet.indexOf(u) < 0; });
    quiet = first ? urls.concat(quiet) : quiet.concat(urls);
    if (quietOn || !quiet.length) return;
    quietOn = true;
    var step = function () {
      if (!quiet.length) { quietOn = false; return; }
      // während ein Film läuft, gehört die Leitung dem Film
      if (/^#\/video/.test(location.hash)) { setTimeout(step, 10000); return; }
      var img = new Image();
      img.fetchPriority = 'low';
      img.onload = img.onerror = function () { setTimeout(step, 100); };
      img.src = quiet.shift();
    };
    step();
  }

  // Genre-Reihen: Auswahl je Reihe. Jellyfin baut die Startseite bei jeder Rückkehr neu auf; ohne Merken kämen jedes Mal
  // andere Titel und Poster. mem: in dieser Sitzung gezeigt; im Speicher des Browsers: Auswahl für den nächsten Start
  var GROWS = { mem: {}, store: null }, GROWS_STORE = 'jellydrax-genre-rows';
  function growStore() {
    if (!GROWS.store) { try { GROWS.store = JSON.parse(localStorage.getItem(GROWS_STORE) || 'null'); } catch (e) { /* leer beginnen */ } }
    return GROWS.store || (GROWS.store = {});
  }
  function growSave(key, value) {
    var st = growStore();
    st[key] = Object.assign({ at: Date.now() }, value);
    // nur die zuletzt benutzten Reihen behalten
    Object.keys(st).sort(function (x, y) { return st[y].at - st[x].at; }).slice(16).forEach(function (k) { delete st[k]; });
    try { localStorage.setItem(GROWS_STORE, JSON.stringify(st)); } catch (e) { /* ohne Speicher: beim Start neu laden */ }
  }
  function growFresh(o, ms) { return !!o && Date.now() - o.at < ms; }

  var GENRES = { list: null, loading: false, key: '' };

  function genreTypes() {
    var t = S.genres.types;
    return t === 'movies' ? 'Movie' : t === 'series' ? 'Series' : 'Movie,Series';
  }

  function loadGenreList() {
    var a = api(), uid = userId();
    if (!a || !uid) return Promise.resolve([]);
    var url = a.getUrl('Genres', { userId: uid, IncludeItemTypes: genreTypes(), Recursive: true, Fields: 'ItemCounts', EnableTotalRecordCount: false, SortBy: 'SortName' });
    return a.getJSON(url).then(function (r) {
      var map = {};
      (r && r.Items || []).forEach(function (g) {
        var count = (g.MovieCount || 0) + (g.SeriesCount || 0) + (g.ChildCount || 0);
        genreParts(g.Name).forEach(function (c) {
          var e = map[c.key] || (map[c.key] = { key: c.key, label: c.label, ids: [], names: [], count: 0 });
          e.ids.push(g.Id); e.names.push(g.Name); e.count += count;
        });
      });
      return Object.keys(map).map(function (k) { return map[k]; }).sort(function (x, y) {
        return (y.count - x.count) || (GENRE_PREFERRED.indexOf(x.key) + 1 || 99) - (GENRE_PREFERRED.indexOf(y.key) + 1 || 99) || x.label.localeCompare(y.label, 'de');
      });
    });
  }

  function chosenGenres() {
    var list = GENRES.list || [];
    var sel = S.genres.selected;
    if (Array.isArray(sel)) return sel.map(function (k) { return list.filter(function (g) { return g.key === k; })[0]; }).filter(Boolean);
    // automatisch: die 6 größten (bei fehlenden Zahlen die bekanntesten)
    var withCount = list.filter(function (g) { return g.count > 0; });
    if (withCount.length) return withCount.slice(0, 6);
    return list.slice().sort(function (x, y) { return (GENRE_PREFERRED.indexOf(x.key) + 1 || 99) - (GENRE_PREFERRED.indexOf(y.key) + 1 || 99); }).slice(0, 6);
  }

  // Bild in Hoch- oder Querformat: Folgen zeigen im Querformat das Bild der Serie (wie Jellyfin),
  // im Hochformat das Serien-Poster
  function cardImage(item, shape) {
    var a = api();
    var url = function (id, type, tag, o) {
      if (!id || !tag) return null;
      var q = { type: type, tag: tag, quality: 90 };
      Object.keys(o).forEach(function (k) { q[k] = o[k]; });
      if (type === 'Backdrop') q.index = 0;
      return a.getScaledImageUrl(id, q);
    };
    var it = item.ImageTags || {};
    if (shape === 'backdrop') {
      var o = { maxWidth: 720 };
      // Folgen: ihr eigenes Bild (Thumb, sonst Primary) vor dem Bild der Serie
      return url(item.Id, 'Thumb', it.Thumb, o) || (item.Type === 'Episode' ? url(item.Id, 'Primary', it.Primary, o) : null) ||
        url(item.Id, 'Backdrop', (item.BackdropImageTags || [])[0], o) ||
        url(item.ParentThumbItemId, 'Thumb', item.ParentThumbImageTag, o) ||
        url(item.ParentBackdropItemId, 'Backdrop', (item.ParentBackdropImageTags || [])[0], o) ||
        url(item.Id, 'Primary', it.Primary, o);
    }
    if (item.Type === 'Episode' && item.SeriesPrimaryImageTag) return url(item.SeriesId, 'Primary', item.SeriesPrimaryImageTag, { maxHeight: 480 });
    return url(item.Id, 'Primary', it.Primary, { maxHeight: shape === 'poster' ? 720 : 480 });   // 'poster': großes Bild neben der Rangliste
  }

  function cardSub(item) {
    if (item.Type === 'Episode') {
      var se = (item.ParentIndexNumber != null ? 'S' + item.ParentIndexNumber + ' · ' : '') + (item.IndexNumber != null ? 'F' + item.IndexNumber : '');
      return se + (item.Name ? (se ? ' – ' : '') + item.Name : '');
    }
    var sub = item.ProductionYear ? String(item.ProductionYear) : '';
    if (item.Type === 'Series' && item.ProductionYear) sub += item.Status === 'Continuing' ? ' – heute' : (item.EndDate ? ' – ' + new Date(item.EndDate).getFullYear() : '');
    return sub;
  }

  // Karte im Aufbau von Jellyfins eigenen Karten. o: { shape: 'portrait'|'backdrop', chip }
  // Gesehen-Häkchen auf JellyDrax-Karten (z. B. „Weiterschauen“): markiert Filme und Folgen über Jellyfins Schnittstelle
  // und lässt die Reihe „Weiterschauen“ danach neu laden (eine fertige Folge verschwindet dort)
  // grüner Haken oben rechts, immer sichtbar (gleicher Aufbau wie bei Jellyfins eigenen Karten)
  function playedMark() {
    return el('div', { class: 'cardIndicators' }, [el('div', { class: 'playedIndicator indicator' }, [el('span', { class: 'material-icons indicatorIcon check', 'aria-hidden': 'true' })])]);
  }
  function playedButton(item, ud) {
    if (item.IsFolder) return null;
    // gesehen: Häkchen in der Akzentfarbe (Klasse is-played), ungesehen: weißes Häkchen
    var b = el('button', { type: 'button', class: 'cardOverlayButton cardOverlayButton-hover paper-icon-button-light jdx-played-btn' + (ud.Played ? ' is-played' : ''),
      title: ud.Played ? 'Als ungesehen markieren' : 'Als gesehen markieren' }, [el('span', { class: 'material-icons cardOverlayButtonIcon', 'aria-hidden': 'true', text: 'check' })]);
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      var a = api(), uid = userId();
      if (!a || !uid) return;
      var done = ud.Played ? a.markUnplayed(uid, item.Id) : a.markPlayed(uid, item.Id, new Date());
      Promise.resolve(done).then(function () {
        ud.Played = !ud.Played;
        b.title = ud.Played ? 'Als ungesehen markieren' : 'Als gesehen markieren';
        b.classList.toggle('is-played', !!ud.Played);
        SUG.at = 0;
        var pic = b.closest('.cardScalable') && b.closest('.cardScalable').querySelector('.cardImageContainer'), mark = pic && pic.querySelector('.cardIndicators');
        if (mark && !ud.Played) mark.remove();
        else if (pic && !mark && ud.Played) pic.insertBefore(playedMark(), pic.firstChild);
        CONT.stale = true; CONT.at = 0;
        setTimeout(tick, 50);
      }).catch(function (err) { console.warn('[JellyDrax] Gesehen', err); });
    });
    return b;
  }
  function mediaCard(item, o) {
    o = o || {};
    var shape = o.shape === 'backdrop' ? 'backdrop' : 'portrait';
    var img = cardImage(item, shape);
    var ud = item.UserData || {};
    var pct = !item.IsFolder && ud.PlaybackPositionTicks > 0 ? ud.PlayedPercentage || 0 : 0;
    var play = el('button', { type: 'button', class: 'cardOverlayButton cardOverlayButton-hover paper-icon-button-light cardOverlayFab-primary', title: pct ? 'Fortsetzen' : 'Abspielen' }, [el('span', { class: 'material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover play_arrow', 'aria-hidden': 'true' })]);
    play.addEventListener('click', function (e) { e.stopPropagation(); playItem(item); });
    var title = item.Type === 'Episode' && item.SeriesName ? item.SeriesName : item.Name;
    var sub = cardSub(item);
    // data-id/-serverid/-type wie bei Jellyfins eigenen Karten: der Container (emby-itemscontainer)
    // öffnet damit beim Rechtsklick Jellyfins Kontextmenü (Abspielen, Gesehen, Metadaten bearbeiten …)
    var card = el('div', {
      class: 'card ' + (shape === 'backdrop' ? 'overflowBackdropCard' : 'overflowPortraitCard') + ' card-hoverable jdx-gcard', title: title,
      // zufällige Farbe aus dem Theme (--jdx-kt-0 … 5) für den Rand beim Hover
      'data-kt': String(Math.floor(Math.random() * 6)),
      'data-id': item.Id, 'data-serverid': item.ServerId || (api() && api().serverId && api().serverId()) || '',
      'data-type': item.Type, 'data-mediatype': item.MediaType || '', 'data-isfolder': String(!!item.IsFolder)
    }, [
      el('div', { class: 'cardBox cardBox-bottompadded' }, [
        el('div', { class: 'cardScalable' }, [
          el('div', { class: 'cardPadder ' + (shape === 'backdrop' ? 'cardPadder-overflowBackdrop' : 'cardPadder-overflowPortrait') }),
          el('div', { class: 'cardImageContainer coveredImage cardContent', style: img ? { backgroundImage: 'url("' + img + '")' } : null }, [
            // o.count: Zahl ungesehener Folgen (wie Jellyfins Zähler), sonst bei gesehenen Titeln ein Häkchen
            o.count > 0 ? el('div', { class: 'cardIndicators' }, [el('div', { class: 'countIndicator indicator', text: o.count > 99 ? '99+' : String(o.count) })]) :
              ud.Played ? playedMark() : null,
            pct > 0 && pct < 100 ? el('div', { class: 'innerCardFooter fullInnerCardFooter innerCardFooterClear' }, [
              el('div', { class: 'itemProgressBar' }, [el('div', { class: 'itemProgressBarForeground', style: { width: pct.toFixed(1) + '%' } })])]) : null
          ]),
          o.chip ? el('span', { class: 'jdx-card-chip', text: o.chip }) : null,
          el('div', { class: 'cardOverlayContainer' }, [play, playedButton(item, ud)])
        ]),
        el('div', { class: 'cardText cardTextCentered cardText-first' }, [el('bdi', { text: title })]),
        el('div', { class: 'cardText cardTextCentered cardText-secondary' }, [el('bdi', { text: sub || ' ' })])
      ])
    ]);
    card.addEventListener('click', function () { showDetails(item); });
    return card;
  }
  function genreCard(item) { return mediaCard(item, { shape: S.home.sections.genres.shape }); }

  // Pfeile zum Blättern einer Reihe
  // Am Anfang der Reihe ist „Zurück“ gesperrt (und per CSS unsichtbar), am Ende „Weiter“. Neu geprüft beim Scrollen,
  // bei neuen Karten und bei geänderter Größe der Reihe – nicht im Takt.
  function rowArrows(scroller) {
    var step = function (dir) { scroller.scrollBy({ left: dir * (isFade() ? scroller.clientWidth + FD_GAP : scroller.clientWidth * (scroller.classList.contains('jdx-fit') ? 1 : 0.85)), behavior: 'smooth' }); };
    var prev = el('button', { type: 'button', title: 'Zurück', onclick: function () { step(-1); } }, [icon('chevron_left')]);
    var next = el('button', { type: 'button', title: 'Weiter', onclick: function () { step(1); } }, [icon('chevron_right')]);
    var queued = false;
    var upd = function () {
      queued = false;
      var max = scroller.scrollWidth - scroller.clientWidth, x = scroller.scrollLeft;
      var back = max > 1 && x > 1, fwd = max > 1 && x < max - 1;
      if (prev.disabled === back) prev.disabled = !back;
      if (next.disabled === fwd) next.disabled = !fwd;
    };
    var later = function () { if (!queued) { queued = true; requestAnimationFrame(upd); } };
    scroller.addEventListener('scroll', later, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(later).observe(scroller);
    if (window.MutationObserver) new MutationObserver(later).observe(scroller, { childList: true, subtree: true });
    later();
    return el('div', { class: 'jdx-genre-arrows' }, [prev, next]);
  }
  // ---------------------------------------------------- Kachel-Zoom: Ursprung je Karte
  // Die Karte wächst von der Mitte aus. Würde sie dabei unter die Kopfleiste, aus dem Fenster oder über den Rand ihrer
  // Reihe ragen, wird der Ursprung stufenlos so weit zur Kante verschoben, dass sie gerade noch ganz sichtbar bleibt.
  // Zoomstufe aus dem CSS (--jdx-zoom), damit Rechnung und Darstellung nie auseinanderlaufen
  function zoomLevel(card) {
    var name = card && card.classList && card.classList.contains('jdx-kt-tile') ? '--jdx-zoom-tile' : '--jdx-zoom';
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || (name === '--jdx-zoom-tile' ? 1.18 : 1.32);
  }
  // Sichtbarer Bereich für die vergrößerte Karte: das Fenster ohne Kopfleiste, geschnitten mit jedem Vorfahren,
  // der seinen Inhalt beschneidet (z. B. die waagerecht scrollende Reihe mit overflow-y: hidden).
  function zoomBounds(card) {
    var t = 0;
    document.querySelectorAll('.MuiAppBar-root, .skinHeader').forEach(function (hd) {
      var b = hd.getBoundingClientRect(), p = getComputedStyle(hd).position;
      if ((p === 'fixed' || p === 'sticky') && b.height > 0 && b.top <= 0) t = Math.max(t, b.bottom);
    });
    var box = { l: 0, t: t, r: window.innerWidth, b: window.innerHeight };
    for (var n = card.parentElement; n && n !== document.body; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      var rb = n.getBoundingClientRect();
      box.l = Math.max(box.l, rb.left); box.r = Math.min(box.r, rb.right);
      box.t = Math.max(box.t, rb.top); box.b = Math.min(box.b, rb.bottom);
    }
    return box;
  }
  // Ursprung als Anteil (0 = Anfang, 1 = Ende): möglichst mittig, aber so weit zur Kante verschoben, dass die Karte
  // samt Rand im sichtbaren Bereich bleibt. Reicht der Platz auf keiner Seite, wird der Überstand gleich verteilt.
  function zoomOrigin(start, end, min, max, grow) {
    var m = 6;   // Platz für den farbigen Rand
    var lo = 1 - (max - m - end) / grow, hi = (start - min - m) / grow;
    var f = lo > hi ? (lo + hi) / 2 : Math.min(Math.max(0.5, lo), hi);
    return Math.min(Math.max(f, 0), 1);
  }
  document.addEventListener('pointerover', function (e) {
    if (document.documentElement.getAttribute('data-jdx-hover') !== 'ktzoom') return;
    var card = e.target && e.target.closest && e.target.closest('.card, .jdx-kt-tile');
    if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
    // Lage im Ruhezustand: aus der Mitte des (evtl. schon wachsenden) Rechtecks und der unvergrößerten Größe
    var r = card.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    if (!w || !h) return;
    var left = r.left + r.width / 2 - w / 2, top = r.top + r.height / 2 - h / 2, box = zoomBounds(card);
    var z = zoomLevel(card) - 1;
    if (z <= 0) return;
    var fx = zoomOrigin(left, left + w, box.l, box.r, w * z);
    var fy = zoomOrigin(top, top + h, box.t, box.b, h * z);
    var o = (fx * 100).toFixed(1) + '% ' + (fy * 100).toFixed(1) + '%';
    if (card.style.transformOrigin !== o) card.style.transformOrigin = o;
  }, true);

  // ---------------------------------------------------- Reihen mit gedrückter Maustaste wischen
  // Linke Maustaste gedrückt halten und ziehen: die Kartenreihe folgt der Maus direkt und läuft nach dem Loslassen mit
  // Schwung weiter (bremst ab wie beim Touchpad). Erst ab 6 px Bewegung wird gezogen, ein normaler Klick öffnet weiter
  // den Titel; nach dem Ziehen wird der folgende Klick verschluckt. Jellyfins Reihen (<emby-scroller>) scrollen je nach
  // Modus per Transform – dann über ihre eigene Schnittstelle.
  function dragRow(t) {
    var s = t.closest && t.closest('.emby-scroller');
    if (s && typeof s.scrollToPosition === 'function' && typeof s.getScrollPosition === 'function') return { el: s, jf: true };
    var n = s || (t.closest && t.closest('.itemsContainer'));
    while (n && n !== document.body) {
      var ox = getComputedStyle(n).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 1) return { el: n, jf: false };
      n = n.parentElement;
    }
    return null;
  }
  function rowPos(row) { return row.jf ? row.el.getScrollPosition() : row.el.scrollLeft; }
  function rowMax(row) {
    var el = row.el;
    if (!row.jf) return Math.max(0, el.scrollWidth - el.clientWidth);
    if (typeof el.getScrollSize === 'function') { var sz = el.getScrollSize(); if (sz > 0) return Math.max(0, sz - el.clientWidth); }
    var box = el.querySelector('.itemsContainer');
    return box ? Math.max(0, box.scrollWidth - el.clientWidth) : Infinity;
  }
  function rowSet(row, pos) {
    pos = Math.max(0, Math.min(rowMax(row), pos));
    if (row.jf) row.el.scrollToPosition(pos, true); else row.el.scrollLeft = pos;
    return pos;
  }
  var DRAG = null, FLING = null;
  // weiches Scrollen (für die Pfeile) beim Ziehen und beim Schwung ausschalten, sonst hinkt die Reihe der Maus hinterher
  function smoothOff(row) { if (!row.jf && row.el.style.scrollBehavior !== 'auto') { row.prevSb = row.el.style.scrollBehavior; row.el.style.scrollBehavior = 'auto'; } }
  function smoothOn(row) { if (!row.jf && row.prevSb !== undefined) { row.el.style.scrollBehavior = row.prevSb; delete row.prevSb; } }
  function stopFling() { if (FLING) { cancelAnimationFrame(FLING.raf); smoothOn(FLING.row); FLING = null; } }
  // Fade: eine Reihe bleibt nicht mitten in einer Karte stehen, sondern gleitet zur nächsten Karte (oder ans Ende)
  function settleRow(row) {
    if (!isFade() || !row.el.isConnected) return;
    var items = row.el.querySelector('.itemsContainer') || row.el, w = Infinity, count = 0;
    Array.prototype.forEach.call(items.children, function (c) { if (c.offsetWidth > 0 && c.classList.contains('card')) { count++; w = Math.min(w, parseFloat(getComputedStyle(c).width)); } });
    if (count < 2) return;
    var step = w + (parseFloat(getComputedStyle(items).columnGap) || 0), pos = rowPos(row), max = rowMax(row);
    var to = Math.min(max, Math.round(pos / step) * step);
    if (max - pos < Math.abs(to - pos)) to = max;
    to = Math.round(to);
    if (Math.abs(to - pos) < 2) return;
    if (row.jf) row.el.scrollToPosition(to, false);
    else row.el.scrollTo({ left: to, behavior: document.documentElement.classList.contains('jdx-reduce-motion') ? 'auto' : 'smooth' });
  }
  // auch nach Mausrad, Touchpad oder Touch
  document.addEventListener('scrollend', function (e) {
    var t = e.target;
    if (!DRAG && !FLING && isFade() && t && t.matches && t.matches('.emby-scroller')) settleRow({ el: t, jf: false });
  }, true);
  function startFling(row, v) {
    var pos = rowPos(row), last = performance.now();
    FLING = { row: row, raf: 0 };
    var step = function (now) {
      var dt = Math.min(48, now - last); last = now;
      pos -= v * dt;
      var set = rowSet(row, pos);
      v *= Math.pow(0.95, dt / 16);
      if (Math.abs(v) < 0.02 || set !== pos) { pos = set; stopFling(); settleRow(row); return; }
      FLING.raf = requestAnimationFrame(step);
    };
    FLING.raf = requestAnimationFrame(step);
  }
  document.addEventListener('pointerdown', function (e) {
    stopFling();
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    var t = e.target;
    if (!t || !t.closest || !t.closest('.card, .listItem') || t.closest('input, select, textarea, .jdx-genre-arrows, .emby-scrollbuttons')) return;
    var row = dragRow(t);
    if (!row) return;
    DRAG = { row: row, x: e.clientX, start: rowPos(row), moved: false, track: [[performance.now(), e.clientX]] };
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!DRAG) return;
    if (!(e.buttons & 1)) { DRAG = null; return; }
    var dx = e.clientX - DRAG.x, now = performance.now();
    DRAG.track.push([now, e.clientX]);
    while (DRAG.track.length > 2 && now - DRAG.track[0][0] > 100) DRAG.track.shift();
    if (!DRAG.moved) {
      if (Math.abs(dx) < 6) return;
      DRAG.moved = true;
      smoothOff(DRAG.row);
      document.documentElement.classList.add('jdx-dragging');
    }
    rowSet(DRAG.row, DRAG.start - dx);
    e.preventDefault();
  }, true);
  var endDrag = function () {
    if (!DRAG) return;
    var d = DRAG; DRAG = null;
    if (!d.moved) return;
    document.documentElement.classList.remove('jdx-dragging');
    // der Klick, der auf das Loslassen folgt, öffnet nicht den Titel
    var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', swallow, true);
    setTimeout(function () { document.removeEventListener('click', swallow, true); }, 0);
    // Schwung aus der Geschwindigkeit der letzten ~100 ms (px/ms); bei „Bewegung reduzieren“ keiner
    var tr = d.track, a = tr[0], z = tr[tr.length - 1], dt = z[0] - a[0];
    var v = dt > 0 && performance.now() - z[0] < 80 ? (z[1] - a[1]) / dt : 0;
    if (Math.abs(v) > 0.15 && !document.documentElement.classList.contains('jdx-reduce-motion')) startFling(d.row, v);
    else {
      smoothOn(d.row);
      // kurz danach: Jellyfins eigenes Ziehen setzt die Reihe beim Loslassen noch einmal auf die Stelle der Maus
      setTimeout(function () { if (!DRAG && !FLING) settleRow(d.row); }, 60);
    }
  };
  document.addEventListener('pointerup', endDrag, true);
  document.addEventListener('pointercancel', endDrag, true);
  document.addEventListener('wheel', stopFling, { capture: true, passive: true });
  document.addEventListener('keydown', stopFling, true);
  // Bilder und Links nicht als Datei ziehen, solange in einer Reihe gewischt wird
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.closest && e.target.closest('.emby-scroller .card, .itemsContainer .card')) e.preventDefault(); }, true);

  function cardRow(cards) {
    var box = itemsBox();
    box.textContent = '';
    cards.forEach(function (c) { box.appendChild(c); });
    return el('div', { class: 'jdx-genre-scroller emby-scroller' }, [box]);
  }

  // Kartencontainer als Jellyfin-Element (is="emby-itemscontainer"): Jellyfin rüstet ihn beim Einfügen
  // auf und übernimmt Rechtsklick-Menü und Tastaturbefehle wie bei seinen eigenen Rubriken.
  function itemsBox() {
    var box = el('div', { class: 'itemsContainer scrollSlider focuscontainer-x', 'data-multiselect': 'false' }, [el('div', { class: 'jdx-genre-placeholder' })]);
    box.setAttribute('is', 'emby-itemscontainer');
    return box;
  }
  // Rückfall, falls Jellyfin den Container nicht aufgerüstet hat: Rechtsklick öffnet die Detailseite
  document.addEventListener('contextmenu', function (e) {
    var card = e.target && e.target.closest && e.target.closest('.jdx-gcard');
    if (!card) return;
    var box = card.closest('.itemsContainer');
    if (box && typeof box.notifyRefreshNeeded === 'function') return; // Jellyfin übernimmt
    e.preventDefault();
    var id = card.getAttribute('data-id');
    if (id) showDetails({ Id: id, ServerId: card.getAttribute('data-serverid') });
  });

  function fillGenreRow(section, g) {
    var a = api(), uid = userId();
    if (!a || !uid || section._loaded) return;
    section._loaded = true;
    var q = {
      // mehr holen als gezeigt: was nach der Prüfung unten herausfällt, wird so ersetzt
      GenreIds: g.ids.join('|'), IncludeItemTypes: genreTypes(), Recursive: true, Limit: Math.min(100, S.genres.count * 3),
      Fields: 'PrimaryImageAspectRatio,ProductionYear,EndDate,Status,Genres,ProviderIds', ImageTypeLimit: 1, EnableImageTypes: 'Primary,Backdrop,Thumb', EnableUserData: true
    };
    if (S.genres.sort === 'latest') { q.SortBy = 'DateCreated'; q.SortOrder = 'Descending'; }
    else if (S.genres.sort === 'rating') { q.SortBy = 'CommunityRating,SortName'; q.SortOrder = 'Descending'; }
    else q.SortBy = 'Random';
    var key = [uid, g.key, q.GenreIds, q.IncludeItemTypes, S.genres.count, S.genres.sort].join('|');
    var paint = function (items) {
      var box = section.querySelector('.itemsContainer');
      box.textContent = '';
      items.forEach(function (it) { box.appendChild(genreCard(it)); });
    };
    var load = function () { return a.getItems(uid, q).then(function (r) {
      // Nur Titel, deren eigene Genre-Liste (Metadaten) das Genre der Rubrik enthält; jeder Titel nur einmal
      // (dieselbe Serie kann in mehreren Bibliotheken liegen)
      var seen = {};
      return (r && r.Items || []).filter(function (it) {
        if (!genreKeys(it.Genres)[g.key]) return false;
        var pid = it.ProviderIds || {};
        var id = it.Type + ':' + (pid.Tmdb || pid.Imdb || pid.Tvdb || (genreNorm(it.Name) + '|' + (it.ProductionYear || '')));
        if (seen[id]) return false;
        return (seen[id] = true);
      }).slice(0, S.genres.count).map(function (it) { delete it.ImageBlurHashes; return it; });
    }); };
    // Stand nachholen: gesehen, angefangen, neues Poster, gelöscht
    var sig = function (it) { var u = it.UserData || {}; return [it.Id, (it.ImageTags || {}).Primary, !!u.Played, u.UnplayedItemCount || 0, Math.round(u.PlayedPercentage || 0)].join('|'); };
    var check = function (m) {
      a.getItems(uid, { Ids: m.items.map(function (i) { return i.Id; }).join(','), Fields: q.Fields, ImageTypeLimit: 1, EnableImageTypes: q.EnableImageTypes, EnableUserData: true, EnableTotalRecordCount: false }).then(function (r) {
        var by = {};
        (r && r.Items || []).forEach(function (i) { delete i.ImageBlurHashes; by[i.Id] = i; });
        var now = m.items.map(function (i) { return by[i.Id]; }).filter(Boolean);
        if (!now.length || now.map(sig).join() === m.items.map(sig).join()) return;
        m.items = now;
        if (section.isConnected) paint(now);
      }).catch(function () { /* der gemerkte Stand bleibt stehen */ });
    };
    // Auswahl für den nächsten Start samt den ersten Postern holen
    var prepare = function (m) {
      setTimeout(function () {
        load().then(function (items) {
          if (!items.length) return;
          growSave(key, { items: items });
          quietLoad(items.slice(0, 14).map(function (it) { return cardImage(it, S.home.sections.genres.shape === 'backdrop' ? 'backdrop' : 'portrait'); }));
          // feste Reihenfolge (neu, bestbewertet): neue Titel gleich zeigen
          if (S.genres.sort !== 'random' && !mbSame(items, m.items)) { m.items = items; if (section.isConnected) paint(items); }
        }).catch(function () { /* beim nächsten Start wird normal geladen */ });
      }, 9000);
    };
    var mem = GROWS.mem[key], next = growStore()[key];
    if (growFresh(mem, 20 * 60 * 1000)) { paint(mem.items); check(mem); return; }
    if (growFresh(next, 14 * 864e5)) {
      mem = GROWS.mem[key] = { at: Date.now(), items: next.items };
      paint(mem.items); check(mem); prepare(mem);
      return;
    }
    load().then(function (items) {
      if (!items.length) { section.remove(); return; }
      mem = GROWS.mem[key] = { at: Date.now(), items: items };
      paint(items); prepare(mem);
    }).catch(function () { section.remove(); });
  }

  function genreSection(g) {
    var serverId = api() && api().serverId && api().serverId();
    var link = el('a', { class: 'sectionTitleTextButton', href: '#/list?genreId=' + encodeURIComponent(g.ids[0]) + '&serverId=' + encodeURIComponent(serverId || '') }, [
      el('h2', { class: 'sectionTitle sectionTitle-cards', text: g.label }), el('span', { class: 'material-icons chevron_right', 'aria-hidden': 'true' })]);
    var scroller = el('div', { class: 'jdx-genre-scroller emby-scroller' }, [itemsBox()]);
    var section = el('div', { class: 'verticalSection jdx-genre-section', 'data-genre': g.key }, [
      el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left' }, [link, rowArrows(scroller)]),
      scroller
    ]);
    return section;
  }

  var genreObserver = null;

  function renderGenres(tab) {
    var box = document.getElementById('jdx-genres');
    if (box) box.remove();
    var chosen = chosenGenres();
    if (!chosen.length) return;
    box = el('div', { id: 'jdx-genres', 'data-key': GENRES.key });
    chosen.forEach(function (g) { box.appendChild(genreSection(g)); });
    placeGenres(tab, box);
    // Inhalte erst laden, wenn eine Reihe in die Nähe des sichtbaren Bereichs kommt
    if (genreObserver) genreObserver.disconnect();
    genreObserver = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var g = chosen.filter(function (x) { return x.key === en.target.getAttribute('data-genre'); })[0];
        if (g) fillGenreRow(en.target, g);
        genreObserver.unobserve(en.target);
      });
    }, { rootMargin: '600px 0px' }) : null;
    box.querySelectorAll('.jdx-genre-section').forEach(function (sec) {
      if (genreObserver) genreObserver.observe(sec);
      else fillGenreRow(sec, chosen.filter(function (x) { return x.key === sec.getAttribute('data-genre'); })[0]);
    });
  }

  function placeGenres(tab, box) {
    var sections = tab.querySelector('.sections');
    if (S.genres.position === 'before' && sections) tab.insertBefore(box, sections);
    else tab.appendChild(box);
  }

  function refreshGenres(force) {
    var g = S.genres;
    var tab = homeTab();
    var existing = document.getElementById('jdx-genres');
    if (!g.enabled || !userId()) { if (existing) existing.remove(); return; }
    if (!tab) return;
    var key = [userId(), g.types].join('|');
    if (force || key !== GENRES.key) {
      if (GENRES.loading) return;
      GENRES.key = key;
      var old = growStore()['list|' + key];
      if (!force && growFresh(old, 14 * 864e5)) {
        // bekannte Genres sofort zeigen, den neuen Stand für den nächsten Start holen
        GENRES.list = old.list;
        setTimeout(function () { loadGenreList().then(function (list) { if (list.length) growSave('list|' + key, { list: list }); }).catch(function () { /* egal */ }); }, 8000);
        renderGenres(tab);
        return;
      }
      GENRES.loading = true;
      loadGenreList().then(function (list) { GENRES.list = list; if (list.length) growSave('list|' + key, { list: list }); }).catch(function () { GENRES.list = []; })
        .then(function () { GENRES.loading = false; var t = homeTab(); if (t) renderGenres(t); });
      return;
    }
    if (!GENRES.list) return;
    if (!existing || !tab.contains(existing)) renderGenres(tab);
    else {
      // Jellyfin baut seine Rubriken neu auf – Position bei Bedarf korrigieren
      var sections = tab.querySelector('.sections');
      var wantBefore = g.position === 'before';
      if (wantBefore && sections && existing.nextElementSibling !== sections) tab.insertBefore(existing, sections);
      if (!wantBefore && tab.lastElementChild !== existing) tab.appendChild(existing);
    }
  }

  // ======================================================== Top 10 der Woche
  // Wie bei Netflix: die zehn beliebtesten Filme und Serien, einmal pro Kalenderwoche berechnet und
  // dann bis zur nächsten Woche unverändert. Grundlage sind die Wiedergaben der letzten 7 Tage aller
  // Benutzer des Servers (für Administratoren; sonst nur die eigenen). Zu wenige? Dann ergänzen
  // Titel, die insgesamt am häufigsten gesehen wurden, und zuletzt gut bewertete neuere Titel.

  var TOP = { loading: false, key: '', items: null, el: null };
  var TOP_STORE = 'jellydrax-top10';

  function isoWeek(d) {
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y = t.getUTCFullYear();
    var w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
    return { year: y, week: w, key: y + '-W' + (w < 10 ? '0' : '') + w };
  }
  function topCacheRead() { try { return JSON.parse(localStorage.getItem(TOP_STORE) || 'null'); } catch (e) { return null; } }
  function topCacheWrite(v) { try { localStorage.setItem(TOP_STORE, JSON.stringify(v)); } catch (e) { /* ohne Speicher: jedes Mal neu */ } }

  // Rangliste je Typ: { Movie: [ids], Series: [ids] }
  function computeTop10(a, uid) {
    var cutoff = Date.now() - 7 * 86400000;
    var users = a.getUsers ? a.getUsers().then(function (list) {
      return (list || []).filter(function (u) { return !(u.Policy && u.Policy.IsDisabled); }).map(function (u) { return u.Id; });
    }).catch(function () { return [uid]; }) : Promise.resolve([uid]);
    return users.then(function (ids) {
      if (!ids.length) ids = [uid];
      return Promise.all(ids.map(function (id) {
        return a.getItems(id, {
          Recursive: true, IncludeItemTypes: 'Movie,Episode', SortBy: 'DatePlayed', SortOrder: 'Descending',
          Filters: 'IsPlayed', Limit: 400, EnableUserData: true, EnableImages: false, EnableTotalRecordCount: false
        }).then(function (r) { return (r && r.Items) || []; }).catch(function () { return []; });
      }));
    }).then(function (perUser) {
      var score = {};
      perUser.forEach(function (items) {
        var seen = {};
        items.forEach(function (it) {
          var series = it.Type === 'Episode', key = series ? it.SeriesId : it.Id;
          if (!key) return;
          var t = it.UserData && it.UserData.LastPlayedDate ? Date.parse(it.UserData.LastPlayedDate) : 0;
          var recent = t >= cutoff;
          var s = score[key] || (score[key] = { id: key, type: series ? 'Series' : 'Movie', week: 0, all: 0, last: 0 });
          if (!seen[key]) { seen[key] = 1; if (recent) s.week += 1; s.all += 1; }
          else if (recent && seen[key] < 5) { seen[key]++; s.week += 0.2; }   // weitere Folgen derselben Serie
          if (t > s.last) s.last = t;
        });
      });
      var ranked = Object.keys(score).map(function (k) { return score[k]; }).sort(function (x, y) {
        return (y.week - x.week) || (y.all - x.all) || (y.last - x.last);
      });
      var out = { Movie: [], Series: [] };
      ranked.forEach(function (s) { out[s.type].push(s.id); });
      // Zu wenige? Stufenweise auffüllen, bis jede Liste genug Titel hat: gut bewertete Titel der
      // letzten Jahre, dann gut bewertete insgesamt, zuletzt die neu hinzugefügten. (Serien haben oft
      // kein aktuelles Premierendatum oder keine Bewertung – ohne die weiteren Stufen blieb die
      // Serien-Liste leer.)
      var since = new Date(); since.setFullYear(since.getFullYear() - 4);
      var steps = [
        { SortBy: 'CommunityRating,DateCreated', MinPremiereDate: since.toISOString() },
        { SortBy: 'CommunityRating,DateCreated' },
        { SortBy: 'DateCreated' }
      ];
      function fill(type, i) {
        if (out[type].length >= 16 || i >= steps.length) return Promise.resolve();
        var q = { Recursive: true, IncludeItemTypes: type, SortOrder: 'Descending', Limit: 30, EnableImages: false, EnableTotalRecordCount: false };
        Object.keys(steps[i]).forEach(function (k) { q[k] = steps[i][k]; });
        return a.getItems(uid, q).then(function (r) {
          ((r && r.Items) || []).forEach(function (it) { if (out[type].indexOf(it.Id) < 0) out[type].push(it.Id); });
        }).catch(function () {}).then(function () { return fill(type, i + 1); });
      }
      return Promise.all([fill('Movie', 0), fill('Series', 0)]).then(function () { return out; });
    });
  }

  function loadTop10() {
    var a = api(), uid = userId(), wk = isoWeek(new Date()).key;
    var cache = topCacheRead();
    // v3: Listen aus 2.16 mit leerer Serien-Liste nicht weiterverwenden
    var lists = cache && cache.v === 3 && cache.week === wk && cache.user === uid && cache.Movie && cache.Series && cache.Series.length ? Promise.resolve(cache)
      : computeTop10(a, uid).then(function (out) {
        var c = { v: 3, week: wk, user: uid, Movie: out.Movie.slice(0, 24), Series: out.Series.slice(0, 24) };
        topCacheWrite(c);
        return c;
      });
    return lists.then(function (c) {
      var all = c.Movie.concat(c.Series);
      if (!all.length) return { Movie: [], Series: [] };
      return a.getItems(uid, {
        Ids: all.join(','), Fields: 'PrimaryImageAspectRatio,ProductionYear,EndDate,Status,Genres,OfficialRating',
        EnableImageTypes: 'Primary,Backdrop,Logo,Thumb', ImageTypeLimit: 1, EnableUserData: true
      }).then(function (r) {
        var byId = {};
        ((r && r.Items) || []).forEach(function (it) { byId[it.Id] = it; });
        var pick = function (ids) { return ids.map(function (id) { return byId[id]; }).filter(Boolean).slice(0, 10); };
        return { Movie: pick(c.Movie), Series: pick(c.Series) };
      });
    });
  }

  // Top 10 im Duo-Design: zwei Glas-Blöcke nebeneinander (Filme links, Serien rechts), je mit einer
  // vertikalen Rangliste. Rechts daneben das Poster des Titels unter der Maus, sonst von Platz 1.

  // Zwei Ebenen zum weichen Überblenden eines Bildes (neues Bild erst nach dem Laden einblenden)
  function crossfade(cls, host, onEmpty) {
    var layers = [el('div', { class: cls }), el('div', { class: cls })];
    var front = 0, shown;
    layers.forEach(function (l) { host.appendChild(l); });
    return function (url) {
      if (url === shown) return;
      shown = url;
      if (onEmpty) onEmpty(!url);
      if (!url) { layers.forEach(function (l) { l.classList.remove('is-on'); }); return; }
      var img = new Image();
      img.onload = img.onerror = function () {
        if (shown !== url) return;
        var next = layers[1 - front];
        next.style.backgroundImage = 'url("' + url + '")';
        next.classList.add('is-on');
        layers[front].classList.remove('is-on');
        front = 1 - front;
      };
      img.src = url;
    };
  }

  function topCard(items, type) {
    var wk = isoWeek(new Date());
    var card = el('div', { class: 'jdx-top-card', 'data-type': type });
    var poster = el('div', { class: 'jdx-top-poster', 'aria-hidden': 'true' });
    var showPoster = crossfade('jdx-top-poster-img', poster, function (empty) { poster.classList.toggle('is-empty', empty); });
    var rank = poster.appendChild(el('span', { class: 'jdx-top-poster-rank' }));
    var pics = items.map(function (it) { return cardImage(it, 'poster'); });
    var show = function (i) { showPoster(pics[i] || null); rank.textContent = String(i + 1); };
    var list = el('ol', { class: 'jdx-top-rank-list' });
    items.forEach(function (it, i) {
      var meta = [];
      if (it.ProductionYear) meta.push(el('span', { text: String(it.ProductionYear) }));
      if (it.CommunityRating) meta.push(el('span', { class: 'jdx-reco-star' }, [icon('star'), it.CommunityRating.toFixed(1)]));
      if (it.Genres && it.Genres.length) meta.push(el('span', { text: it.Genres[0] }));
      var play = el('button', { type: 'button', class: 'jdx-top-play', title: 'Abspielen' }, [icon('play_arrow')]);
      play.addEventListener('click', function (e) { e.stopPropagation(); playItem(it); });
      var li = el('li', { class: 'jdx-top-line', tabindex: '0', title: it.Name, 'data-id': it.Id, 'data-type': it.Type,
        'data-serverid': it.ServerId || (api() && api().serverId && api().serverId()) || '' }, [
        el('span', { class: 'jdx-top-line-rank', text: String(i + 1) }),
        el('strong', { class: 'jdx-top-line-title', text: it.Name }),
        meta.length ? el('span', { class: 'jdx-top-line-meta' }, meta) : null,
        play
      ]);

      li.addEventListener('mouseenter', function () { show(i); });
      li.addEventListener('focus', function () { show(i); });
      li.addEventListener('click', function () { showDetails(it); });
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter') showDetails(it); });
      list.appendChild(li);
    });
    // übrige Poster vorladen, sobald sie gebraucht werden könnten: beim Start hätten sichtbare Bilder sonst Konkurrenz von 20 großen
    var preload = function () {
      if (!pics) return;
      pics.forEach(function (u) { if (u) { var pre = new Image(); pre.fetchPriority = 'low'; pre.src = u; } });
      preload = function () {};
    };
    setTimeout(function () { preload(); }, 6000);
    card.addEventListener('mouseenter', function () { preload(); });
    card.addEventListener('mouseleave', function () { show(0); });
    card.appendChild(el('div', { class: 'jdx-top-card-body' }, [
      el('div', { class: 'jdx-top-card-head' }, [
        el('h2', { class: 'jdx-top-card-title', text: type === 'Movie' ? 'Top 10 Filme' : 'Top 10 Serien' }),
        el('span', { class: 'jdx-top-sub', text: 'KW ' + wk.week })
      ]),
      list,
      poster
    ]));
    show(0);
    return card;
  }

  // Design Kacheln, Darstellung „Posterreihen“: je Typ eine Reihe wie die übrigen Rubriken (senkrechte Überschrift, Pfeile,
  // Wischen, gewählter Hover), die Rangzahl als Farbfeld links unten auf dem Poster
  function topRow(items, type) {
    var wk = isoWeek(new Date());
    var cards = items.map(function (it, i) {
      var c = mediaCard(it, { shape: 'portrait' });
      c.querySelector('.cardScalable').appendChild(el('span', { class: 'jdx-top-rank-badge', text: String(i + 1), 'aria-hidden': 'true' }));
      return c;
    });
    var sc = cardRow(cards);
    return el('div', { class: 'verticalSection jdx-genre-section jdx-top-row', 'data-top': type }, [
      el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left' }, [
        el('h2', { class: 'sectionTitle sectionTitle-cards', text: type === 'Movie' ? 'Top 10 Filme' : 'Top 10 Serien' }),
        el('span', { class: 'jdx-top-sub', text: 'KW ' + wk.week }), rowArrows(sc)]),
      sc]);
  }
  function topLayout() { return THEMES[S.theme] && (THEMES[S.theme].kachel || THEMES[S.theme].fade) && S.top10.layout !== 'list' ? 'rows' : 'list'; }

  function refreshTop10() {
    var tab = homeTab(), uid = userId();
    var on = S.top10.enabled && (S.top10.movies || S.top10.series);
    if (!on || !uid || !api()) { if (TOP.el) TOP.el.remove(); TOP.el = null; TOP.key = ''; return; }
    if (!tab) return;
    var key = [uid, isoWeek(new Date()).key].join('|');
    if (key !== TOP.key) {
      if (TOP.loading) return;
      TOP.loading = true;
      TOP.key = key;
      loadTop10().then(function (r) { TOP.items = r; }).catch(function (e) { console.warn('[JellyDrax] Top 10', e); TOP.items = null; })
        .then(function () { TOP.loading = false; if (TOP.el) TOP.el.remove(); TOP.el = null; });
      return;
    }
    if (!TOP.items) return;
    var layout = topLayout();
    var want = (S.top10.movies ? 'M' : '') + (S.top10.series ? 'S' : '') + layout;
    if (TOP.el && TOP.el.getAttribute('data-show') !== want) { TOP.el.remove(); TOP.el = null; }
    if (!TOP.el) {
      var rows = layout === 'rows', build = rows ? topRow : topCard;
      TOP.el = el('div', { id: 'jdx-top10', class: rows ? 'jdx-top-rows' : 'jdx-top-duo', 'data-show': want });
      if (S.top10.movies && TOP.items.Movie.length) TOP.el.appendChild(build(TOP.items.Movie, 'Movie'));
      if (S.top10.series && TOP.items.Series.length) TOP.el.appendChild(build(TOP.items.Series, 'Series'));
      if (!TOP.el.children.length) TOP.el.classList.add('hide');
    }
    // unter Jellyfins Rubriken, über den Genre-Rubriken
    var sections = tab.querySelector('.sections'), genres = document.getElementById('jdx-genres');
    if (sections && sections.parentNode === tab) {
      if (sections.nextElementSibling !== TOP.el) tab.insertBefore(TOP.el, sections.nextSibling);
    } else if (genres && genres.parentNode === tab) {
      if (genres.previousElementSibling !== TOP.el) tab.insertBefore(TOP.el, genres);
    } else if (TOP.el.parentNode !== tab) tab.appendChild(TOP.el);
  }

  // ======================================================== Weiterschauen + Als Nächstes
  // Jellyfins zwei Rubriken „Weiterschauen“ und „Als Nächstes“ als ein gemeinsamer Block. Die Titel
  // lädt JellyDrax selbst; Jellyfins eigene Rubriken bleiben im Dokument, werden aber ausgeblendet.

  var CONT = { loading: false, key: '', data: null, el: null, at: 0, stale: false };
  var CONT_STYLES = [
    ['stacked', 'Zwei Reihen', 'Ein Block mit beiden Reihen untereinander'],
    ['tabs', 'Umschalter', 'Ein Block mit Umschalter „Weiterschauen | Als Nächstes“ und einer Reihe'],
    ['mixed', 'Gemischt', 'Eine Reihe: angefangene Titel zuerst, dann die nächsten Folgen']
  ];

  function contOn() { return !!S.home.continue.merge; }

  function loadContinue() {
    var a = api(), uid = userId();
    var common = { Limit: 16, Fields: 'PrimaryImageAspectRatio,ProductionYear', EnableImageTypes: 'Primary,Backdrop,Thumb', ImageTypeLimit: 1, EnableUserData: true, EnableTotalRecordCount: false };
    var resume = a.getJSON(a.getUrl('Users/' + uid + '/Items/Resume', Object.assign({ MediaTypes: 'Video', Recursive: true }, common)))
      .then(function (r) { return (r && r.Items) || []; }).catch(function () { return []; });
    var next = a.getNextUpEpisodes(Object.assign({ UserId: uid, EnableResumable: false }, common))
      .then(function (r) { return (r && r.Items) || []; }).catch(function () { return []; });
    return Promise.all([resume, next]).then(function (r) {
      // Folgen, die schon unter „Weiterschauen“ stehen, nicht noch einmal anbieten
      var have = {};
      r[0].forEach(function (it) { have[it.Id] = 1; if (it.SeriesId) have['s' + it.SeriesId] = 1; });
      return { resume: r[0], next: r[1].filter(function (it) { return !have[it.Id]; }), nextAll: r[1] };
    });
  }

  function contCards(list, chip) {
    var shape = S.home.continue.shape === 'portrait' ? 'portrait' : 'backdrop';
    return list.map(function (it) { return mediaCard(it, { shape: shape, chip: chip ? chip(it) : null }); });
  }

  function buildContinue() {
    var c = S.home.continue, d = CONT.data;
    var style = c.style || 'stacked';
    var sec = el('div', { id: 'jdx-continue', class: 'verticalSection jdx-genre-section jdx-cont', 'data-cont': style, 'data-jdx-kind': 'continue' });
    var resume = d.resume, next = style === 'mixed' ? d.next : d.nextAll;
    if (style === 'mixed') {
      var list = resume.concat(d.next.filter(function (it) { return !(it.SeriesId && resume.some(function (r) { return r.SeriesId === it.SeriesId; })); }));
      if (!list.length) return null;
      var scroller = cardRow(contCards(list, function (it) { return resume.indexOf(it) < 0 ? 'Nächste Folge' : null; }));
      sec.appendChild(el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left' }, [
        el('h2', { class: 'sectionTitle sectionTitle-cards', text: 'Weiterschauen' }), rowArrows(scroller)]));
      sec.appendChild(scroller);
    } else if (style === 'stacked') {
      if (!resume.length && !next.length) return null;
      [['Weiterschauen', resume], ['Als Nächstes', next]].forEach(function (part) {
        if (!part[1].length) return;
        var sc = cardRow(contCards(part[1]));
        sec.appendChild(el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left jdx-cont-sub' }, [
          el('h2', { class: 'sectionTitle sectionTitle-cards', text: part[0] }), el('span', { class: 'jdx-cont-count', text: String(part[1].length) }), rowArrows(sc)]));
        sec.appendChild(sc);
      });
    } else {
      if (!resume.length && !next.length) return null;
      var tab = c.tab === 'next' ? 'next' : 'resume';
      if (tab === 'resume' && !resume.length) tab = 'next';
      if (tab === 'next' && !next.length) tab = 'resume';
      var holder = el('div', { class: 'jdx-cont-holder' });
      var arrows = el('div', { class: 'jdx-cont-arrows' });
      var seg = el('div', { class: 'jdx-seg', role: 'tablist' });
      var show = function (which) {
        tab = which;
        holder.textContent = ''; arrows.textContent = '';
        var sc = cardRow(contCards(which === 'next' ? next : resume));
        holder.appendChild(sc); arrows.appendChild(rowArrows(sc));
        seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === which); b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === which)); });
      };
      [['resume', 'Weiterschauen', resume], ['next', 'Als Nächstes', next]].forEach(function (t) {
        var b = el('button', { type: 'button', role: 'tab', 'data-tab': t[0], disabled: !t[2].length }, [t[1], el('span', { class: 'jdx-seg-n', text: String(t[2].length) })]);
        b.addEventListener('click', function () { if (tab !== t[0]) { S.home.continue.tab = t[0]; save(); show(t[0]); } });
        seg.appendChild(b);
      });
      sec.appendChild(el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left' }, [seg, arrows]));
      sec.appendChild(holder);
      show(tab);
    }
    return sec;
  }

  function contKey() { var c = S.home.continue; return [c.style, c.shape].join('|'); }
  // Fingerabdruck der Daten (Titel, Fortschritt, gesehen): nur bei einer Änderung wird die Reihe neu gebaut
  function contSig(d) {
    if (!d) return '';
    var f = function (l) { return (l || []).map(function (it) { var u = it.UserData || {}; return it.Id + ':' + Math.round(u.PlayedPercentage || 0) + (u.Played ? 'p' : ''); }).join(','); };
    return f(d.resume) + '|' + f(d.nextAll);
  }
  // letzter Stand im Zwischenspeicher: beim Start steht „Weiterschauen“ sofort da, frische Daten folgen
  var CONT_CACHE = 'jdx-cont-cache';
  function contCacheRead(uid) {
    try { var c = JSON.parse(localStorage.getItem(CONT_CACHE) || 'null'); return c && c.uid === uid && Date.now() - c.at < 864e5 ? c.d : null; } catch (e) { return null; }
  }
  function contCacheWrite(uid, d) { try { localStorage.setItem(CONT_CACHE, JSON.stringify({ uid: uid, at: Date.now(), d: d })); } catch (e) { /* Speicher voll: ohne Zwischenspeicher */ } }

  function refreshContinue() {
    var tab = homeTab(), uid = userId();
    if (!contOn() || !uid || !api()) { if (CONT.el) CONT.el.remove(); CONT.el = null; CONT.key = ''; return; }
    if (!tab) return;
    if (!CONT.data && CONT.cacheUid !== uid) { CONT.cacheUid = uid; var cached = contCacheRead(uid); if (cached) { CONT.data = cached; CONT.sig = contSig(cached); } }
    // neu laden: anderer Benutzer, oder die Startseite wird wieder angezeigt (z. B. nach der Wiedergabe).
    // Bis die Daten da sind, bleibt der bisherige (oder zwischengespeicherte) Stand stehen.
    if ((uid !== CONT.key.split('#')[0] || (CONT.stale && Date.now() - CONT.at > 4000 && tabShown(tab))) && !CONT.loading) {
      CONT.loading = true; CONT.stale = false;
      loadContinue().then(function (d) {
        var sig = contSig(d);
        if (sig !== CONT.sig || !CONT.data) { if (CONT.el) CONT.el.remove(); CONT.el = null; }
        CONT.data = d; CONT.sig = sig; contCacheWrite(uid, d);
        document.documentElement.classList.toggle('jdx-cont-merge', contOn());
      }).catch(function (e) {
        console.warn('[JellyDrax] Weiterschauen', e); CONT.data = null; CONT.sig = '';
        if (CONT.el) CONT.el.remove(); CONT.el = null;
        // ohne eigene Daten bleiben Jellyfins Rubriken sichtbar
        document.documentElement.classList.remove('jdx-cont-merge');
      }).then(function () {
        CONT.loading = false; CONT.at = Date.now();
        if (!CONT.el) CONT.key = uid + '#';
        refreshContinue();
      });
      if (!CONT.data) return;
    }
    if (!CONT.data) return;
    var key = uid + '#' + contKey();
    if (CONT.el && CONT.key !== key) { CONT.el.remove(); CONT.el = null; }
    if (!CONT.el) { CONT.el = buildContinue() || el('div', { id: 'jdx-continue', class: 'hide' }); CONT.key = key; }
    // an die Stelle von Jellyfins „Weiterschauen“ (sonst „Als Nächstes“, sonst nach den Bibliotheken)
    var sections = tab.querySelector('.sections');
    if (!sections) return;
    var anchor = sections.querySelector('.verticalSection[data-jdx-kind="resume"]') || sections.querySelector('.verticalSection[data-jdx-kind="nextup"]');
    if (anchor) { if (anchor.previousElementSibling !== CONT.el) anchor.parentNode.insertBefore(CONT.el, anchor); }
    else if (CONT.el.parentNode !== sections) {
      var libs = sections.querySelector('.verticalSection[data-jdx-kind="libraries"]');
      sections.insertBefore(CONT.el, libs ? libs.nextSibling : sections.firstChild);
    }
    placeStats();
  }

  // Design Fade: Freie Plätze neben „Weiterschauen“ mit Vorschlägen füllen. „Nächster Teil“: der nächste ungesehene Film
  // einer Reihe (TMDb-Reihe des Films), die gerade läuft oder in den letzten 30 Tagen lief. „Für heute Abend“: ein gut
  // bewerteter, ungesehener Film, der jeden Tag wechselt. Die Karten zählen bei der Aufteilung der Startseite nicht mit
  // (.jdx-sug) und verschwinden, sobald eigene Titel den Platz brauchen.
  var SUG = { key: '', list: null, at: 0, loading: false }, SUG_STORE = 'jellydrax-suggest', SUG_MAX = 3;
  function sugKey() { return [userId(), today()].concat((CONT.data.resume || []).map(function (i) { return i.Id; })).join('|'); }
  function sugPick(movies, resume, uid) {
    var by = {}, sets = {}, busy = {}, used = {}, taken = {}, out = [];
    var date = function (m) { return Date.parse(m.PremiereDate || '') || (m.ProductionYear ? Date.UTC(m.ProductionYear, 0, 1) : 0); };
    var setOf = function (m) { return (m.ProviderIds || {}).TmdbCollection || ''; };
    var open = function (m) { var u = m.UserData || {}; return !u.Played && !(u.PlaybackPositionTicks > 0) && !busy[m.Id]; };
    resume.forEach(function (i) { busy[i.Id] = 1; });
    movies.forEach(function (m) { by[m.Id] = m; if (setOf(m)) (sets[setOf(m)] = sets[setOf(m)] || []).push(m); });
    Object.keys(sets).forEach(function (k) { sets[k].sort(function (x, y) { return date(x) - date(y); }); });
    var last = function (m) { return Date.parse((m.UserData || {}).LastPlayedDate || '') || 0; };
    // zuerst die angefangenen Filme, dann die zuletzt gesehenen
    resume.map(function (i) { return by[i.Id]; }).filter(Boolean).concat(movies.filter(function (m) { return m.UserData && m.UserData.Played && Date.now() - last(m) < 30 * 864e5; }).sort(function (x, y) { return last(y) - last(x); })).forEach(function (m) {
      var k = setOf(m);
      if (!k || used[k] || out.length >= 2) return;
      used[k] = 1;
      var part = sets[k].slice(sets[k].indexOf(m) + 1).filter(open)[0];
      if (part) { taken[part.Id] = 1; out.push({ id: part.Id, chip: 'Nächster Teil' }); }
    });
    // keine Fortsetzung vorschlagen, deren Vorgänger noch offen ist
    var pool = movies.filter(function (m) {
      if (!open(m) || taken[m.Id]) return false;
      var l = sets[setOf(m)] || [];
      return !l.slice(0, Math.max(0, l.indexOf(m))).some(function (x) { return !(x.UserData || {}).Played; });
    });
    var good = pool.filter(function (m) { return m.CommunityRating >= 7; });
    if (good.length >= 5) pool = good;
    pool.sort(function (x, y) { return x.Id < y.Id ? -1 : 1; });
    for (var n = 0; pool.length && out.length < SUG_MAX; n++) out.push({ id: pool.splice(hashStr(uid + today() + n) % pool.length, 1)[0].Id, chip: 'Für heute Abend' });
    return out;
  }
  function loadSuggest() {
    var a = api(), uid = userId(), key = sugKey();
    SUG.loading = true;
    a.getItems(uid, { IncludeItemTypes: 'Movie', Recursive: true, CollapseBoxSetItems: false, Fields: 'ProviderIds,PremiereDate', EnableImages: false, EnableUserData: true, EnableTotalRecordCount: false, IsMissing: false, Limit: 5000 }).then(function (r) {
      var picks = sugPick((r && r.Items) || [], CONT.data.resume || [], uid);
      if (!picks.length) return [];
      return a.getItems(uid, { Ids: picks.map(function (p) { return p.id; }).join(','), CollapseBoxSetItems: false, Fields: 'PrimaryImageAspectRatio,ProductionYear', EnableImageTypes: 'Primary,Backdrop,Thumb', ImageTypeLimit: 1, EnableUserData: true }).then(function (q) {
        return picks.map(function (p) {
          var it = (q && q.Items || []).filter(function (x) { return x.Id === p.id; })[0];
          if (it) delete it.ImageBlurHashes;
          return it && { it: it, chip: p.chip };
        }).filter(Boolean);
      });
    }).then(function (list) {
      SUG.list = list; SUG.key = key;
      try { localStorage.setItem(SUG_STORE, JSON.stringify({ key: key, list: list })); } catch (e) { /* ohne Speicher */ }
    }).catch(function (e) { console.warn('[JellyDrax] Vorschläge', e); }).then(function () { SUG.at = Date.now(); SUG.loading = false; contSuggest(); });
  }
  function contSuggest() {
    var sc = CONT.el && CONT.el.isConnected && CONT.el.querySelector('.emby-scroller'), box = sc && sc.querySelector('.itemsContainer');
    if (!box || !CONT.data) return;
    var own = box.querySelectorAll('.card:not(.jdx-sug)'), free = 0;
    if (isFade() && S.home.continue.suggest && own.length && own[0].offsetWidth) {
      var cs = getComputedStyle(sc), gap = parseFloat(getComputedStyle(box).columnGap) || FD_GAP;
      var width = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      // die schmalste Karte: eine gerade aufgeklappte wäre breiter
      var card = Math.min.apply(null, Array.prototype.map.call(own, function (c) { return c.offsetWidth; }));
      free = Math.min(SUG_MAX, Math.floor((width + gap + 2) / (card + gap)) - own.length);
    }
    // auch ohne freien Platz laden: Mit Vorschlägen darf die Reihe breiter werden (fadeHome)
    if (free > 0 || (isFade() && S.home.continue.suggest && own.length < 6)) {
      var key = sugKey();
      if (SUG.key !== key && !SUG.loading) {
        try { var st = JSON.parse(localStorage.getItem(SUG_STORE) || 'null'); if (st && st.key === key) { SUG.key = key; SUG.list = st.list; } } catch (e) { /* neu laden */ }
      }
      if ((SUG.key !== key || Date.now() - SUG.at > 10 * 60 * 1000) && !SUG.loading && Date.now() - (SUG.tried || 0) > 5000) { SUG.tried = Date.now(); loadSuggest(); }
      if (SUG.key !== key) free = 0;
    }
    var list = free > 0 ? (SUG.list || []).slice(0, free) : [];
    var sig = list.map(function (s) { return s.it.Id + s.chip + !!(s.it.UserData || {}).Played; }).join('|');
    var old = box.querySelectorAll('.jdx-sug');
    if ((box._sug || '') === sig && old.length === list.length) return;
    old.forEach(function (c) { c.remove(); });
    box._sug = sig;
    list.forEach(function (s) {
      var c = mediaCard(s.it, { shape: S.home.continue.shape === 'portrait' ? 'portrait' : 'backdrop', chip: s.chip });
      c.classList.add('jdx-sug');
      box.appendChild(c);
    });
  }

  // ======================================================== Statistik der Woche
  // Stunden, Genres und Tage in Folge des angemeldeten Benutzers. Drei Quellen:
  // 1. gemessen: JellyDrax zählt die tatsächlich abgespielte Zeit (ohne Pausen und Spulen). Jedes Gerät legt seine
  //    Zeiten in den Anzeige-Einstellungen des Benutzers auf dem Server ab (eigener Bereich „jellydrax“), damit alle
  //    Geräte desselben Kontos zusammenzählen.
  // 2. Protokoll des Servers: Beginn und Ende jeder Wiedergabe in allen anderen Apps (statsLog). Von Hand als gesehen
  //    Markiertes steht dort nicht. Ist das Plugin „Playback Reporting“ installiert, kommt die Dauer von dort, denn nur
  //    es zieht auch in anderen Apps die Pausen ab (statsReport). Lesen dürfen beides nur Administratoren.
  // 3. geschätzt, wenn es kein Protokoll gibt: Jellyfins „zuletzt abgespielt“ und die Stelle im Film bzw. die Laufzeit.
  var STATS = { el: null, uid: '', rec: null, others: [], data: null, sig: '', at: 0, stale: false, loading: false, syncing: null, items: {}, series: {}, noLog: '', noRep: '' };
  var STATS_DOC = 'jellydrax-watch', STATS_CLIENT = 'jellydrax', STATS_CACHE = 'jellydrax-stats';
  var STATS_KEEP = 15, STATS_SEEN = 400;   // Tage mit Einzelwerten / Tage für „in Folge“
  var STATS_TYPES = { Movie: 1, Episode: 1, Video: 1, MusicVideo: 1 };

  function dayKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayShift(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function weekStart() { var n = new Date(); return dayShift(n, -((n.getDay() + 6) % 7)); }

  // Aufzeichnung dieses Geräts: { d: { Tag: { Titel-ID: Sekunden } }, s: [Tage mit Wiedergabe], p: [[Beginn, Ende, Titel-ID]] }.
  // p (Zeiten in Sekunden): gemessene Wiedergaben, damit sie aus dem Protokoll des Servers nicht noch einmal zählen
  function statsClean(r) {
    var ok = r && typeof r === 'object', out = { d: ok && r.d && typeof r.d === 'object' ? r.d : {}, s: ok && Array.isArray(r.s) ? r.s : [], p: ok && Array.isArray(r.p) ? r.p : [] };
    var min = dayKey(dayShift(new Date(), -STATS_KEEP));
    Object.keys(out.d).forEach(function (k) { if (k < min || !out.d[k] || typeof out.d[k] !== 'object') delete out.d[k]; });
    var old = dayShift(new Date(), -STATS_KEEP).getTime() / 1000;
    out.p = out.p.filter(function (x) { return Array.isArray(x) && x[0] > old && x[1] >= x[0] && x[2]; }).slice(-200);
    out.s = out.s.filter(function (x, i, l) { return typeof x === 'string' && l.indexOf(x) === i; }).sort().slice(-STATS_SEEN);
    return out;
  }
  function statsParse(t) { try { return statsClean(JSON.parse(t)); } catch (e) { return statsClean(null); } }
  function statsRec(uid) {
    if (STATS.uid !== uid) {
      STATS.uid = uid; STATS.others = []; STATS.data = null; STATS.sig = ''; STATS.at = 0; STATS.stale = true;
      var raw = null;
      try { raw = localStorage.getItem(STATS_DOC + '-' + uid); } catch (e) { /* ohne Speicher */ }
      STATS.rec = statsParse(raw);
      try {
        var c = JSON.parse(localStorage.getItem(STATS_CACHE) || 'null');
        if (c && c.uid === uid && c.week === dayKey(weekStart())) STATS.data = c.r;
      } catch (e) { /* ohne Zwischenspeicher */ }
    }
    return STATS.rec;
  }
  function statsStore() { try { localStorage.setItem(STATS_DOC + '-' + STATS.uid, JSON.stringify(STATS.rec)); } catch (e) { /* Speicher voll: Abgleich mit dem Server läuft weiter */ } }
  function statsAdd(uid, id, sec, begin) {
    var rec = statsRec(uid), k = dayKey(new Date()), day = rec.d[k] || (rec.d[k] = {});
    day[id] = Math.round(((day[id] || 0) + sec) * 10) / 10;
    var sum = Object.keys(day).reduce(function (n, x) { return n + day[x]; }, 0);
    if (sum >= 60 && rec.s.indexOf(k) < 0) rec.s.push(k);
    var at = Math.round(begin / 1000), end = Math.round(Date.now() / 1000), play = rec.p.filter(function (x) { return x[0] === at && x[2] === id; })[0];
    if (play) play[1] = end; else rec.p.push([at, end, id]);
    statsStore();
  }

  // Abgleich mit dem Server: Werte der anderen Geräte lesen, die eigenen ablegen. Jedes Gerät schreibt nur seinen
  // Eintrag. Überschreiben sich zwei Geräte doch einmal, trägt das andere seinen beim nächsten Abgleich wieder ein.
  function statsDevice() { var id = String(api().deviceId()); return 'w-' + hashStr(id).toString(36) + hashStr(id.split('').reverse().join('')).toString(36); }
  function statsSync(uid) {
    var a = api();
    if (!a || !a.getDisplayPreferences || !a.updateDisplayPreferences) return Promise.resolve();
    if (STATS.syncing) return STATS.syncing;
    statsRec(uid);
    STATS.syncing = a.getDisplayPreferences(STATS_DOC, uid, STATS_CLIENT).then(function (p) {
      if (!p || STATS.uid !== uid) return null;
      var prefs = p.CustomPrefs || (p.CustomPrefs = {}), own = statsDevice(), rec = STATS.rec;
      STATS.others = Object.keys(prefs).filter(function (k) { return /^w-/.test(k) && k !== own; }).map(function (k) { return statsParse(prefs[k]); });
      // eigener Stand auf dem Server (z. B. nach gelöschten App-Daten): je Titel gilt der höhere Wert
      var srv = statsParse(prefs[own] || 'null');
      Object.keys(srv.d).forEach(function (k) {
        var day = rec.d[k] || (rec.d[k] = {});
        Object.keys(srv.d[k]).forEach(function (id) { day[id] = Math.max(day[id] || 0, +srv.d[k][id] || 0); });
      });
      rec.s = rec.s.concat(srv.s);
      srv.p.forEach(function (x) { if (!rec.p.some(function (y) { return y[0] === x[0] && y[2] === x[2]; })) rec.p.push(x); });
      STATS.rec = statsClean(rec);
      statsStore();
      var text = JSON.stringify(STATS.rec);
      if (prefs[own] === text) return null;
      prefs[own] = text;
      return a.updateDisplayPreferences(STATS_DOC, p, uid, STATS_CLIENT);
    }).catch(function (e) { console.warn('[JellyDrax] Statistik: Abgleich', e); }).then(function () { STATS.syncing = null; });
    return STATS.syncing;
  }

  // Messung im Player. Gezählt wird die Zeit zwischen zwei Fortschrittsmeldungen des Videos, solange es wirklich läuft.
  // Welcher Titel läuft, sagt die eigene Sitzung auf dem Server; nach einem Folgenwechsel kann sie kurz den alten
  // nennen, deshalb wird nach 30 s noch einmal gefragt und erst dann (oder am Ende) verbucht.
  var WATCH = { v: null, begin: 0, src: '', uid: null, id: null, sure: false, last: 0, pos: 0, pend: 0, played: 0, asked: 0, busy: false, saved: 0 };
  function watchReset(v, src) {
    WATCH = { v: v, src: src, begin: Date.now(), uid: v ? userId() : null, id: null, sure: false, last: 0, pos: 0, pend: 0, played: 0, asked: 0, busy: false, saved: 0 };
  }
  function watchFlush() {
    var w = WATCH;
    if (w.id && w.id !== '-' && w.uid && w.pend >= 1) statsAdd(w.uid, w.id, w.pend, w.begin);
    if (w.id) w.pend = 0;
    w.saved = w.played;
  }
  function watchEnd() {
    var w = WATCH;
    if (!w.v) return;
    watchFlush();
    watchReset(null, '');
    STATS.stale = true;
    if (w.uid && w.id && w.id !== '-' && w.uid === userId()) statsSync(w.uid);
  }
  function watchAsk() {
    var a = api(), w = WATCH;
    if (w.busy || !a || !a.getSessions) return;
    w.busy = true; w.asked = w.played;
    var dev = a.deviceId();
    a.getSessions({ deviceId: dev }).then(function (list) {
      var own = (list || []).filter(function (x) { return x.DeviceId === dev && x.NowPlayingItem; })[0], cur = own && own.NowPlayingItem;
      if (!cur) return;
      w.sure = w.played >= 30;
      w.id = STATS_TYPES[cur.Type] ? cur.Id : '-';
    }).catch(function () { /* beim nächsten Mal */ }).then(function () { w.busy = false; });
  }
  function watchTime(e) {
    var v = e.target;
    if (!S.stats.enabled || !v || !v.classList || !v.classList.contains('htmlvideoplayer')) return;
    var src = v.currentSrc || v.src || '';
    if (v !== WATCH.v || src !== WATCH.src) { watchEnd(); watchReset(v, src); }
    var w = WATCH, now = performance.now(), dt = (now - w.last) / 1000, adv = v.currentTime - w.pos, first = !w.last;
    w.last = now; w.pos = v.currentTime;
    // Pause, Spulen (Sprung größer als die vergangene Zeit) und Aussetzer zählen nicht
    if (first || v.paused || v.seeking || adv <= 0 || dt > 5 || adv > dt * Math.max(1, v.playbackRate || 1) + 1.5) return;
    w.pend += dt; w.played += dt;
    if (!w.id ? w.played >= 5 && (!w.asked || w.played - w.asked >= 5) : !w.sure && w.played >= 30 && w.played - w.asked >= 5) watchAsk();
    if (w.sure && w.played - w.saved >= 15) watchFlush();
  }
  document.addEventListener('timeupdate', watchTime, true);   // Medien-Ereignisse steigen nicht auf, Capture fängt sie
  document.addEventListener('ended', function (e) { if (e.target === WATCH.v) watchEnd(); }, true);
  window.addEventListener('pagehide', watchFlush);

  // Schätzung aus Jellyfins Daten: [{ id, sid, t, sec }] der zuletzt abgespielten Titel
  function statsEstimate(uid) {
    var a = api();
    var q = function (filter, limit) {
      return a.getItems(uid, { Recursive: true, IncludeItemTypes: 'Movie,Episode', SortBy: 'DatePlayed', SortOrder: 'Descending', Filters: filter,
        Limit: limit, Fields: 'Genres', EnableUserData: true, EnableImages: false, EnableTotalRecordCount: false }).then(function (r) { return (r && r.Items) || []; });
    };
    return Promise.all([q('IsPlayed', 400), q('IsResumable', 100)]).then(function (r) {
      var seen = {}, now = Date.now(), from = weekStart().getTime(), list = [];
      r[1].concat(r[0]).forEach(function (it) {
        var u = it.UserData || {}, t = Date.parse(u.LastPlayedDate || '');
        STATS.items[it.Id] = { g: it.Genres || [], s: it.SeriesId || '' };
        if (seen[it.Id] || !t || t > now) return;
        seen[it.Id] = 1;
        // t ist das Ende: der Server setzt die Zeit während der Wiedergabe laufend neu. Vor Montag Geschautes zählt nicht mit
        list.push({ id: it.Id, t: t, sec: Math.min((u.PlaybackPositionTicks > 0 ? u.PlaybackPositionTicks : it.RunTimeTicks || 0) / 1e7, Math.max(0, t - from) / 1000) });
      });
      // Von Hand als gesehen markierte Staffeln tragen alle fast denselben Zeitpunkt: ab drei Titeln im Abstand von
      // unter einer Minute zählt keiner, bei zweien nur der letzte (der erste wurde sofort weitergeschaltet)
      list.sort(function (x, y) { return x.t - y.t; });
      var out = [], group = [];
      list.forEach(function (x, i) {
        group.push(x);
        if (i + 1 < list.length && list[i + 1].t - x.t < 60000) return;
        if (group.length < 3) out.push(x);
        group = [];
      });
      return out;
    });
  }
  // Wiedergaben aus dem Plugin „Playback Reporting“: [{ id, at, sec }], Dauer ohne Pausen. Leer: nicht installiert oder nicht
  // lesbar. Die Abfrage liest nur. Das Plugin trägt eine Wiedergabe 20 Sekunden nach dem Beginn ein, und zwar in der
  // Zeitzone des Servers; SQLite rechnet sie um ('utc')
  function statsReport(uid) {
    var a = api(), id = String(uid).replace(/-/g, '').toLowerCase();
    if (STATS.noRep === uid || !a.ajax || !/^[0-9a-f]{32}$/.test(id)) return Promise.resolve([]);
    var sql = "SELECT ItemId, strftime('%s', DateCreated, 'utc'), PlayDuration FROM PlaybackActivity WHERE UserId = '" + id +
      "' AND ItemType IN ('Movie', 'Episode', 'Video', 'MusicVideo') AND DateCreated >= '" + dayKey(dayShift(weekStart(), -2)) + "' ORDER BY DateCreated";
    return a.ajax({ type: 'POST', url: a.getUrl('user_usage_stats/submit_custom_query'), data: JSON.stringify({ CustomQueryString: sql, ReplaceUserId: false }), contentType: 'application/json', dataType: 'json' }).then(function (r) {
      return (r && r.results || []).map(function (x) { return { id: String(x[0]).replace(/-/g, '').toLowerCase(), at: (+x[1] - 20) * 1000, sec: +x[2] || 0 }; })
        .filter(function (x) { return x.at > 0 && x.sec > 0; });
    }).catch(function (e) { if (e && (e.status === 401 || e.status === 403 || e.status === 404)) STATS.noRep = uid; return []; });
  }
  // Wiedergaben seit Montag: [{ id, at, a, b, sec }], Beginn und Ende in Millisekunden. Beginn und Ende stehen im Protokoll des
  // Servers, die Dauer kommt nach Möglichkeit aus dem Plugin. null: beides nicht lesbar oder leer, dann wird geschätzt
  function statsLog(uid) { return statsReport(uid).then(function (rows) { return statsPlays(uid, rows); }); }
  function statsPlays(uid, rows) {
    var a = api(), from = weekStart().getTime();
    // nur das Plugin, kein Protokoll
    var onlyRows = function () {
      var list = rows.map(function (x) { return { id: x.id, at: x.at, a: Math.max(x.at, from), b: x.at + x.sec * 1000 }; }).filter(function (x) { return x.b > x.a; });
      list.forEach(function (x) { x.sec = (x.b - x.a) / 1000; });
      return list.length ? list : null;
    };
    if (STATS.noLog === uid) return Promise.resolve(onlyRows());
    // einen Tag früher beginnen, damit eine Wiedergabe über Mitternacht zum Montag ihren Beginn hat
    return a.getJSON(a.getUrl('System/ActivityLog/Entries', { minDate: new Date(from - 864e5).toISOString(), hasUserId: true, limit: 3000 })).then(function (r) {
      var plain = function (v) { return String(v || '').replace(/-/g, '').toLowerCase(); }, me = plain(uid);
      var ev = (r && r.Items || []).filter(function (x) { return /^VideoPlayback(Stopped)?$/.test(x.Type) && x.ItemId && plain(x.UserId) === me; })
        .map(function (x) { return { id: plain(x.ItemId), t: Date.parse(x.Date), stop: x.Type === 'VideoPlaybackStopped' }; })
        .sort(function (x, y) { return x.t - y.t; });
      if (!ev.length) return onlyRows();
      var ids = ev.map(function (e) { return e.id; }).filter(function (x, i, l) { return l.indexOf(x) === i; }), parts = [], info = {};
      for (var i = 0; i < ids.length; i += 50) parts.push(ids.slice(i, i + 50));
      return Promise.all(parts.map(function (p) {
        return a.getItems(uid, { Ids: p.join(','), Fields: 'Genres', EnableUserData: true, EnableImages: false, EnableTotalRecordCount: false });
      })).then(function (rs) {
        rs.forEach(function (q) { (q && q.Items || []).forEach(function (it) {
          if (!STATS_TYPES[it.Type]) return;
          info[it.Id] = { run: (it.RunTimeTicks || 0) / 1e7, u: it.UserData || {} };
          STATS.items[it.Id] = { g: it.Genres || [], s: it.SeriesId || '' };
        }); });
        var out = [], sum = {}, exact = {};
        // jede Zeile des Plugins zum zeitlich nächsten Start desselben Titels: ein abgebrochener erster Versuch hat keine eigene Zeile
        rows.forEach(function (x) {
          var best = ev.filter(function (e) { return !e.stop && !e.row && e.id === x.id && Math.abs(e.t - x.at) < 60000; })
            .sort(function (p, q) { return Math.abs(p.t - x.at) - Math.abs(q.t - x.at); })[0];
          if (best) best.row = x;
        });
        ev.forEach(function (e, i) {
          var it = info[e.id], end = 0;
          if (e.stop || !it) return;
          var same = ev.slice(i + 1).filter(function (x) { return x.id === e.id; })[0];
          if (same && same.stop) end = same.t;
          else {
            // Ende nicht gemeldet (App abgestürzt oder Film läuft noch): bis zur nächsten Wiedergabe, sonst bis zur letzten Meldung des Titels
            var next = ev.slice(i + 1).filter(function (x) { return !x.stop; })[0], last = Date.parse(it.u.LastPlayedDate || '') || 0;
            end = Math.min(next ? next.t : Infinity, same ? same.t : last);
          }
          var row = e.row, b = Math.min(end, Date.now()), a0 = Math.max(e.t, from);
          if (row) b = Math.max(b, e.t + row.sec * 1000);
          if (!(b > a0)) return;
          if (row) {
            var part = row.sec * (b - a0) / (b - e.t);
            out.push({ id: e.id, at: e.t, a: a0, b: b, sec: part, exact: true });
            exact[e.id] = (exact[e.id] || 0) + part;
            return;
          }
          // Pausen stehen nicht im Protokoll: länger als der Titel zählt eine Wiedergabe nie
          var sec = Math.min((b - a0) / 1000, it.run || Infinity);
          out.push({ id: e.id, at: e.t, a: a0, b: b, sec: sec });
          sum[e.id] = (sum[e.id] || 0) + sec;
        });
        // und bei einem angefangenen Titel zusammen nicht mehr als bis zu der Stelle, an der er steht
        out.forEach(function (x) {
          var u = info[x.id].u, pos = !u.Played && u.PlaybackPositionTicks > 0 ? u.PlaybackPositionTicks / 1e7 : 0;
          var rest = Math.max(0, pos - (exact[x.id] || 0));
          if (pos && !x.exact && sum[x.id] > rest) x.sec *= rest / sum[x.id];
        });
        return out;
      });
    }).catch(function (e) { if (e && (e.status === 401 || e.status === 403)) STATS.noLog = uid; return onlyRows(); });
  }
  // Genres zu Titeln nachladen, bei Folgen die der Serie
  function statsGenres(uid, ids) {
    var a = api();
    var fetchIds = function (list) {
      var parts = [];
      for (var i = 0; i < list.length; i += 50) parts.push(list.slice(i, i + 50));
      return Promise.all(parts.map(function (p) {
        return a.getItems(uid, { Ids: p.join(','), Fields: 'Genres', EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false })
          .then(function (r) { return (r && r.Items) || []; });
      })).then(function (r) { return [].concat.apply([], r); });
    };
    return fetchIds(ids.filter(function (id) { return !STATS.items[id]; })).then(function (items) {
      items.forEach(function (it) { STATS.items[it.Id] = { g: it.Genres || [], s: it.SeriesId || '' }; });
      var need = {};
      ids.forEach(function (id) { var it = STATS.items[id]; if (it && it.s && !STATS.series[it.s]) need[it.s] = 1; });
      return fetchIds(Object.keys(need));
    }).then(function (series) { series.forEach(function (it) { STATS.series[it.Id] = it.Genres || []; }); });
  }
  // Anteile als ganze Prozent, zusammen immer 100 (die größten Reste werden aufgerundet)
  function percentages(vals) {
    var sum = vals.reduce(function (n, v) { return n + v; }, 0);
    if (!sum) return vals.map(function () { return 0; });
    var raw = vals.map(function (v) { return v / sum * 100; }), out = raw.map(Math.floor);
    var rest = 100 - out.reduce(function (n, v) { return n + v; }, 0);
    raw.map(function (v, i) { return [v - out[i], i]; }).sort(function (x, y) { return y[0] - x[0]; }).slice(0, rest).forEach(function (x) { out[x[1]]++; });
    return out;
  }
  function statsStreak(days) {
    var have = {}, d = new Date(), n = 0;
    days.forEach(function (k) { have[k] = 1; });
    if (!have[dayKey(d)]) d = dayShift(d, -1);   // heute noch nichts geschaut: die Folge bis gestern gilt weiter
    while (have[dayKey(d)]) { n++; d = dayShift(d, -1); }
    return n;
  }
  function loadStats(uid) {
    return statsSync(uid).then(function () { return Promise.all([statsEstimate(uid), statsLog(uid)]); }).then(function (res) {
      if (STATS.uid !== uid) return null;
      var est = res[0], log = res[1], from = weekStart(), rec = STATS.rec, seenN = rec.s.length, all = [rec].concat(STATS.others);
      var week = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return dayKey(dayShift(from, i)); }), per = {}, plays = [];
      var day = week.map(function () { return {}; });   // je Wochentag: Titel-ID → Sekunden
      all.forEach(function (r) {
        plays = plays.concat(r.p);
        week.forEach(function (k, i) { Object.keys(r.d[k] || {}).forEach(function (id) { day[i][id] = (day[i][id] || 0) + (+r.d[k][id] || 0); }); });
      });
      var own = day.map(function (d) { return Object.assign({}, d); });
      var ownPlay = function (id, test) { return plays.some(function (x) { return x[2] === id && test(x[0] * 1000, x[1] * 1000); }); };
      if (log) {
        // Wiedergaben, die JellyDrax selbst gemessen hat, sind schon dabei; der Beginn darf um zwei Minuten abweichen
        var extra = week.map(function () { return {}; });
        log.filter(function (x) { return !ownPlay(x.id, function (s) { return Math.abs(s - x.at) < 120000; }); }).forEach(function (x) {
          week.forEach(function (k, i) {
            var part = Math.min(x.b, dayShift(from, i + 1).getTime()) - Math.max(x.a, dayShift(from, i).getTime());
            if (part > 0) extra[i][x.id] = (extra[i][x.id] || 0) + x.sec * part / (x.b - x.a);
          });
        });
        extra.forEach(function (e, i) {
          Object.keys(e).forEach(function (id) {
            // gemessen von einer älteren Version, die Beginn und Ende noch nicht merkte: der größere Wert gilt
            var old = own[i][id] && !ownPlay(id, function (s) { return dayKey(new Date(s)) === week[i]; });
            day[i][id] = old ? Math.max(own[i][id], e[id]) : (own[i][id] || 0) + e[id];
          });
          if (Object.keys(e).reduce(function (n, id) { return n + e[id]; }, 0) >= 60 && rec.s.indexOf(week[i]) < 0) rec.s.push(week[i]);
        });
      }
      est.forEach(function (x) {
        var k = dayKey(new Date(x.t)), i = week.indexOf(k);
        if (i >= 0 && log) return;
        if (i >= 0) {
          var have = own.reduce(function (n, d) { return n + (d[x.id] || 0); }, 0);
          // zuletzt in JellyDrax gelaufen: gemessen ist genauer. Sonst lief danach noch eine andere App
          if (!have) day[i][x.id] = x.sec;
          else if (plays.some(function (p) { return p[2] === x.id; }) && !ownPlay(x.id, function (s, e) { return x.t > s - 120000 && x.t < e + 180000; })) day[i][x.id] = (day[i][x.id] || 0) + Math.max(0, x.sec - have);
        }
        // Tage merken: Jellyfin behält je Titel nur die letzte Wiedergabe, frühere Tage gingen sonst verloren
        if (rec.s.indexOf(k) < 0) rec.s.push(k);
      });
      var days7 = day.map(function (d) { return Object.keys(d).reduce(function (n, id) { per[id] = (per[id] || 0) + d[id]; return n + d[id]; }, 0); });
      if (rec.s.length !== seenN) { STATS.rec = rec = statsClean(rec); statsStore(); }
      var ids = Object.keys(per), days = STATS.others.reduce(function (l, r) { return l.concat(r.s); }, rec.s);
      return statsGenres(uid, ids).then(function () {
        var total = 0, sums = {};
        ids.forEach(function (id) {
          total += per[id];
          var it = STATS.items[id], names = it ? (it.s && STATS.series[it.s] && STATS.series[it.s].length ? STATS.series[it.s] : it.g) : [];
          var parts = {};
          names.forEach(function (n) { genreParts(n).forEach(function (c) { parts[c.key] = c.label; }); });
          // mehrere Genres teilen sich die Zeit des Titels
          var keys = Object.keys(parts);
          keys.forEach(function (k) { var g = sums[k] || (sums[k] = { label: parts[k], sec: 0 }); g.sec += per[id] / keys.length; });
        });
        var list = Object.keys(sums).map(function (k) { return sums[k]; }).sort(function (x, y) { return y.sec - x.sec || (x.label < y.label ? -1 : 1); });
        if (list.length > 4) list = list.slice(0, 3).concat([{ label: 'Andere', other: true, sec: list.slice(3).reduce(function (n, g) { return n + g.sec; }, 0) }]);
        var pct = percentages(list.map(function (g) { return g.sec; }));
        return { sec: Math.round(total), streak: statsStreak(days), week: days7.map(Math.round), genres: list.map(function (g, i) { return { label: g.label, pct: pct[i], other: !!g.other }; }).filter(function (g) { return g.pct > 0; }) };
      });
    });
  }

  function statsTime(sec) {
    if (sec < 3570) return [String(Math.round(sec / 60)), 'Min.'];
    var h = sec / 3600;
    return [h < 9.95 ? h.toFixed(1).replace(/\.0$/, '').replace('.', ',') : String(Math.round(h)), 'Std.'];
  }
  var FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.7 3.6 6 5.7 6 11.2a6 6 0 0 1-12 0c0-2.4 1.1-4.1 2.4-5.3.2 1.7.9 2.7 1.9 3.1C9.9 8.2 10.5 5 12 2.5z"/></svg>';
  // Ring: je Genre ein Bogen, dazwischen eine schmale Lücke (Umfang = 100)
  function statsRing(genres) {
    var at = 0, gap = genres.length > 1 ? 1.4 : 0;
    var arcs = genres.map(function (g, i) {
      var len = Math.max(0.4, g.pct - gap), s = '<circle class="jdx-st-c' + (g.other ? 'x' : i) + '" cx="21" cy="21" r="16.5" pathLength="100" stroke-dasharray="' + len + ' ' + (100 - len) + '" stroke-dashoffset="' + (-at) + '"/>';
      at += g.pct;
      return s;
    }).join('');
    var box = el('div', { class: 'jdx-st-ring', 'aria-hidden': 'true' });
    box.innerHTML = '<svg viewBox="0 0 42 42"><circle class="jdx-st-track" cx="21" cy="21" r="16.5"/><g transform="rotate(-90 21 21)">' + arcs + '</g></svg>';
    return box;
  }
  // Wochenverlauf: je Tag eine Säule, die höchste füllt die Höhe; heute hell. Genaue Zeit beim Überfahren
  function statsWeek(week) {
    var max = Math.max.apply(null, week.concat([1])), today = (new Date().getDay() + 6) % 7;
    var full = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    return el('ul', { class: 'jdx-st-week', 'aria-label': 'Geschaute Zeit je Tag' }, week.map(function (s, i) {
      var t = s >= 30 ? statsTime(s).join(' ') : i > today ? '' : 'nichts geschaut', text = full[i] + (i === today ? ' (heute)' : '') + (t ? ': ' + t : '');
      return el('li', { class: i === today ? 'is-today' : i > today ? 'is-next' : null, title: text, 'aria-label': text }, [
        el('span', { class: 'jdx-st-col' }, [el('i', { style: { height: s >= 30 ? Math.max(4, s / max * 100).toFixed(1) + '%' : '0' } })]),
        el('small', { text: full[i].slice(0, 2) })]);
    }));
  }
  function buildStats(d) {
    var t = statsTime(d.sec), flame = el('span', { class: 'jdx-st-flame' });
    flame.innerHTML = FLAME_SVG;
    var color = function (g, i) { return 'jdx-st-c' + (g.other ? 'x' : i); };
    return el('section', { id: 'jdx-stats', 'aria-label': 'Deine Statistik' }, [
      el('h2', { class: 'jdx-st-title', text: 'Statistik' }),
      el('div', { class: 'jdx-st-time' }, [el('b', null, [t[0], el('i', { text: t[1] })]), el('span', { text: 'diese Woche' })]),
      isFade() && Array.isArray(d.week) && d.week.length === 7 ? statsWeek(d.week) : null,
      el('div', { class: 'jdx-st-genres' }, [
        statsRing(d.genres),
        el('div', { class: 'jdx-st-bar', 'aria-hidden': 'true' }, d.genres.map(function (g, i) { return el('span', { class: color(g, i), style: { flexGrow: String(g.pct) } }); })),
        d.genres.length ? el('ul', { class: 'jdx-st-list' }, d.genres.map(function (g, i) {
          return el('li', null, [el('span', { class: 'jdx-st-dot ' + color(g, i) }), el('span', { class: 'jdx-st-name', text: g.label }), el('span', { class: 'jdx-st-pct', text: g.pct + ' %' })]);
        })) : el('p', { class: 'jdx-st-empty', text: d.sec ? 'Ohne Genre-Angaben' : 'Diese Woche noch nichts geschaut' })
      ]),
      el('div', { class: 'jdx-st-streak' }, [flame, el('b', { text: String(d.streak) }), el('span', { text: d.streak === 1 ? 'Tag in Folge' : 'Tage in Folge' })])
    ]);
  }

  // Platz und Form je Design (data-mode):
  //   band – Kacheln: flaches Band unter „Weiterschauen“
  //   tall – Flix: hochkant rechts neben dem Block mit beiden Reihen
  //   side – Fade: rechts neben der Media Bar, gleich hoch
  //   wide – sonst (nur eine Reihe, schmales Fenster …): eigener Block darunter
  function statsMode(tab) {
    var th = THEMES[S.theme] || {}, c = CONT.el;
    if (th.kachel) return 'band';
    if (th.fade && window.innerWidth > 1180 && S.mediaBar.enabled && S.mediaBar.style === 'block' && MB.el && MB.el.parentNode === tab && !MB.el.classList.contains('hide')) return 'side';
    if (window.innerWidth <= 1180 || !contOn() || !c || !tab.contains(c) || c.querySelectorAll('.jdx-cont-sub').length !== 2) return 'wide';
    return th.flix ? 'tall' : 'wide';
  }
  function placeStats() {
    var tab = homeTab(), e = STATS.el;
    if (!tab || !e) return;
    var sections = tab.querySelector('.sections');
    if (!sections) return;
    var mode = statsMode(tab), c = contOn() && CONT.el && sections.contains(CONT.el) ? CONT.el : null;
    if (e.getAttribute('data-mode') !== mode) e.setAttribute('data-mode', mode);
    if (tab.getAttribute('data-jdx-stats') !== mode) tab.setAttribute('data-jdx-stats', mode);
    if (mode === 'tall') { if (e.parentNode !== c) c.appendChild(e); return; }
    // hinter „Weiterschauen“ – und hinter Jellyfins ausgeblendeter Rubrik, vor der dieser Block immer direkt steht
    var ref = c, olds = sections.querySelectorAll('.verticalSection:is([data-jdx-kind="resume"], [data-jdx-kind="nextup"])');
    if (c && c.nextElementSibling && c.nextElementSibling !== e && c.nextElementSibling.matches('.jdx-merged-away')) ref = c.nextElementSibling;
    if (!ref && olds.length) ref = olds[olds.length - 1];
    if (!ref) ref = sections.querySelector('.verticalSection[data-jdx-kind="libraries"]');
    if (ref ? ref.nextElementSibling !== e : sections.firstElementChild !== e) {
      if (ref) ref.parentNode.insertBefore(e, ref.nextSibling); else sections.insertBefore(e, sections.firstChild);
    }
  }
  function removeStats() {
    if (STATS.el) STATS.el.remove();
    STATS.el = null; STATS.sig = '';
    var tab = homeTab();
    if (tab) tab.removeAttribute('data-jdx-stats');
  }
  function refreshStats() {
    if (WATCH.v && !WATCH.v.isConnected) watchEnd();   // Player geschlossen
    var tab = homeTab(), uid = userId();
    if (!S.stats.enabled || !uid || !api()) { removeStats(); return; }
    if (!tab) return;
    statsRec(uid);
    var age = Date.now() - STATS.at;
    if (!STATS.loading && tabShown(tab) && (!STATS.at || (STATS.stale && age > 10000) || age > 600000)) {
      STATS.loading = true; STATS.stale = false;
      loadStats(uid).then(function (r) {
        if (!r || STATS.uid !== uid) return;
        STATS.data = r;
        try { localStorage.setItem(STATS_CACHE, JSON.stringify({ uid: uid, week: dayKey(weekStart()), r: r })); } catch (e) { /* ohne Zwischenspeicher */ }
      }).catch(function (e) { console.warn('[JellyDrax] Statistik', e); })
        .then(function () { STATS.loading = false; STATS.at = Date.now(); refreshStats(); });
    }
    if (!STATS.data) return;
    var sig = uid + isFade() + new Date().getDay() + JSON.stringify(STATS.data);
    if (!STATS.el || STATS.sig !== sig) { if (STATS.el) STATS.el.remove(); STATS.el = buildStats(STATS.data); STATS.sig = sig; }
    placeStats();
  }

  // ---------------------------------------------------- Kürzlich hinzugefügt: nur neue Titel
  // Jellyfin zeigt dort die neuesten Titel je Bibliothek ohne Zeitgrenze. JellyDrax holt je Bibliothek die in den
  // letzten X Tagen hinzugefügten Titel (mit Serie, Staffel, Album, weil Jellyfin neue Folgen zusammenfasst) und
  // blendet ältere Karten aus; eine Rubrik ohne neue Titel verschwindet ganz.
  var LATEST = { data: {}, loading: {} };
  function latestFilter(tab) {
    var days = +(S.home.sections.latest && S.home.sections.latest.maxDays) || 0;
    tab.querySelectorAll('.verticalSection[data-jdx-kind="latest"]').forEach(function (sec) {
      var cards = sec.querySelectorAll('.card[data-id]:not(.jdx-merged-card)');
      var d = null;
      if (days) {
        var a = sec.querySelector('a[href*="topParentId="]');
        var m = a && /topParentId=([0-9a-f]+)/i.exec(a.getAttribute('href') || '');
        if (m) {
          d = LATEST.data[m[1]];
          if (!d || d.days !== days || Date.now() - d.at > 5 * 60 * 1000) loadLatestIds(m[1], days);
          if (d && d.days !== days) d = null;
        }
      }
      var ids = d && d.ids, shown = 0;
      cards.forEach(function (c) {
        var old = !!ids && !ids[c.getAttribute('data-id')];
        if (c.classList.contains('jdx-old') !== old) c.classList.toggle('jdx-old', old);
        if (!old) shown++;
      });
      // ohne sichtbare Karte (alle zu alt oder gar keine) ausblenden, auch als Gruppe in der gemeinsamen Reihe
      var empty = shown === 0;
      if (sec.classList.contains('jdx-latest-empty') !== empty) sec.classList.toggle('jdx-latest-empty', empty);
    });
  }
  function loadLatestIds(lib, days) {
    var a = api(), uid = userId();
    if (LATEST.loading[lib] || !a || !uid) return;
    LATEST.loading[lib] = true;
    var cutoff = Date.now() - days * 864e5;
    a.getItems(uid, { ParentId: lib, Recursive: true, SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 300, Fields: 'DateCreated',
      ExcludeItemTypes: 'Season,Series,BoxSet,Folder,CollectionFolder,Playlist', EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false })
      .then(function (r) {
        // ids: in den letzten X Tagen hinzugefügt; dates: je Titel (auch Serie, Staffel) der neueste Zeitpunkt,
        // nach dem „Neue Serien“ die Karten mehrerer Bibliotheken ordnet (latestMergeTv)
        var ids = {}, dates = {};
        (r && r.Items || []).forEach(function (it) {
          var t = Date.parse(it.DateCreated) || 0, keys = [it.Id, it.SeriesId, it.SeasonId, it.AlbumId];
          keys.forEach(function (x) { if (x && !dates[x]) dates[x] = t; });
          if (!(t >= cutoff)) return;
          keys.forEach(function (x) { if (x) ids[x] = 1; });
        });
        LATEST.data[lib] = { at: Date.now(), days: days, ids: ids, dates: dates };
      })
      .catch(function (e) { console.warn('[JellyDrax] Kürzlich hinzugefügt', e); LATEST.data[lib] = { at: Date.now(), days: days, ids: null, dates: null }; })
      .then(function () { LATEST.loading[lib] = false; tick(); });
  }

  // Neu in einer Sammlung: Jellyfin speichert nicht, wann ein Titel einer Sammlung hinzugefügt wurde. JellyDrax merkt
  // sich je Sammlung (Etag, ändert sich bei jeder Änderung der Sammlung) die enthaltenen Titel mit dem Zeitpunkt,
  // an dem sie zuerst darin waren. Beim ersten Mal gilt der Inhalt als bekannt – außer die Sammlung selbst ist neu.
  // Titel, die auch neu in ihrer Bibliothek sind, stehen schon in deren Gruppe und kommen hier nicht noch einmal.
  var COLL = { at: 0, days: -1, loading: false, groups: [], key: '' };
  function collDays() { return +(S.home.sections.latest && S.home.sections.latest.maxDays) || 30; }
  function loadCollNew() {
    var a = api(), uid = userId(), days = collDays();
    if (COLL.loading || !a || !uid || (COLL.days === days && Date.now() - COLL.at < 5 * 60 * 1000)) return;
    COLL.loading = true;
    var storeKey = 'jellydrax-coll-' + uid, store;
    try { store = JSON.parse(localStorage.getItem(storeKey) || 'null') || {}; } catch (e) { store = {}; }
    var now = Date.now(), cutoff = now - days * 864e5, boxes = [];
    a.getItems(uid, { IncludeItemTypes: 'BoxSet', Recursive: true, Fields: 'Etag,DateCreated', EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false })
      .then(function (r) {
        boxes = r && r.Items || [];
        var ids = {};
        boxes.forEach(function (b) { ids[b.Id] = 1; });
        Object.keys(store).forEach(function (id) { if (!ids[id]) delete store[id]; });
        var changed = boxes.filter(function (b) { return !store[b.Id] || store[b.Id].e !== b.Etag; });
        // Inhalte nur geänderter Sammlungen holen, höchstens vier Anfragen gleichzeitig
        var next = 0;
        function worker() {
          var b = changed[next++];
          if (!b) return Promise.resolve();
          return a.getItems(uid, { ParentId: b.Id, Fields: 'DateCreated', EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false }).then(function (cr) {
            var old = store[b.Id], m = {};
            var base = old ? now : (Date.parse(b.DateCreated) >= cutoff ? Date.parse(b.DateCreated) : 0);
            (cr && cr.Items || []).forEach(function (it) { m[it.Id] = old && it.Id in old.m ? old.m[it.Id] : base; });
            store[b.Id] = { e: b.Etag, m: m };
          }, function () { /* diese Sammlung beim nächsten Mal erneut */ }).then(worker);
        }
        return Promise.all([worker(), worker(), worker(), worker()]);
      })
      .then(function () {
        try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* ohne Speicher: beim nächsten Start alles bekannt */ }
        var want = {}, list = [];
        boxes.forEach(function (b) {
          var m = store[b.Id] && store[b.Id].m || {};
          Object.keys(m).forEach(function (id) {
            if (m[id] < cutoff) return;
            if (!want[id]) list.push(id);
            (want[id] = want[id] || []).push(b);
          });
        });
        if (!list.length) return [];
        return a.getItems(uid, { Ids: list.slice(0, 200).join(','), Fields: 'PrimaryImageAspectRatio,ProductionYear,EndDate,Status,DateCreated', ImageTypeLimit: 1, EnableImageTypes: 'Primary,Backdrop,Thumb', EnableUserData: true })
          .then(function (r) {
            var groups = [];
            (r && r.Items || []).forEach(function (it) {
              if (Date.parse(it.DateCreated) >= cutoff) return;
              (want[it.Id] || []).forEach(function (b) {
                var g = groups.filter(function (x) { return x.box.Id === b.Id; })[0];
                if (!g) groups.push(g = { box: b, items: [], at: 0 });
                g.items.push(it);
                g.at = Math.max(g.at, store[b.Id].m[it.Id]);
              });
            });
            groups.sort(function (x, y) { return y.at - x.at; });
            groups.forEach(function (g) { g.items.sort(function (x, y) { return store[g.box.Id].m[y.Id] - store[g.box.Id].m[x.Id]; }); });
            return groups;
          });
      })
      .then(function (groups) {
        COLL.groups = groups;
        COLL.key = groups.map(function (g) { return g.box.Id + ':' + g.items.map(function (it) { return it.Id; }).join(','); }).join('|');
        COLL.at = Date.now(); COLL.days = days;
      }, function (e) { console.warn('[JellyDrax] Neu in Sammlungen', e); COLL.at = Date.now(); COLL.days = days; })
      .then(function () { COLL.loading = false; tick(); });
  }
  // Gruppen „Sammlung · Name“ als eigene Rubriken im Container der Kürzlich-Rubriken (am Ende)
  function collSections(box) {
    var mine = Array.prototype.filter.call(box.children, function (x) { return x.classList.contains('jdx-coll-section'); });
    var want = S.home.blocks ? COLL.key : '';
    if (box.__jdxCollKey === want && mine.length === (want ? COLL.groups.length : 0)) return;
    mine.forEach(function (x) { x.remove(); });
    box.__jdxCollKey = want;
    if (!want) return;
    var serverId = api() && api().serverId && api().serverId();
    COLL.groups.forEach(function (g) {
      var items = itemsBox();
      items.textContent = '';
      g.items.forEach(function (it) { items.appendChild(mediaCard(it, { shape: 'portrait' })); });
      var name = 'Sammlung · ' + g.box.Name;
      box.appendChild(el('div', { class: 'verticalSection jdx-coll-section', 'data-coll': g.box.Id }, [
        el('div', { class: 'sectionTitleContainer sectionTitleContainer-cards padded-left' }, [
          el('a', { class: 'sectionTitleTextButton', href: '#/details?id=' + encodeURIComponent(g.box.Id) + '&serverId=' + encodeURIComponent(serverId || '') }, [
            el('h2', { class: 'sectionTitle sectionTitle-cards', text: name, 'data-jdx-lib': name }), el('span', { class: 'material-icons chevron_right', 'aria-hidden': 'true' })])]),
        el('div', { class: 'jdx-genre-scroller emby-scroller' }, [items])
      ]));
    });
  }

  // Design Kacheln (ohne gemeinsame Reihe „Kürzlich hinzugefügt“): alle Serien-Bibliotheken, z. B. „Serien“ und
  // „Anime & Cartoons“, als eine Reihe „Neue Serien“. Jellyfins Rubriken bleiben, wo sie sind; die erste sichtbare
  // bekommt Kopien der Karten der übrigen (nach Hinzufügedatum einsortiert), die übrigen werden ausgeblendet.
  // Klick und Kontextmenü der Kopien behandelt Jellyfins Container anhand von data-id/-type wie bei eigenen Karten.
  // Jellyfin zeigt dort je nach Neuem eine Folge, eine Staffel oder die Serie; hier steht immer die Serie (einmal).
  function latestTvLib(sec) {
    var a = sec.querySelector('a[href*="topParentId="]'), href = a ? a.getAttribute('href') || '' : '';
    var m = /topParentId=([0-9a-f]+)/i.exec(href);
    if (!m) return '';
    if (/collectionType=tvshows/i.test(href)) return m[1];
    var cards = sec.querySelectorAll('.card[data-type]:not(.jdx-merged-card)');
    if (!cards.length) return '';
    for (var i = 0; i < cards.length; i++) if (!/^(Series|Season|Episode)$/.test(cards[i].getAttribute('data-type'))) return '';
    return m[1];
  }
  // Serie zu Staffel- und Folgenkarten (für „Neue Serien“ im Design Kacheln): byCard[Staffel-/Folgen-Id] = Serien-Id,
  // series[Serien-Id] = Serie mit Bild und Ungesehen-Zahl. Nach 5 Minuten neu (die Zahl ändert sich beim Schauen).
  var SER = { byCard: {}, series: {}, at: 0, loading: false };
  function loadSeriesFor(ids) {
    var a = api(), uid = userId();
    if (SER.loading || !a || !uid) return;
    var fresh = Date.now() - SER.at < 5 * 60 * 1000;
    var miss = ids.filter(function (id) { return !(id in SER.byCard); });
    if (fresh && !miss.length) return;
    SER.loading = true;
    var need = fresh ? miss : ids;
    a.getItems(uid, { Ids: need.join(','), Fields: 'SeriesId', EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false })
      .then(function (r) {
        need.forEach(function (id) { SER.byCard[id] = ''; });
        (r && r.Items || []).forEach(function (it) { SER.byCard[it.Id] = it.SeriesId || ''; });
        var sids = [];
        Object.keys(SER.byCard).forEach(function (id) { var s = SER.byCard[id]; if (s && sids.indexOf(s) < 0) sids.push(s); });
        if (!sids.length) return null;
        return a.getItems(uid, { Ids: sids.join(','), Fields: 'PrimaryImageAspectRatio,ProductionYear,EndDate,Status', ImageTypeLimit: 1,
          EnableImageTypes: 'Primary,Backdrop,Thumb', EnableUserData: true, EnableTotalRecordCount: false });
      })
      .then(function (r) {
        if (r) (r.Items || []).forEach(function (it) { SER.series[it.Id] = it; });
        SER.at = Date.now();
      })
      .catch(function (e) { console.warn('[JellyDrax] Neue Serien', e); SER.at = Date.now(); })
      .then(function () { SER.loading = false; tick(); });
  }
  function latestMergeTv(tab) {
    var all = tab.querySelectorAll('.verticalSection[data-jdx-kind="latest"]');
    var on = (document.documentElement.classList.contains('jdx-kachel') || isFade()) && !S.home.blocks;
    var secs = [], libs = [];
    if (on) Array.prototype.forEach.call(all, function (sec) {
      var lib = latestTvLib(sec);
      if (lib && !sec.classList.contains('hide') && !sec.classList.contains('jdx-latest-empty')) { secs.push(sec); libs.push(lib); }
    });
    var target = secs[0] || null, box = target && target.querySelector('.itemsContainer');
    if (!box) target = null;
    // Aufräumen: Kopien, Serienkarten und Klassen dort entfernen, wo sie nicht mehr hingehören
    Array.prototype.forEach.call(all, function (sec) {
      var merged = !!target && sec !== target && secs.indexOf(sec) >= 0;
      if (sec.classList.contains('jdx-latest-merged') !== merged) sec.classList.toggle('jdx-latest-merged', merged);
      if (sec !== target) {
        sec.querySelectorAll('.jdx-merged-card').forEach(function (c) { c.remove(); });
        sec.querySelectorAll('.jdx-ser-hide').forEach(function (c) { c.classList.remove('jdx-ser-hide'); });
        sec.__jdxMergeSig = ''; sec.__jdxShort = '';
      }
    });
    if (!target) return;
    if (secs.length >= 2) {
      target.__jdxShort = 'Neue Serien';
      var h = target.querySelector('.sectionTitle');
      if (h && h.getAttribute('data-jdx-short') !== 'Neue Serien') h.setAttribute('data-jdx-short', 'Neue Serien');
    } else target.__jdxShort = '';
    // Hinzufügedaten aller beteiligten Bibliotheken (auch bei „Unbegrenzt“ laden)
    var days = +(S.home.sections.latest && S.home.sections.latest.maxDays) || 0, dates = {}, have = true;
    libs.forEach(function (lib) {
      var d = LATEST.data[lib];
      if (!d || d.days !== days || Date.now() - d.at > 5 * 60 * 1000) loadLatestIds(lib, days);
      if (d && d.dates) Object.keys(d.dates).forEach(function (k) { dates[k] = d.dates[k]; }); else have = false;
    });
    // Plan (ohne das DOM zu ändern): jede Serie genau einmal; Staffeln und Folgen werden zu ihrer Serie,
    // sobald diese geladen ist; Karten der übrigen Rubriken kommen als Kopie dazu
    var cards = [];
    secs.forEach(function (sec, i) {
      sec.querySelectorAll('.card[data-id]:not(.jdx-old):not(.jdx-merged-card)').forEach(function (c) { cards.push({ c: c, own: i === 0 }); });
    });
    var seen = {}, hide = [], add = [], ask = [];
    cards.forEach(function (x) { if (x.c.getAttribute('data-type') === 'Series') seen[x.c.getAttribute('data-id')] = seen[x.c.getAttribute('data-id')] || (x.own ? 'own' : 'other'); });
    var cloned = {};
    cards.forEach(function (x) {
      var id = x.c.getAttribute('data-id'), type = x.c.getAttribute('data-type');
      if (type === 'Season' || type === 'Episode') {
        var sid = SER.byCard[id], s = sid && SER.series[sid];
        if (!(id in SER.byCard)) ask.push(id);
        if (s) {
          if (x.own) hide.push(x.c);
          if (!seen[sid]) { seen[sid] = 'new'; add.push({ ser: s, id: sid }); }
          return;
        }
      }
      if (x.own) return;
      // Serie aus einer anderen Bibliothek, die schon als eigene Karte dasteht: nicht doppelt
      if (type === 'Series' && seen[id] === 'own') return;
      if (cloned[id]) return;
      cloned[id] = 1;
      add.push({ src: x.c, id: id });
    });
    if (ask.length || cards.some(function (x) { return x.c.getAttribute('data-type') === 'Season' || x.c.getAttribute('data-type') === 'Episode'; })) {
      loadSeriesFor(ask.length ? ask : cards.filter(function (x) { return /^(Season|Episode)$/.test(x.c.getAttribute('data-type')); }).map(function (x) { return x.c.getAttribute('data-id'); }));
    }
    var sig = (have ? 'd|' : 'n|') + hide.map(function (c) { return c.getAttribute('data-id'); }).join(',') + '|' +
      add.map(function (x) { return (x.ser ? 's' : 'c') + x.id + (x.ser ? ':' + ((x.ser.UserData || {}).UnplayedItemCount || 0) + ((x.ser.UserData || {}).Played ? 'p' : '') : ''); }).join(',');
    if (target.__jdxMergeSig === sig && box.querySelectorAll('.jdx-merged-card').length === add.length &&
      box.querySelectorAll('.jdx-ser-hide').length === hide.length) return;
    target.__jdxMergeSig = sig;
    box.querySelectorAll('.jdx-merged-card').forEach(function (c) { c.remove(); });
    box.querySelectorAll('.jdx-ser-hide').forEach(function (c) { c.classList.remove('jdx-ser-hide'); });
    hide.forEach(function (c) { c.classList.add('jdx-ser-hide'); });
    var own = Array.prototype.filter.call(box.querySelectorAll('.card[data-id]'), function (c) { return c.parentElement === box && !c.classList.contains('jdx-ser-hide'); });
    var when = function (id) { return dates[id] || 0; };
    add.forEach(function (x) {
      var k;
      if (x.ser) {
        var ud = x.ser.UserData || {};
        k = mediaCard(x.ser, { shape: 'portrait', count: ud.UnplayedItemCount || 0 });
      } else {
        k = x.src.cloneNode(true);
        k.removeAttribute('data-index');
        // Bilder der ausgeblendeten Rubrik sind evtl. noch nicht geladen
        k.querySelectorAll('.lazy[data-src]').forEach(function (z) {
          if (!z.style.backgroundImage) z.style.backgroundImage = 'url("' + z.getAttribute('data-src') + '")';
          z.classList.remove('lazy');
        });
      }
      k.classList.add('jdx-merged-card');
      var t = when(x.id), before = null;
      if (t) for (var i = 0; i < own.length; i++) if (when(own[i].getAttribute('data-id')) < t) { before = own[i]; break; }
      box.insertBefore(k, before);
      if (t) own.splice(before ? own.indexOf(before) : own.length, 0, k);
    });
    refreshJfScroller(target.querySelector('.emby-scroller'));
  }
  // Jellyfins Scroller merkt sich die Breite der Reihe beim Aufbau und begrenzt Pfeile und Position darauf.
  // Nach eingefügten Karten neu vermessen lassen; das scroll-Ereignis aktualisiert Jellyfins Pfeile.
  function refreshJfScroller(sc) {
    if (!sc || !sc.scroller || typeof sc.scroller.reload !== 'function') return;
    requestAnimationFrame(function () {
      if (!sc.isConnected) return;
      try { sc.scroller.reload(); } catch (e) { console.warn('[JellyDrax] Reihe neu vermessen', e); }
      sc.dispatchEvent(new Event('scroll'));
    });
  }

  // Pfeile der Rubriken „Kürzlich hinzugefügt“ (ab 2.20.0-beta.61): Jellyfin misst die Reihe beim Aufbau und richtet
  // Pfeile und Klick danach aus. JellyDrax blendet danach ältere Karten aus und setzt Serien ein – die Breite stimmt dann
  // nicht mehr. Zustand und Klick der Pfeile richten sich deshalb nach der tatsächlichen Breite (wie beim Wischen).
  // Jellyfins Reihe verschiebt ihren Inhalt per Transform: scrollWidth schrumpft um die Position, die kommt wieder dazu
  function liveMax(sc) { return Math.max(0, sc.scrollWidth - sc.clientWidth + (typeof sc.getScrollPosition === 'function' ? sc.getScrollPosition() : 0)); }
  function latestArrowBtns(sec) {
    var bar = sec.querySelector(':scope > .emby-scrollbuttons');
    var btns = bar ? bar.querySelectorAll('.emby-scrollbuttons-button') : [];
    return btns.length >= 2 ? [bar, btns[0], btns[1]] : null;
  }
  function syncLatestArrows(sec) {
    var sc = sec.querySelector('.emby-scroller'), a = latestArrowBtns(sec);
    if (!sc || !a || typeof sc.getScrollPosition !== 'function') return;
    var max = liveMax(sc), pos = sc.getScrollPosition();
    var back = max > 1 && pos > 1, fwd = max > 1 && pos < max - 1;
    [[a[1], back], [a[2], fwd]].forEach(function (x) {
      // Jellyfin sperrt den Pfeil (disabled) und blendet ihn mit der Klasse hide aus; beides nach der echten Breite
      if (x[0].disabled === x[1]) x[0].disabled = !x[1];
      if (x[0].classList.contains('hide') === (x[1] || max > 1)) x[0].classList.toggle('hide', !(x[1] || max > 1));
    });
  }
  function latestArrows(tab) {
    tab.querySelectorAll('.verticalSection[data-jdx-kind="latest"]').forEach(function (sec) {
      var sc = sec.querySelector('.emby-scroller'), a = latestArrowBtns(sec);
      if (!sc || !a || typeof sc.scrollToPosition !== 'function' || sec.classList.contains('jdx-latest-merged')) return;
      if (!a[0].__jdxOwn) {
        a[0].__jdxOwn = true;
        a[0].addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('.emby-scrollbuttons-button');
          var cur = latestArrowBtns(sec);
          if (!b || !cur) return;
          e.stopImmediatePropagation(); e.preventDefault();
          var s2 = sec.querySelector('.emby-scroller');
          try { if (s2.scroller && typeof s2.scroller.reload === 'function') s2.scroller.reload(); } catch (x) { console.warn('[JellyDrax] Reihe neu vermessen', x); }
          var dir = b === cur[1] ? -1 : 1;
          var to = Math.max(0, Math.min(liveMax(s2), s2.getScrollPosition() + dir * s2.clientWidth * 0.85));
          s2.scrollToPosition(to, false);
          setTimeout(function () { syncLatestArrows(sec); }, 450);
        }, true);
      }
      if (!sc.__jdxArrSync && typeof sc.getScrollEventName === 'function') {
        sc.__jdxArrSync = true;
        sc.addEventListener(sc.getScrollEventName(), function () { requestAnimationFrame(function () { syncLatestArrows(sec); }); }, { passive: true });
      }
      syncLatestArrows(sec);
    });
  }

  // Alle Rubriken „Kürzlich hinzugefügt in …“ stehen zusammen in einem Block „Kürzlich hinzugefügt“ in einer Reihe
  // zum Blättern, jede Bibliothek als Gruppe mit ihrem Namen. Jellyfins Rubriken bleiben dabei an ihrem Platz
  // (verschoben würden sich ihre Pfeile neu einhängen und Fehler werfen): Ihr gemeinsamer Container wird per CSS
  // zur Reihe; die Überschrift mit den Pfeilen steht als eigenes Element davor und liegt über seinem oberen Rand.
  var comboRO = window.ResizeObserver ? new ResizeObserver(function (entries) {
    var todo = [];
    entries.forEach(function (en) {
      var box = en.target.classList.contains('jdx-latest-row') ? en.target : en.target.parentElement;
      if (!box || !box.__jdxHead || todo.some(function (t) { return t[0] === box; })) return;
      todo.push([box, box.scrollWidth <= box.clientWidth + 1]);
    });
    if (todo.length) requestAnimationFrame(function () {
      todo.forEach(function (t) { var h = t[0].__jdxHead; if (h && h.classList.contains('jdx-noscroll') !== t[1]) h.classList.toggle('jdx-noscroll', t[1]); });
    });
  }) : null;
  function latestCombo(tab) {
    var boxes = [];
    tab.querySelectorAll('.verticalSection[data-jdx-kind="latest"]').forEach(function (sec) {
      if (boxes.indexOf(sec.parentElement) < 0) boxes.push(sec.parentElement);
    });
    tab.querySelectorAll('.jdx-latest-row').forEach(function (box) { if (boxes.indexOf(box) < 0) boxes.push(box); });
    if (boxes.length && S.home.blocks) loadCollNew();
    boxes.forEach(function (box, i) {
      if (i === 0) collSections(box);
      var secs = Array.prototype.filter.call(box.children, function (x) { return x.getAttribute('data-jdx-kind') === 'latest'; });
      var shown = secs.filter(function (sec) { return !sec.classList.contains('hide') && !sec.classList.contains('jdx-latest-empty'); });
      var on = !!S.home.blocks && shown.length >= 1;
      var head = box.__jdxHead;
      if (box.classList.contains('jdx-latest-row') !== on) box.classList.toggle('jdx-latest-row', on);
      if (!on) {
        if (head) { head.remove(); box.__jdxHead = null; }
        if (comboRO && box.__jdxRO) { box.__jdxRO.forEach(function (x) { comboRO.unobserve(x); }); box.__jdxRO = null; }
        return;
      }
      if (!head) {
        head = box.__jdxHead = el('div', { class: 'jdx-latest-head sectionTitleContainer' }, [
          el('h2', { class: 'sectionTitle sectionTitle-cards', text: 'Kürzlich hinzugefügt' }), rowArrows(box)
        ]);
      }
      if (head.nextElementSibling !== box) box.parentElement.insertBefore(head, box);
      if (comboRO) {
        var watch = [box].concat(secs);
        if (!box.__jdxRO || box.__jdxRO.length !== watch.length || box.__jdxRO.some(function (x, i) { return x !== watch[i]; })) {
          if (box.__jdxRO) box.__jdxRO.forEach(function (x) { comboRO.unobserve(x); });
          box.__jdxRO = watch;
          watch.forEach(function (x) { comboRO.observe(x); });
        }
      }
      secs.forEach(function (sec) {
        var h = sec.querySelector('.sectionTitle');
        if (!h) return;
        var t = h.textContent.trim(), m = /\sin\s+(.+)$/.exec(t), lib = m ? m[1] : t;
        if (h.getAttribute('data-jdx-lib') !== lib) h.setAttribute('data-jdx-lib', lib);
      });
    });
  }

  // ---------------------------------------------------- Rubrik-Stile
  // Jede Rubrik der Startseite bekommt ihre Art (data-jdx-kind) und die eingestellte Kartengröße;
  // das CSS richtet danach Größe, Titel und Glas-Block aus.
  function sectionKind(sec) {
    if (sec.id === 'jdx-continue') return 'continue';
    if (sec.classList.contains('jdx-genre-section')) return 'genres';
    if (sec.querySelector('a[href*="type=nextup"]')) return 'nextup';
    if (sec.querySelector('.itemsContainer[data-monitor^="videoplayback"]')) return 'resume';
    // „Meine Medien (klein)“ (nur Buttons) bleibt ohne Block, wie es Jellyfin zeigt
    if (sec.querySelector('.homeLibraryButton')) return '';
    if (sec.querySelector('.card[data-type="CollectionFolder"], .card[data-collectiontype]')) return 'libraries';
    var parent = sec.parentElement;
    if (parent && !parent.classList.contains('sections') && /(^| )section\d/.test(parent.className)) return 'latest';
    return '';
  }

  function decorateSections() {
    var tab = homeTab();
    if (!tab) return;
    var secs = S.home.sections;
    tab.querySelectorAll('.verticalSection').forEach(function (sec) {
      var kind = sectionKind(sec);
      if (sec.getAttribute('data-jdx-kind') !== kind) { if (kind) sec.setAttribute('data-jdx-kind', kind); else sec.removeAttribute('data-jdx-kind'); }
      var set = secs[kind === 'resume' || kind === 'nextup' ? 'continue' : kind];
      var size = set ? set.size || 'medium' : '';
      if ((sec.getAttribute('data-jdx-size') || '') !== size) { if (size) sec.setAttribute('data-jdx-size', size); else sec.removeAttribute('data-jdx-size'); }
      sec.classList.toggle('jdx-notitles', !!(set && set.titles === false));
      sec.classList.toggle('jdx-merged-away', contOn() && !!CONT.el && (kind === 'resume' || kind === 'nextup'));
      // Kurzname „Neue Filme“ für „Kürzlich hinzugefügt in Filme“ (zeigt das Design Kacheln per CSS)
      if (kind === 'latest') {
        var h = sec.querySelector('.sectionTitle'), m = h && /\sin\s+(.+)$/.exec(h.textContent.trim());
        var short = sec.__jdxShort || (m ? 'Neue ' + m[1] : '');
        if (short && h.getAttribute('data-jdx-short') !== short) h.setAttribute('data-jdx-short', short);
      }
    });
    latestFilter(tab);
    latestMergeTv(tab);
    latestArrows(tab);
    fitCards(tab);
    latestCombo(tab);
    decorateLibraryIcons(tab);
  }

  // Symbol für Bibliotheken wie „Anime & Cartoons“: Jellyfin nimmt sonst das Serien-Symbol (tv).
  // Das eigene Symbol (Anime-Figur) zeichnet das CSS; hier wird nur markiert – auf den Bibliotheks-Buttons
  // der Startseite und in der Navigation (Leiste bei „Flix“).
  var ANIME_RE = /anime|cartoon|zeichentrick/i;
  function decorateLibraryIcons(tab) {
    tab.querySelectorAll('.homeLibraryButton').forEach(function (b) {
      var ic = b.querySelector('.homeLibraryIcon'), tx = b.querySelector('.homeLibraryText');
      if (!ic || !tx) return;
      var anime = ANIME_RE.test(tx.textContent);
      if (ic.classList.contains('jdx-anime') !== anime) ic.classList.toggle('jdx-anime', anime);
      if (ic.textContent) ic.textContent = '';
    });
  }
  function decorateNavIcons() {
    document.querySelectorAll('.MuiAppBar-root .MuiToolbar-root > .MuiStack-root > .MuiButton-root').forEach(function (b) {
      var anime = ANIME_RE.test(b.textContent || '') && /collectionType=tvshows|topParentId=/.test(b.getAttribute('href') || '');
      if ((b.getAttribute('data-jdx-icon') === 'anime') !== anime) { if (anime) b.setAttribute('data-jdx-icon', 'anime'); else b.removeAttribute('data-jdx-icon'); }
    });
  }

  // Glas-Blöcke: Karten so breit machen, dass eine ganze Zahl Karten in die Reihe passt –
  // am rechten Rand wird dann keine Karte angeschnitten. Zielbreite wie Jellyfins Karten, je nach Größe.
  // „Meine Medien“ bricht stattdessen in mehrere Zeilen um (ohne Blättern).
  var FIT_TARGET = {
    portrait: { small: [108, 8.6, 172], medium: [130, 11.6, 230], large: [160, 14.2, 280] },
    backdrop: { small: [180, 14.5, 290], medium: [230, 18.7, 370], large: [280, 25, 480] }
  };
  // Gemessen wird nicht im Takt (tick), sondern im ResizeObserver: Der meldet eine Reihe direkt nach dem Layout
  // des Browsers (neue Reihe, geänderte Breite), dort kostet das Auslesen der Maße nichts. Im Takt wäre jedes
  // Auslesen ein erzwungenes Layout, gerade während Jellyfin eine Seite aufbaut. Ändern sich bei gleicher Breite
  // Art, Größe, Kartenform, Fensterbreite oder die Einstellungen, wird die Reihe neu angemeldet.
  var fitGen = 0;
  var fitObserved = [];
  var fitRO = window.ResizeObserver ? new ResizeObserver(function (entries) {
    var todo = [];
    entries.forEach(function (en) {
      var sc = en.target, w = en.contentRect.width;
      if (sc.__jdxFitW === w) return;          // nur die Höhe hat sich geändert (z. B. durch die neue Kartenbreite)
      sc.__jdxFitW = w;
      if (!sc.__jdxFit || w < 60) return;
      var wpx = fitMeasure(sc, sc.__jdxFit);
      if (wpx) todo.push([sc, wpx, sc.__jdxFitWant]);
    });
    // Schreiben erst im nächsten Frame: Die neue Kartenbreite ändert die Höhe der Reihe; direkt im Callback
    // gäbe das eine ResizeObserver-Schleife
    if (todo.length) requestAnimationFrame(function () {
      todo.forEach(function (t) { if (t[0].__jdxFit && t[0].isConnected) fitApply(t[0], t[1], t[2]); });
    });
  }) : null;
  function fitCards(tab) {
    // Reihen, die Jellyfin entfernt hat, nicht weiter beobachten
    if (fitObserved.length) fitObserved = fitObserved.filter(function (sc) { if (sc.isConnected) return true; fitRO.unobserve(sc); sc.__jdxFitObs = false; return false; });
    var detail = tab.classList.contains('itemDetailPage');
    var on = detail ? !!(THEMES[S.theme] && THEMES[S.theme].flix) : !!S.home.blocks;
    tab.querySelectorAll('.verticalSection .emby-scroller').forEach(function (sc) {
      var sec = sc.closest('.verticalSection');
      var card = sc.querySelector('.card');
      if (sec) watchArrows(sc, sec);
      var use = on && sec && (detail || sec.hasAttribute('data-jdx-kind')) && !!card;
      if (!use) { sc.__jdxFit = null; sc.__jdxFitKey = ''; if (sc.classList.contains('jdx-fit')) { sc.classList.remove('jdx-fit'); sc.style.removeProperty('--jdx-cw'); } return; }
      var kind = sec.getAttribute('data-jdx-kind') || '';
      var fit = { shape: /Portrait|Square/.test(card.className) ? 'portrait' : 'backdrop', size: sec.getAttribute('data-jdx-size') || 'medium', kind: kind };
      // „Meine Medien“ steht immer in einer Reihe: die Kartenbreite hängt dort von der Anzahl der Bibliotheken ab
      var key = fit.shape + '|' + fit.size + '|' + kind + '|' + window.innerWidth + '|' + fitGen + (kind === 'libraries' ? '|' + sc.querySelectorAll('.card').length : kind === 'latest' ? '|' + sc.querySelectorAll('.card:not(.jdx-old, .jdx-sug)').length + (sec.parentElement && sec.parentElement.classList.contains('jdx-latest-row') ? '|row' : '|solo') : '');
      sc.__jdxFit = fit;
      sc.__jdxFitWant = key;
      if (sc.__jdxFitKey === key) return;
      // Neue Reihe: Der ResizeObserver meldet sie nach dem nächsten Layout
      if (fitRO && !sc.__jdxFitObs) { sc.__jdxFitObs = true; sc.__jdxFitW = undefined; fitObserved.push(sc); fitRO.observe(sc); return; }
      if (fitRO) {
        // Ohne Breite (ausgeblendet) oder Meldung steht noch aus: Der ResizeObserver rechnet, sobald sie da ist
        if (!(sc.__jdxFitW >= 60)) return;
        // Jellyfin leert und füllt Reihen beim Zurückkehren zur Startseite neu: bei gleicher Breite und gleichem
        // Schlüssel den letzten Wert übernehmen
        if (sc.__jdxFitLast && sc.__jdxFitLast[0] === key && sc.__jdxFitLast[1] === sc.__jdxFitW) { fitApply(sc, sc.__jdxFitLast[2], key); return; }
        // Sonst neu anmelden: Der ResizeObserver meldet die Reihe dann nach dem nächsten Layout erneut
        sc.__jdxFitW = undefined; fitRO.unobserve(sc); fitRO.observe(sc);
        return;
      }
      var wpx = fitMeasure(sc, fit);
      if (wpx) fitApply(sc, wpx, key);
    });
  }
  // Eigene Pfeile (Weiterschauen, Genres) nur zeigen, wenn es in der Reihe etwas zu blättern gibt. Ob erste und letzte
  // Karte ganz zu sehen sind, meldet ein IntersectionObserver je Reihe – ohne Layout-Abfrage im Takt.
  function watchArrows(sc, sec) {
    if (!window.IntersectionObserver || !sec.querySelector('.jdx-genre-arrows')) return;
    var box = sc.querySelector('.itemsContainer') || sc;
    var first = box.firstElementChild, last = box.lastElementChild;
    if (!sc.__jdxIO) {
      sc.__jdxArr = [null, null];
      sc.__jdxIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.__jdxIn = en.intersectionRatio >= 0.97; });
        var f = sc.__jdxArr[0], l = sc.__jdxArr[1];
        var none = !f || (!!f.__jdxIn && !!l.__jdxIn);
        if (sec.classList.contains('jdx-noscroll') !== none) sec.classList.toggle('jdx-noscroll', none);
      }, { root: sc, threshold: [0.97] });
    }
    if (sc.__jdxArr[0] === first && sc.__jdxArr[1] === last && (first || sec.classList.contains('jdx-noscroll'))) return;
    sc.__jdxIO.disconnect();
    sc.__jdxArr = [first, last];
    if (!first) { sec.classList.add('jdx-noscroll'); return; }
    sc.__jdxIO.observe(first);
    if (last !== first) sc.__jdxIO.observe(last);
  }

  // Kartenbreite für eine Reihe ausrechnen (liest nur); null, solange die Reihe keine Breite hat
  function fitMeasure(sc, fit) {
    var t = FIT_TARGET[fit.shape][fit.size] || FIT_TARGET[fit.shape].medium;
    var target = Math.min(t[2], Math.max(t[0], window.innerWidth * t[1] / 100));
    // kompakt: gemeinsame Reihe „Kürzlich hinzugefügt“ immer, die übrigen Rubriken der Startseite im Kompakt-Modus
    // (Einstellung) – Karten etwa 25 % kleiner. „Meine Medien“ füllt ohnehin genau eine Reihe.
    if (fit.kind === 'latest' ? !!sc.closest('.jdx-latest-row') : S.home.compact && fit.kind && fit.kind !== 'libraries') target *= 0.75;
    var inner = sc.querySelector('.itemsContainer') || sc;
    var cs = getComputedStyle(sc), ci = getComputedStyle(inner);
    var avail = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    // „Kürzlich hinzugefügt“: Karten so breit wie in einer vollen Rubrik, auch in der gemeinsamen Reihe (latestCombo),
    // in der jede Rubrik nur so breit ist wie ihre Karten
    var sec = fit.kind === 'latest' && sc.closest('.verticalSection');
    if (sec) {
      var box = sec.parentElement, bs = getComputedStyle(box), ks = getComputedStyle(sec);
      avail = box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight) - parseFloat(ks.marginLeft) - parseFloat(ks.marginRight)
        - (sec.offsetWidth - sc.clientWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }
    if (inner !== sc) avail -= parseFloat(ci.paddingLeft) + parseFloat(ci.paddingRight);
    if (avail < 60) return null;
    // Anzahl wie Jellyfins Kartengröße (gerundet). Der Abstand zwischen den Karten steckt in der Karte
    // (rechter Rand der cardBox). Die Breite wird leicht aufgerundet: Die nächste Karte beginnt dann
    // sicher hinter dem Rand (auch bei Windows-Skalierung) und ragt nicht herein; abgeschnitten wird
    // höchstens der leere Abstand rechts der letzten Karte.
    var n = Math.max(1, Math.round(avail / target));
    // „Meine Medien“ bricht um: dort muss die Reihe genau passen (abrunden), sonst rutscht eine Karte nach unten.
    // Alle Bibliotheken stehen in einer Reihe: bei mehr Bibliotheken als Platz werden die Karten schmaler.
    var wraps = ci.flexWrap === 'wrap';
    if (wraps) {
      n = Math.max(n, sc.querySelectorAll('.card').length);
      // genaue Breite (clientWidth ist auf ganze Pixel gerundet und kann einen halben Pixel zu viel melden)
      if (inner !== sc) avail = Math.min(avail, inner.getBoundingClientRect().width - parseFloat(ci.paddingLeft) - parseFloat(ci.paddingRight));
    }
    // hier liegt zwischen den Karten zusätzlich Jellyfins eigener Abstand (column-gap)
    if (wraps) avail -= (parseFloat(ci.columnGap) || 0) * (n - 1);
    var w = wraps ? Math.floor(avail / n * 100) / 100 - 0.01 : Math.ceil((avail + 1) / n * 100) / 100;
    return w.toFixed(2) + 'px';
  }
  function fitApply(sc, wpx, key) {
    if (sc.style.getPropertyValue('--jdx-cw') !== wpx) sc.style.setProperty('--jdx-cw', wpx);
    if (!sc.classList.contains('jdx-fit')) sc.classList.add('jdx-fit');
    sc.__jdxFitKey = key;
    sc.__jdxFitLast = [key, sc.__jdxFitW, wpx];
  }

  // ======================================================== Player-Steuerleiste
  // Die Buttons bleiben, wo Jellyfin sie hinsetzt (Plugins fügen ihre Buttons relativ zu diesen ein).
  // Nur per CSS: Medien-Buttons (Wiedergabe, Spulen, Titel) mittig, Endzeit links, übrige Buttons rechts.
  // Würde die Mitte mit den Buttons links/rechts kollidieren (schmales Fenster, viele Plugin-Buttons),
  // fällt die Leiste automatisch auf die normale Anordnung zurück.

  // Jellyfin blendet die Steuerung mit einem fest eingebauten setTimeout(hideOsd, 3000) aus. Dieser eine
  // Timer wird – nur solange die Player-Steuerung sichtbar ist – auf die eingestellte Zeit verkürzt.
  var nativeSetTimeout = window.setTimeout;
  window.setTimeout = function (fn, delay) {
    var secs = Number(S.player && S.player.hideDelay);
    if (delay === 3000 && secs && secs !== 3 && osdIsShown()) {
      var args = Array.prototype.slice.call(arguments);
      args[1] = secs * 1000;
      return nativeSetTimeout.apply(window, args);
    }
    return nativeSetTimeout.apply(window, arguments);
  };
  function osdIsShown() {
    var b = document.querySelector('.videoOsdBottom');
    return !!(b && b.getClientRects().length);
  }

  var playerWatch = typeof WeakMap === 'function' ? new WeakMap() : null;
  var playerFrame = 0;

  function visibleBox(n) {
    if (!n || !n.getClientRects().length) return null;
    var r = n.getBoundingClientRect();
    return r.width > 0 ? r : null;
  }

  function updatePlayerLayout() {
    playerFrame = 0;
    var root = document.documentElement;
    var bar = document.querySelector('.videoOsdBottom .buttons');
    if (!bar || !S.player.theme) { root.classList.remove('jdx-pcenter-off'); return; }

    // Platz für Plugin-Fenster (Episodenliste): Abstand der Steuerleiste zum unteren Rand
    var controls = bar.closest('.osdControls');
    var cr = controls && controls.getBoundingClientRect();
    if (cr && cr.height > 0) root.style.setProperty('--jdx-osd-room', Math.max(0, Math.round(window.innerHeight - cr.top)) + 'px');

    var off = !S.player.centerControls;
    if (!off) {
      var transport = null;
      Array.prototype.some.call(bar.children, function (c) { if (c.tagName === 'DIV' && c.getAttribute('dir') === 'ltr') { transport = c; return true; } return false; });
      var br = bar.getBoundingClientRect();
      var tw = transport ? transport.offsetWidth : 0;
      if (transport && tw && br.width) {
        var center = br.left + br.width / 2, gap = 16;
        var timeText = bar.querySelector('.osdTimeText');
        var leftEdge = br.left + (timeText && timeText.offsetWidth ? timeText.offsetWidth + 24 : 0);
        var rightEdge = br.right;
        Array.prototype.some.call(bar.children, function (c) {
          if (c === transport || c === timeText) return false;
          var r = visibleBox(c);
          if (!r) return false;
          rightEdge = r.left;   // erster sichtbarer Button der rechten Gruppe
          return true;
        });
        off = center - tw / 2 - gap < leftEdge || center + tw / 2 + gap > rightEdge;
      }
    }
    if (root.classList.contains('jdx-pcenter-off') !== off) root.classList.toggle('jdx-pcenter-off', off);

    if (playerWatch && !playerWatch.has(bar)) {
      // nur die Button-Leiste beobachten: Fortschrittsbalken und Zeiten ändern sich während der Wiedergabe
      // ständig und würden sonst laufend eine Neuberechnung der Leiste auslösen
      var mo = new MutationObserver(schedulePlayerLayout);
      mo.observe(bar.querySelector('.buttons') || bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
      if (window.ResizeObserver) new ResizeObserver(schedulePlayerLayout).observe(bar);
      playerWatch.set(bar, true);
    }
  }

  // Navigation: "Startseite" (Server-Button) ist aktiv, solange die Startseite (Tab 0) offen ist
  function updateNavState() {
    var btn = document.querySelector('.MuiAppBar-root .MuiToolbar-root > .MuiStack-root > .MuiButton-root:first-child');
    if (!btn) return;
    var h = location.hash || '';
    var home = /^#?\/?$/.test(h) || (/^#\/home\b/.test(h) && !/[?&]tab=[1-9]/.test(h));
    if (btn.classList.contains('jdx-nav-active') !== home) btn.classList.toggle('jdx-nav-active', home);
  }

  // Flix: Die Navigation zeigt nur Symbole – die Beschriftung erscheint beim Überfahren als Schild daneben
  var railTip = null;
  function hideRailTip() { if (railTip) { railTip.remove(); railTip = null; } }
  document.addEventListener('mouseover', function (e) {
    var fade = isFade();
    var b = (fade || document.documentElement.classList.contains('jdx-flix')) && e.target.closest &&
      e.target.closest('.MuiAppBar-root .MuiToolbar-root > .MuiStack-root > :is(.MuiButton-root, .jdx-side-admin)');
    if (!b) { hideRailTip(); return; }
    var label = b.parentElement.firstElementChild === b ? (/^de/i.test(navigator.language || '') ? 'Startseite' : 'Home') : (b.textContent || '').trim();
    // Fade: ausgeklappt stehen die Namen schon in der Leiste
    if (!label || (fade && sideOpen())) { hideRailTip(); return; }
    var r = b.getBoundingClientRect();
    if (!railTip) { railTip = el('div', { class: 'jdx-rail-tip' }); document.body.appendChild(railTip); }
    railTip.textContent = label;
    railTip.style.left = (r.right + 14) + 'px';
    railTip.style.top = (r.top + r.height / 2) + 'px';
  });
  window.addEventListener('hashchange', hideRailTip);

  function schedulePlayerLayout() { if (!playerFrame) playerFrame = requestAnimationFrame(updatePlayerLayout); }
  window.addEventListener('resize', schedulePlayerLayout);

  // ======================================================== Fenster ohne Titelleiste (Windows-App)
  // Minimieren/Maximieren/Schließen sitzen in der Kopfleiste (bzw. im Player-Kopf). Verschieben über
  // die freie Fläche der Kopfleiste (Doppelklick = maximieren, Rechtsklick = Fenstermenü), Größe am
  // oberen Rand über einen schmalen Streifen; links/rechts/unten übernimmt Windows selbst.

  var WIN = { frameless: !!FEATURES.frameless, maximized: false, fullscreen: false };
  var WIN_ICONS = {
    min: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5h10" stroke="currentColor" stroke-width="1" fill="none"/></svg>',
    max: '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="0.5" y="0.5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1" fill="none"/></svg>',
    restore: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5V1.6c0-.6.5-1.1 1.1-1.1h4.8c.6 0 1.1.5 1.1 1.1v4.8c0 .6-.5 1.1-1.1 1.1H7.5" stroke="currentColor" stroke-width="1" fill="none"/><rect x="0.5" y="2.5" width="7" height="7" rx="1.2" stroke="currentColor" stroke-width="1" fill="none"/></svg>',
    close: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0.6 0.6l8.8 8.8M9.4 0.6L0.6 9.4" stroke="currentColor" stroke-width="1" fill="none"/></svg>'
  };
  var DRAG_ZONES = '.MuiAppBar-root .MuiToolbar-root, .osdHeader .videoOsd-appBar, .skinHeader .headerTop, #jdx-winctl-float';
  var NO_DRAG = 'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="menuitem"], [contenteditable], .MuiButtonBase-root, .MuiInputBase-root, .jdx-winctl';

  function winPost(action, extra) { var m = { jdx: 'win', action: action }; if (extra) Object.keys(extra).forEach(function (k) { m[k] = extra[k]; }); hostPost(m); }
  function winActive() { return WIN.frameless && FEATURES.frameless; }

  function buildWinControls() {
    var box = el('div', { class: 'jdx-winctl', role: 'group', 'aria-label': 'Fenster' });
    [['min', 'Minimieren', 'minimize'], ['max', 'Maximieren', 'maximize'], ['close', 'Schließen', 'close']].forEach(function (b) {
      var btn = el('button', { type: 'button', class: 'jdx-win-' + b[0], title: b[1], 'aria-label': b[1] });
      btn.innerHTML = WIN_ICONS[b[0]];
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); winPost(b[2]); });
      btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      box.appendChild(btn);
    });
    updateWinIcons(box);
    return box;
  }

  function updateWinIcons(scope) {
    (scope ? [scope] : document.querySelectorAll('.jdx-winctl')).forEach(function (box) {
      var b = box.querySelector('.jdx-win-max');
      if (!b) return;
      var restore = WIN.maximized || WIN.fullscreen;
      b.innerHTML = restore ? WIN_ICONS.restore : WIN_ICONS.max;
      b.title = WIN.fullscreen ? 'Vollbild beenden' : restore ? 'Verkleinern' : 'Maximieren';
    });
  }

  var winObserver = null, winObserved = null;
  function keepWinCtlLast(target) {
    var mine = target && target.querySelector(':scope > .jdx-winctl');
    if (mine && mine !== target.lastElementChild) target.appendChild(mine);
  }

  function ensureWindowControls() {
    var on = winActive();
    document.documentElement.classList.toggle('jdx-frameless', on);
    document.documentElement.classList.toggle('jdx-window-maximized', on && (WIN.maximized || WIN.fullscreen));
    if (!on) {
      document.querySelectorAll('.jdx-winctl, #jdx-winctl-float, .jdx-resize').forEach(function (n) { n.remove(); });
      return;
    }
    // Ziel: Player-Kopf > moderne Kopfleiste > klassische Kopfleiste > schwebend oben rechts
    var pick = function (sel) { return Array.prototype.filter.call(document.querySelectorAll(sel), isVisible)[0]; };
    var target = pick('.osdHeader .videoOsd-appBar') || pick('.osdHeader .headerTop') ||
      pick('.MuiAppBar-root .MuiToolbar-root') || pick('.skinHeader:not(.osdHeader) .headerRight');
    var existing = document.querySelectorAll('.jdx-winctl');
    var placed = false;
    existing.forEach(function (n) {
      var ok = target && n.parentNode === target && !placed && isVisible(n);
      if (ok) placed = true; else if (n.parentNode && n.parentNode.id !== 'jdx-winctl-float') n.remove();
    });
    var float = document.getElementById('jdx-winctl-float');
    if (target) {
      if (float) float.remove();
      if (!placed) target.appendChild(buildWinControls());
      // Jellyfin (React) hängt Elemente, die erst später erscheinen – z. B. den Benutzer-Button nach
      // dem Laden der Anmeldung –, hinter unsere Fenster-Buttons. Diese müssen immer ganz rechts stehen,
      // sonst zerfällt die rechte Insel und die Navigation rückt aus der Mitte.
      keepWinCtlLast(target);
      if (window.MutationObserver && winObserved !== target) {
        if (winObserver) winObserver.disconnect();
        winObserver = new MutationObserver(function () { keepWinCtlLast(winObserved); });
        winObserver.observe(target, { childList: true });
        winObserved = target;
      }
    } else if (!float && document.body) {
      float = el('div', { id: 'jdx-winctl-float' }, [buildWinControls()]);
      document.body.appendChild(float);
    }
    // schmaler Streifen oben zum Ändern der Größe (nicht im maximierten Zustand)
    if (!document.querySelector('.jdx-resize') && document.body) {
      [['top', 'jdx-resize-top'], ['topleft', 'jdx-resize-tl'], ['topright', 'jdx-resize-tr']].forEach(function (r) {
        var strip = el('div', { class: 'jdx-resize ' + r[1], 'aria-hidden': 'true' });
        strip.addEventListener('mousedown', function (e) { if (e.button === 0) { e.preventDefault(); winPost('resize', { edge: r[0] }); } });
        document.body.appendChild(strip);
      });
    }
  }

  // Liegt der Mausklick auf dem Logo der Leiste (Flix: in der Mitte, Kacheln: links)? Es ist das Pseudo-Element ::before der ersten
  // Kopfzeilen-Leiste, der Klick meldet daher die Leiste selbst; das Logo steht waagerecht und senkrecht mittig.
  function logoHit(e) {
    // In der Mitte liegt die gestreckte Box der Symbole rechts über der Leiste: auch ein Klick auf sie zählt,
    // solange er keinen Knopf trifft
    var t = e.target, tb = t && t.closest && t.closest('.MuiAppBar-root .MuiToolbar-root:not(.MuiToolbar-root + .MuiToolbar-root)');
    if (e.button !== 0 || !tb || (t !== tb && t.closest('button, a, [role="button"], .jdx-winctl'))) return false;
    var ps = getComputedStyle(tb, '::before');
    if (!ps.content || ps.content === 'none' || ps.display === 'none') return false;
    var r = tb.getBoundingClientRect();
    var w = parseFloat(ps.width) || 0, h = parseFloat(ps.height) || 0;
    // Flix: Logo mittig (position: absolute); Kacheln: Logo links im Fluss, nach dem Innenabstand der Leiste
    var x0 = ps.position === 'absolute' ? r.left + (r.width - w) / 2 : r.left + (parseFloat(getComputedStyle(tb).paddingLeft) || 0) + (parseFloat(ps.marginLeft) || 0);
    var y0 = r.top + (r.height - h) / 2;
    return e.clientX >= x0 && e.clientX <= x0 + w && e.clientY >= y0 && e.clientY <= y0 + h;
  }

  var lastDown = { t: 0, x: 0, y: 0 };
  document.addEventListener('mousedown', function (e) {
    if (!winActive() || e.button !== 0) return;
    if (logoHit(e)) return;   // Logo: kein Verschieben, sonst übernimmt Windows die Maus und der Klick (Neuladen) kommt nie an
    var zone = e.target.closest && e.target.closest(DRAG_ZONES);
    if (!zone || e.target.closest(NO_DRAG)) return;
    e.preventDefault();
    var now = Date.now();
    var dbl = now - lastDown.t < 450 && Math.abs(e.screenX - lastDown.x) < 6 && Math.abs(e.screenY - lastDown.y) < 6;
    lastDown = dbl ? { t: 0, x: 0, y: 0 } : { t: now, x: e.screenX, y: e.screenY };
    winPost(dbl ? 'maximize' : 'drag');
  }, true);
  document.addEventListener('contextmenu', function (e) {
    if (!winActive()) return;
    var zone = e.target.closest && e.target.closest(DRAG_ZONES);
    if (!zone || e.target.closest(NO_DRAG)) return;
    e.preventDefault();
    if (isFade()) { openWindowMenu(e.clientX, e.clientY); return; }
    winPost('menu');
  }, true);

  // ======================================================== Kontextmenü im Design Fade
  // Rechtsklick auf freie Fläche, Text, Links, Bilder und Felder: Die App schickt die Einträge (ctx-menu), hier werden sie
  // gezeichnet; zurück geht nur die Nummer des gewählten Eintrags, ausgeführt wird er von der App. Der Fokus bleibt dabei im
  // Feld, sonst ginge „Einfügen“ ins Leere. Rechtsklick auf die Kopfleiste: dasselbe Menü mit den Fensterbefehlen.

  var CTX = { el: null, box: null, pick: null, at: { t: 0, x: 0, y: 0 } };
  var CTX_ICONS = {
    back: 'arrow_back', forward: 'arrow_forward', reload: 'refresh', undo: 'undo', redo: 'redo', cut: 'content_cut', copy: 'content_copy',
    paste: 'content_paste', pasteandmatchstyle: 'content_paste', selectall: 'select_all', copyimage: 'content_copy', copyimagelocation: 'link',
    saveimageas: 'save_alt', savelinkas: 'save_alt', saveas: 'save_alt', savemediaas: 'save_alt', openlinkinnewwindow: 'open_in_new', copylinklocation: 'link', copylinktohighlight: 'link',
    print: 'print', share: 'share', inspectelement: 'code', emoji: 'mood',
    'win-max': 'crop_square', 'win-restore': 'filter_none', 'win-min': 'remove', 'win-close': 'close',
    screenshot: 'crop', adminbereich: 'dashboard', 'client-einstellungen': 'settings'
  };
  document.addEventListener('contextmenu', function (e) { CTX.at = { t: Date.now(), x: e.clientX, y: e.clientY }; }, true);

  function closeCtx(id) {
    if (!CTX.el) return;
    var pick = CTX.pick;
    CTX.el.remove();
    CTX.el = CTX.box = CTX.pick = null;
    if (pick) pick(id == null ? null : id);
  }
  function ctxRows() { return [].filter.call(CTX.box.querySelectorAll('.jdx-ctx-row:not(.is-off)'), function (r) { return r.offsetParent !== null; }); }
  function ctxMark(row) {
    [].forEach.call(CTX.box.querySelectorAll('.is-active'), function (r) { if (r !== row) r.classList.remove('is-active'); });
    if (row) { row.classList.add('is-active'); }
  }
  function ctxPlace(x, y) {
    var b = CTX.box, w = b.offsetWidth, h = b.offsetHeight, m = 8;
    var top = y + h + m <= innerHeight ? y : (y - h >= m ? y - h : innerHeight - h - m);
    b.style.left = Math.max(m, Math.min(x, innerWidth - w - m)) + 'px';
    b.style.top = Math.max(m, top) + 'px';
  }
  // „ALT+NACH-RECHTS-TASTE“ -> „Alt+→“
  function ctxKey(k) {
    return String(k || '').split('+').map(function (p) {
      if (/links|left/i.test(p)) return '←';
      if (/rechts|right/i.test(p)) return '→';
      if (/^umschalt/i.test(p)) return 'Umschalt';
      return p.length > 1 ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p;
    }).join('+');
  }
  function ctxFill(parent, items) {
    items.forEach(function (it) {
      if (it.kind === 'Separator') { parent.appendChild(el('div', { class: 'jdx-ctx-sep', role: 'separator' })); return; }
      var name = String(it.name || '').toLowerCase(), sub = it.kind === 'Submenu';
      var ico = it.checked ? 'check' : CTX_ICONS[name] || CTX_ICONS[String(it.label).toLowerCase()];
      var row = el('div', { class: 'jdx-ctx-row' + (it.on === false ? ' is-off' : ''), role: 'menuitem' }, [
        ico ? icon(ico) : el('span', { class: 'jdx-ctx-noicon' }),
        el('span', { class: 'jdx-ctx-label', text: it.label }),
        sub ? icon('expand_more') : el('span', { class: 'jdx-ctx-key', text: ctxKey(it.key) })
      ]);
      if (it.on === false) row.setAttribute('aria-disabled', 'true');
      parent.appendChild(row);
      var kids = null;
      if (sub) { kids = el('div', { class: 'jdx-ctx-sub' }); kids.hidden = true; ctxFill(kids, it.items || []); parent.appendChild(kids); }
      row.addEventListener('mousemove', function () { ctxMark(it.on === false ? null : row); });
      row.addEventListener('click', function () {
        if (it.on === false) return;
        if (!sub) { closeCtx(it.id); return; }
        kids.hidden = !kids.hidden;
        row.classList.toggle('is-open', !kids.hidden);
        ctxPlace(parseFloat(CTX.box.style.left), parseFloat(CTX.box.style.top));
      });
    });
  }
  // pick(id) wird genau einmal gerufen, ohne Auswahl mit null
  function openCtx(items, x, y, pick) {
    closeCtx();
    var box = el('div', { class: 'jdx-ctx-box', role: 'menu' });
    var wrap = el('div', { class: 'jdx-ctx', popover: 'manual' }, [box]);
    CTX.el = wrap; CTX.box = box; CTX.pick = pick;
    ctxFill(box, items);
    // Fokus und Markierung der Seite behalten; Klick daneben schließt nur das Menü
    wrap.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); if (e.target === wrap) closeCtx(); });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); });
    wrap.addEventListener('click', function (e) { e.stopPropagation(); });
    wrap.addEventListener('mouseleave', function () { if (CTX.box) ctxMark(null); });
    document.body.appendChild(wrap);
    if (wrap.showPopover) wrap.showPopover();   // oberste Ebene: auch über Dialogen und im Vollbild
    ctxPlace(x, y);
  }
  window.addEventListener('keydown', function (e) {
    if (!CTX.el) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var rows = ctxRows(), i = rows.indexOf(CTX.box.querySelector('.is-active')), n = -1;
    if (e.key === 'Escape' || e.key === 'Tab') { closeCtx(); return; }
    if (e.key === 'Enter' || e.key === ' ') { if (rows[i]) rows[i].click(); return; }
    if (e.key === 'ArrowDown') n = (i + 1) % rows.length;
    else if (e.key === 'ArrowUp') n = i <= 0 ? rows.length - 1 : i - 1;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = rows.length - 1;
    if (rows[n]) { ctxMark(rows[n]); rows[n].scrollIntoView({ block: 'nearest' }); }
  }, true);
  window.addEventListener('wheel', function (e) { if (CTX.el && !CTX.box.contains(e.target)) closeCtx(); }, { capture: true, passive: true });
  ['blur', 'resize', 'hashchange', 'pagehide'].forEach(function (n) { window.addEventListener(n, function () { closeCtx(); }); });

  // Menü der App (MainForm.cs, ShowPageMenu)
  function onCtxMenu(m) {
    var done = function (id) { hostPost({ jdx: 'ctx', seq: m.seq, id: id }); };
    var p = Date.now() - CTX.at.t < 1500 ? CTX.at : { x: m.x / devicePixelRatio, y: m.y / devicePixelRatio };
    try { openCtx(m.items || [], p.x, p.y, done); }
    catch (e) { console.warn('JellyDrax Kontextmenü', e); if (CTX.el) closeCtx(); else done(null); }
  }
  // Der App vorab sagen, ob das Design das Menü selbst zeichnet (Fade) und ob der Eintrag „Adminbereich“ dazugehört:
  // So muss sie beim Rechtsklick nicht erst nachfragen
  var menuSent = '';
  function reportMenu() {
    var own = isFade(), admin = isAdmin(), k = own + '|' + admin;
    if (k === menuSent) return;
    menuSent = k;
    hostPost({ jdx: 'ctx-state', own: own, admin: admin });
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) menuSent = ''; });   // zurückgeholte Seite: neu melden
  function openWindowMenu(x, y) {
    openCtx([
      { id: 'maximize', kind: 'Command', label: WIN.maximized || WIN.fullscreen ? 'Wiederherstellen' : 'Maximieren', name: WIN.maximized || WIN.fullscreen ? 'win-restore' : 'win-max' },
      { id: 'minimize', kind: 'Command', label: 'Minimieren', name: 'win-min' },
      { kind: 'Separator' },
      { id: 'close', kind: 'Command', label: 'Schließen', name: 'win-close', key: 'Alt+F4' }
    ], x, y, function (id) { winPost('menu-open', { value: false }); if (id) winPost(id); });
    winPost('menu-open', { value: true });   // Esc schließt dann nur das Menü, nicht das Vollbild
  }

  function onWinState(m) {
    WIN.frameless = !!m.frameless && !!FEATURES.frameless;
    if (migratedToFlix) {   // Flix ist als Glasfenster gestaltet (wie beim Auswählen des Themes)
      migratedToFlix = false;
      if (FEATURES.frameless && !WIN.frameless) winPost('set-frameless', { value: true });
    }
    WIN.maximized = !!m.maximized;
    WIN.fullscreen = !!m.fullscreen;
    ensureWindowControls();
    updateWinIcons();
    schedulePlayerLayout();
    if (activeTab === 'advanced' && document.getElementById('jdx-settings')) renderTab();
  }

  // ======================================================== Updates (Windows-App)

  var UPD = { state: 'idle' };

  function hostPost(msg) { try { if (HOST) HOST.postMessage(msg); } catch (e) { /* ignorieren */ } }

  function onUpdateMessage(m) {
    UPD = m;
    var btn = document.querySelector('.jdx-toolbarBtn, .jdx-headerBtn');
    document.querySelectorAll('.jdx-toolbarBtn, .jdx-headerBtn').forEach(function (b) { b.classList.toggle('jdx-has-update', m.state === 'available'); });
    if (m.state === 'available') showUpdateToast();
    else { var t = document.getElementById('jdx-update-toast'); if (t && m.state !== 'downloading' && m.state !== 'installing') t.remove(); }
    if (activeTab === 'updates' && document.getElementById('jdx-settings')) renderTab();
    return btn;
  }

  function showUpdateToast() {
    if (document.getElementById('jdx-update-toast') || document.getElementById('jdx-settings')) return;
    var key = 'jdx-update-later-' + UPD.latest;
    try { if (sessionStorage.getItem(key)) return; } catch (e) { /* ignorieren */ }
    var t = el('div', { id: 'jdx-update-toast', role: 'status' }, [
      el('div', null, [el('b', { text: 'JellyDrax ' + UPD.latest + ' ist verfügbar' }), el('small', { text: 'Installiert: ' + (UPD.current || VERSION) })]),
      el('button', { type: 'button', class: 'primary', text: 'Aktualisieren', onclick: function () { t.remove(); openSettings('updates'); } }),
      el('button', { type: 'button', text: 'Später', onclick: function () { try { sessionStorage.setItem(key, '1'); } catch (e) { /* ignorieren */ } t.remove(); } })
    ]);
    document.body.appendChild(t);
  }

  function checkUpdates() { UPD = Object.assign({}, UPD, { state: 'checking' }); if (activeTab === 'updates') renderTab(); hostPost({ jdx: 'update-check' }); }

  // Release-Notizen (Markdown) einfach lesbar machen
  function plainNotes(md) {
    return String(md || '').split(/\r?\n/).map(function (l) {
      if (/^\s*\|?\s*-{3,}/.test(l)) return null;
      l = l.replace(/^#{1,6}\s*/, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      if (/^\s*\|/.test(l)) l = l.replace(/^\s*\|\s*|\s*\|\s*$/g, '').split(/\s*\|\s*/).join(' · ');
      return l.replace(/^\s*[-*]\s+/, '• ');
    }).filter(function (l) { return l !== null; }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function renderUpdatesTab(add) {
    var u = UPD;
    add(row('Installierte Version', null, el('strong', { text: u.current || VERSION })));
    var status = {
      idle: 'Noch nicht geprüft.',
      checking: 'Suche nach Updates …',
      none: '✓ JellyDrax ist auf dem neuesten Stand' + (u.latest ? ' (' + u.latest + ').' : '.'),
      available: 'Version ' + u.latest + ' ist verfügbar.',
      downloading: 'Lade Version ' + u.latest + ' herunter … ' + Math.round(u.percent || 0) + ' %',
      installing: 'Installiere Version ' + u.latest + ' – JellyDrax startet gleich neu …',
      error: '✗ ' + (u.error || 'Unbekannter Fehler')
    }[u.state] || '';
    var busy = u.state === 'checking' || u.state === 'downloading' || u.state === 'installing';
    var checkBtn = el('button', { class: 'jdx-b', type: 'button', text: 'Nach Updates suchen', onclick: checkUpdates });
    if (busy) checkBtn.disabled = true;
    add(el('div', { class: 'jdx-row' }, [el('label', null, ['Status', el('small', { text: status })]), checkBtn]));

    if (u.state === 'available' || u.state === 'downloading' || u.state === 'installing') {
      var card = el('div', { class: 'jdx-update-card' }, [el('h4', { text: 'JellyDrax ' + u.latest })]);
      if (u.notes) card.appendChild(el('div', { class: 'jdx-update-notes', text: plainNotes(u.notes) }));
      if (u.state === 'downloading') {
        var bar = el('i'); bar.style.transform = 'scaleX(' + Math.min(1, (u.percent || 0) / 100) + ')';
        card.appendChild(el('div', { class: 'jdx-progress' }, [bar]));
      }
      var btns = el('div', { class: 'jdx-buttons' });
      var go = el('button', { class: 'jdx-b primary', type: 'button', text: u.mode === 'portable' ? 'Jetzt aktualisieren (EXE ersetzen)' : 'Jetzt aktualisieren', onclick: function () { hostPost({ jdx: 'update-install' }); } });
      if (u.state !== 'available') go.disabled = true;
      btns.appendChild(go);
      if (u.url) btns.appendChild(el('button', { class: 'jdx-b', type: 'button', text: 'Auf GitHub ansehen', onclick: function () { window.open(u.url, '_blank'); } }));
      card.appendChild(btns);
      card.appendChild(el('small', { text: 'Die Datei wird von GitHub geladen, per SHA-256 geprüft und installiert. Einstellungen und Anmeldung bleiben erhalten.' }));
      add(card);
    }

    add(el('h3', { text: 'Einstellungen' }));
    var auto = el('input', { type: 'checkbox' });
    auto.checked = u.auto !== false;
    auto.addEventListener('change', function () { hostPost({ jdx: 'update-settings', auto: auto.checked }); });
    add(row('Beim Start automatisch prüfen', 'Höchstens alle 12 Stunden; bei einer neuen Version erscheint ein Hinweis', el('span', { class: 'jdx-switch' }, [auto, el('span')])));
  }

  // ======================================================== Bewertungen
  // IMDb / Rotten Tomatoes / Metacritic über die OMDb-API (eigener, kostenloser Schlüssel nötig).
  // Ohne Schlüssel: Kritiker-Wertung (Rotten Tomatoes) und Community-Wertung aus Jellyfin.

  var fetchSeq = 0, fetchWaiters = {};
  if (HOST) {
    HOST.addEventListener('message', function (ev) {
      var m = ev.data;
      if (m && m.jdx === 'update') { onUpdateMessage(m); return; }
      if (m && m.jdx === 'win-state') { onWinState(m); return; }
      if (m && m.jdx === 'ctx-menu') { onCtxMenu(m); return; }
      if (!m || m.jdx !== 'fetchResult' || !fetchWaiters[m.id]) return;
      var w = fetchWaiters[m.id]; delete fetchWaiters[m.id];
      m.ok ? w.resolve(m.body) : w.reject(new Error(m.error || ('HTTP ' + m.status)));
    });
  }

  // Abruf über die Desktop-App (kein CORS-Problem), sonst direkt
  function hostFetchJson(url) {
    if (HOST) {
      return new Promise(function (resolve, reject) {
        var id = 'f' + (++fetchSeq);
        fetchWaiters[id] = { resolve: resolve, reject: reject };
        HOST.postMessage({ jdx: 'fetch', id: id, url: url });
        setTimeout(function () { if (fetchWaiters[id]) { delete fetchWaiters[id]; reject(new Error('Zeitüberschreitung')); } }, 15000);
      }).then(function (body) { return JSON.parse(body); });
    }
    return fetch(url).then(function (r) { return r.json(); });
  }

  var omdbMem = {}, omdbPending = {};
  // abgelaufene Bewertungen aus dem localStorage entfernen (sonst wächst er mit jedem Titel, bis das
  // Speicherlimit erreicht ist und auch die Einstellungen nicht mehr gesichert werden)
  try {
    for (var oi = localStorage.length - 1; oi >= 0; oi--) {
      var ok = localStorage.key(oi);
      if (!ok || ok.indexOf('jdx-omdb-') !== 0) continue;
      var oc = null;
      try { oc = JSON.parse(localStorage.getItem(ok)); } catch (e) { /* defekt -> entfernen */ }
      if (!oc || !oc.t || Date.now() - oc.t > (oc.d ? 14 : 1) * 864e5) localStorage.removeItem(ok);
    }
  } catch (e) { /* ohne localStorage */ }
  function omdbUrl(imdb, key) { return 'https://www.omdbapi.com/?i=' + encodeURIComponent(imdb) + '&apikey=' + encodeURIComponent(key); }

  function getOmdb(imdb) {
    var key = (S.ratings.omdbKey || '').trim();
    if (!key || !imdb) return Promise.resolve(null);
    if (omdbMem[imdb] !== undefined) return Promise.resolve(omdbMem[imdb]);
    try {
      var c = JSON.parse(localStorage.getItem('jdx-omdb-' + imdb) || 'null');
      if (c && Date.now() - c.t < (c.d ? 14 : 1) * 864e5) { omdbMem[imdb] = c.d; return Promise.resolve(c.d); }
    } catch (e) { /* ignorieren */ }
    if (omdbPending[imdb]) return omdbPending[imdb];
    omdbPending[imdb] = hostFetchJson(omdbUrl(imdb, key)).then(function (d) {
      var data = d && d.Response === 'True' ? d : null;
      omdbMem[imdb] = data;
      try { localStorage.setItem('jdx-omdb-' + imdb, JSON.stringify({ t: Date.now(), d: data })); } catch (e) { /* ignorieren */ }
      return data;
    }).catch(function () { return null; }).then(function (d) { delete omdbPending[imdb]; return d; });
    return omdbPending[imdb];
  }

  function ratingList(item, omdb) {
    var r = S.ratings, out = [];
    var find = function (src) {
      var x = omdb && (omdb.Ratings || []).filter(function (q) { return q.Source === src; })[0];
      return x && x.Value;
    };
    if (r.imdb && omdb && omdb.imdbRating && omdb.imdbRating !== 'N/A') out.push({ k: 'imdb', v: omdb.imdbRating });
    if (r.rt) {
      var rt = find('Rotten Tomatoes');
      var rtv = rt ? parseInt(rt, 10) : item.CriticRating;
      if (rtv || rtv === 0) out.push({ k: 'rt', v: rtv + '%', fresh: rtv >= 60 });
    }
    if (r.mc) {
      var mc = omdb && omdb.Metascore && omdb.Metascore !== 'N/A' ? parseInt(omdb.Metascore, 10) : null;
      if (mc || mc === 0) out.push({ k: 'mc', v: String(mc), level: mc >= 61 ? 'good' : mc >= 40 ? 'mixed' : 'bad' });
    }
    // Community-Bewertung: wenn gewünscht – oder als Ersatz für IMDb, solange kein OMDb-Schlüssel eingetragen ist
    var noKey = !(S.ratings.omdbKey || '').trim();
    if ((r.community || (r.imdb && noKey)) && item.CommunityRating) out.push({ k: 'star', v: item.CommunityRating.toFixed(1) });
    return out;
  }

  var TOMATO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fa320a" d="M12 6.5c4.7 0 8.5 3.1 8.5 7.2S16.7 21 12 21s-8.5-3.2-8.5-7.3S7.3 6.5 12 6.5z"/><path fill="#00912d" d="M12.4 7.3c.9-1.8 2.7-2.6 4.7-2.2-1 .9-2.2 1.4-3.5 1.6 1.4.1 2.6.6 3.4 1.5-1.6.1-3-.2-4.3-.9-.6 1.2-1.5 2-2.8 2.3.4-.9.8-1.6 1.4-2.2-1.2 0-2.3-.3-3.3-.9 1.4-.6 2.9-.5 4.4.8z"/></svg>';
  var SPLAT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#0ac855" d="M12 3.5c1.4 1.6 1.9 3 1.6 4.4 1.3-1.4 3-2 5-1.6-1.2 1.2-1.6 2.5-1.3 3.8 1.5-.2 2.9.3 4.2 1.5-1.6.5-2.6 1.4-3 2.7 1.1.9 1.6 2.1 1.5 3.6-1.5-.8-2.9-.9-4.2-.3-.1 1.5-.8 2.6-2 3.4-.5-1.4-1.4-2.3-2.8-2.6-1 1.1-2.3 1.6-3.9 1.5.6-1.3.6-2.6 0-3.8-1.5.2-2.8-.2-3.9-1.3 1.4-.6 2.3-1.5 2.6-2.8-1.2-.8-1.8-2-1.8-3.5 1.5.5 2.9.4 4.1-.4-.2-1.6.4-3 1.9-4.6z"/></svg>';

  function renderRatings(box, list) {
    box.textContent = '';
    list.forEach(function (r) {
      var b;
      if (r.k === 'imdb') b = el('span', { class: 'jdx-rating jdx-r-imdb', title: 'IMDb' }, [el('b', { text: 'IMDb' }), r.v]);
      else if (r.k === 'rt') {
        b = el('span', { class: 'jdx-rating jdx-r-rt' + (r.fresh ? '' : ' is-rotten'), title: 'Rotten Tomatoes' });
        var ic = el('i'); ic.innerHTML = r.fresh ? TOMATO_SVG : SPLAT_SVG; b.appendChild(ic); b.appendChild(document.createTextNode(r.v));
      } else if (r.k === 'mc') b = el('span', { class: 'jdx-rating jdx-r-mc', title: 'Metacritic' }, [el('b', { class: 'is-' + r.level, text: r.v }), 'Metacritic']);
      else b = el('span', { class: 'jdx-rating jdx-r-star', title: 'Community-Bewertung' }, ['★ ' + r.v]);
      box.appendChild(b);
    });
    box.classList.toggle('jdx-hidden', !list.length);
  }

  function imdbOf(item) { var p = item.ProviderIds || {}; return p.Imdb || p.IMDB || p.imdb || null; }

  function fillRatings(box, item) {
    renderRatings(box, ratingList(item, null));
    var imdb = imdbOf(item);
    if (!imdb || !(S.ratings.imdb || S.ratings.rt || S.ratings.mc)) return;
    getOmdb(imdb).then(function (d) { if (d && box.isConnected) renderRatings(box, ratingList(item, d)); });
  }

  // Bewertungen auf Film- und Serienseiten
  var detailItemCache = {}, detailItemOrder = [], noRatingIds = {};
  // Eintrag einer Detailseite: Bewertungen und Hintergrund fragen gleichzeitig – nur ein Abruf je Titel.
  // Der Zwischenspeicher hält die letzten 60 Titel (vorher wuchs er mit jeder besuchten Seite).
  function detailItem(a, uid, id) {
    if (detailItemCache[id]) return detailItemCache[id];
    var p = detailItemCache[id] = a.getItem(uid, id);
    p.catch(function () { if (detailItemCache[id] === p) delete detailItemCache[id]; });
    detailItemOrder.push(id);
    while (detailItemOrder.length > 60) delete detailItemCache[detailItemOrder.shift()];
    return p;
  }
  function ensureDetailRatings() {
    if (!S.ratings.onDetails) { document.querySelectorAll('.jdx-detail-ratings').forEach(function (n) { n.remove(); }); return; }
    var page = Array.prototype.filter.call(document.querySelectorAll('.itemDetailPage'), function (p) { return !p.classList.contains('hide') && p.getClientRects().length; })[0];
    if (!page) return;
    var m = /[?&]id=([0-9a-f]{32})/i.exec(location.href);
    if (!m) return;
    var id = m[1].toLowerCase();
    if (noRatingIds[id]) return;
    var host = page.querySelector('.itemMiscInfo-primary') || page.querySelector('.itemMiscInfo');
    if (!host || !host.parentNode) return;
    var box = page.querySelector('.jdx-detail-ratings');
    if (box && box.getAttribute('data-id') === id && box.previousElementSibling === host) return;
    if (box) box.remove();
    box = el('div', { class: 'jdx-detail-ratings jdx-ratings', 'data-id': id });
    host.parentNode.insertBefore(box, host.nextSibling);
    var a = api(), uid = userId();
    if (!a || !uid) return;
    var load = detailItem(a, uid, id);
    load.then(function (item) {
      if (!item || ['Movie', 'Series', 'Episode', 'Season'].indexOf(item.Type) < 0) { noRatingIds[id] = true; box.remove(); return; }
      fillRatings(box, item);
    }).catch(function () { box.remove(); });
  }

  // Film- und Serienseiten im Flix-Design (Layouts per CSS über data-jdx-detail): Das Skript liefert nur
  // Hilfswerte – Hintergrundbild (Jellyfin zeigt es nur mit seiner Option „Detail-Banner“), Querformat-Bild,
  // Logo vorhanden, Beschriftung von „Abspielen“ und die Genres als Chips. Jellyfins Aufbau bleibt unverändert.
  function detailPage() {
    return Array.prototype.filter.call(document.querySelectorAll('.itemDetailPage'), function (p) { return !p.classList.contains('hide') && p.getClientRects().length; })[0];
  }
  function detailImageUrl(item) {
    var a = api();
    if (!a || !item) return '';
    var o = { maxWidth: 1920, quality: 90 };
    if (item.BackdropImageTags && item.BackdropImageTags.length) return a.getScaledImageUrl(item.Id, Object.assign({ type: 'Backdrop', tag: item.BackdropImageTags[0] }, o));
    if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) return a.getScaledImageUrl(item.ParentBackdropItemId, Object.assign({ type: 'Backdrop', tag: item.ParentBackdropImageTags[0] }, o));
    if (item.ImageTags && item.ImageTags.Thumb) return a.getScaledImageUrl(item.Id, Object.assign({ type: 'Thumb', tag: item.ImageTags.Thumb }, o));
    if (item.ImageTags && item.ImageTags.Primary) return a.getScaledImageUrl(item.Id, Object.assign({ type: 'Primary', tag: item.ImageTags.Primary }, o));
    return '';
  }
  // „Mehr anzeigen“: Jellyfin misst die Handlung beim Aufbau, manchmal bevor sie ihre Breite hat, und blendet den Knopf
  // dann aus, obwohl der Text gekürzt ist
  function fadeMore() {
    var page = isFade() && detailPage(), text = page && page.querySelector('.overview.detail-clamp-text'), more = page && page.querySelector('.overview-expand.hide');
    if (text && more && text.offsetHeight && text.scrollHeight - text.offsetHeight > 2) more.classList.remove('hide');
  }
  function decorateDetailPage() {
    fadeMore();
    var page = detailPage();
    if (!page) return;
    var m = /[?&]id=([0-9a-f]{32})/i.exec(location.href);
    var id = m ? m[1].toLowerCase() : '';
    var card = page.querySelector('.detailImageContainer.hide-mobile .card');
    var wide = !!card && !/portraitCard|squareCard/.test(card.className);
    page.classList.toggle('jdx-detail-wide', wide);
    page.classList.toggle('jdx-detail-square', !!card && /squareCard/.test(card.className));
    // ohne eigenes Bild zeigt Jellyfin nur eine leere Fläche mit Symbol – dann kein Poster. Jellyfin lädt das
    // Poster verzögert (data-src), erst wenn es sichtbar ist: ein noch nicht geladenes Bild zählt daher mit,
    // sonst bliebe es ausgeblendet und würde nie geladen.
    var hasImg = (!!card && !!card.querySelector('.cardImageContainer[style*="url("], .cardImageContainer[data-src]:not([data-src=""]), .lazy[data-src]:not([data-src=""]), img[src]:not([src=""])')) ||
      page.getAttribute('data-jdx-poster') === '1';
    page.classList.toggle('jdx-detail-noposter', !hasImg);
    var logo = page.querySelector('.detailLogo');
    var hasLogo = !!logo && !logo.classList.contains('hide') && /url\(/.test(logo.style.backgroundImage || '');
    page.classList.toggle('jdx-detail-logo', hasLogo);
    // Logo statt Titel nur bei Filmen und Serien (bei Episoden steht dort der Serien-Name, der Titel bleibt)
    page.classList.toggle('jdx-detail-titlelogo', hasLogo && /^(Movie|Series|BoxSet)$/.test(page.getAttribute('data-jdx-type') || ''));
    // Logo-Adresse für das Design Kacheln: dort ersetzt das Logo den Titeltext im großen Bild
    var lv = hasLogo ? logo.style.backgroundImage : '';
    if (page.style.getPropertyValue('--jdx-title-logo') !== lv) { if (lv) page.style.setProperty('--jdx-title-logo', lv); else page.style.removeProperty('--jdx-title-logo'); }
    var play = page.querySelector('.mainDetailButtons .btnPlay');
    if (play) { var lb = play.title || 'Abspielen'; if (play.getAttribute('data-jdx-label') !== lb) play.setAttribute('data-jdx-label', lb); }
    // Genres aus Jellyfins Detailgruppe als Chips unter die Infozeile
    var info = page.querySelector('.detailRibbon .infoWrapper');
    if (info) {
      var links = [];
      page.querySelectorAll('.itemDetailsGroup .detailsGroupItem').forEach(function (g) {
        var l = g.querySelector('.label');
        if (l && /^(genres?|genre)$/i.test(l.textContent.trim())) { links = Array.prototype.slice.call(g.querySelectorAll('a[href]')); g.classList.add('jdx-dg-genres'); }
      });
      var key = links.map(function (a) { return a.getAttribute('href'); }).join('|');
      var box = info.querySelector('.jdx-detail-genres');
      if (!links.length) { if (box) box.remove(); }
      else if (!box || box.getAttribute('data-key') !== key) {
        if (box) box.remove();
        box = el('div', { class: 'jdx-detail-genres', 'data-key': key });
        links.slice(0, 5).forEach(function (a) { box.appendChild(el('a', { class: 'jdx-detail-genre', href: a.getAttribute('href'), text: a.textContent.trim() })); });
        info.appendChild(box);
      }
    }
    fitCards(page);
    if (!id || page.getAttribute('data-jdx-bg-id') === id) return;
    var a = api(), uid = userId();
    if (!a || !uid) return;
    page.setAttribute('data-jdx-bg-id', id);
    // Typ des vorigen Titels sofort verwerfen (Jellyfin verwendet die Seite wieder); bis der neue geladen ist,
    // gilt „unbekannt“ – Duo blendet den Namen dann aus, statt ihn kurz aufblitzen zu lassen
    page.removeAttribute('data-jdx-type');
    var load = detailItem(a, uid, id);
    load.then(function (item) {
      if (page.getAttribute('data-jdx-bg-id') !== id) return;
      var url = detailImageUrl(item);
      if (url) page.style.setProperty('--jdx-detail-bg', 'url("' + url.replace(/"/g, '%22') + '")');
      else page.style.removeProperty('--jdx-detail-bg');
      page.classList.toggle('jdx-detail-nobg', !url);
      var prim = item && ((item.ImageTags && item.ImageTags.Primary) || (item.Type === 'Episode' && item.SeriesPrimaryImageTag));
      page.setAttribute('data-jdx-poster', prim ? '1' : '0');
      page.setAttribute('data-jdx-type', (item && item.Type) || '');
    }).catch(function () { page.removeAttribute('data-jdx-bg-id'); });
  }

  function testOmdbKey(out) {
    var key = (S.ratings.omdbKey || '').trim();
    if (!key) { out.textContent = 'Bitte zuerst einen Schlüssel eintragen.'; return; }
    out.textContent = 'Prüfe …';
    hostFetchJson(omdbUrl('tt0084726', key)).then(function (d) {
      out.textContent = d && d.Response === 'True' ? '✓ Schlüssel funktioniert (Test: ' + d.Title + ', IMDb ' + d.imdbRating + ')' : '✗ ' + ((d && d.Error) || 'Ungültige Antwort');
      if (d && d.Response === 'True') { omdbMem = {}; refreshMediaBar(true); }
    }).catch(function (e) { out.textContent = '✗ ' + e.message; });
  }

  // ======================================================== Media Bar

  var MB = { reco: null, recoKey: '', recoP: null, inView: true, el: null, items: [], idx: 0, key: '', loadedAt: 0, timer: null, timerEnd: 0, remaining: 0, paused: false, hovering: false, visible: false, loading: false, trailerTimer: null, muted: true };

  function api() { return window.ApiClient; }
  function userId() { try { return api() && api().getCurrentUserId(); } catch (e) { return null; } }

  function homeTab() {
    var page = document.querySelector('#indexPage:not(.hide)');
    return page ? page.querySelector('#homeTab') : null;
  }
  // Startseite sichtbar (aktive Registerkarte, Seite nicht ausgeblendet)? Über die Klassen statt offsetParent:
  // Das erzwingt kein Layout, wenn der Takt läuft, während Jellyfin gerade eine Seite aufbaut.
  function tabShown(tab) { return !!tab && tab.classList.contains('is-active') && !tab.closest('.hide'); }

  function imageUrl(item, type, opts) {
    var a = api();
    var tag = type === 'Backdrop' ? (item.BackdropImageTags || [])[0] : (item.ImageTags || {})[type];
    if (!tag) return null;
    var o = { type: type, tag: tag, quality: 90 };
    Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
    if (type === 'Backdrop') o.index = 0;
    return a.getScaledImageUrl(item.Id, o);
  }

  function itemsQuery() {
    var m = S.mediaBar;
    var q = {
      IncludeItemTypes: (m.types && m.types.length ? m.types : ['Movie', 'Series']).join(','),
      Recursive: true,
      Limit: Math.max(m.count * 2, 20),
      ImageTypes: 'Backdrop',
      Fields: 'Overview,Genres,CommunityRating,CriticRating,OfficialRating,ProductionYear,RunTimeTicks,RemoteTrailers,LocalTrailerCount,Taglines,ChildCount',
      EnableImageTypes: 'Backdrop,Logo,Primary',
      ImageTypeLimit: 1,
      EnableUserData: true,
      IsMissing: false
    };
    switch (m.source) {
      case 'latest': q.SortBy = 'DateCreated'; q.SortOrder = 'Descending'; break;
      case 'toprated': q.SortBy = 'CommunityRating,Random'; q.SortOrder = 'Descending'; q.MinCommunityRating = 7; break;
      case 'favorites': q.SortBy = 'Random'; q.Filters = 'IsFavorite'; break;
      case 'unwatched': q.SortBy = 'Random'; q.Filters = 'IsUnplayed'; break;
      case 'released': q.SortBy = 'PremiereDate'; q.SortOrder = 'Descending'; break;
      default: q.SortBy = 'Random';
    }
    return q;
  }

  function loadItems() {
    var a = api(), uid = userId();
    if (!a || !uid) return Promise.resolve([]);
    return a.getItems(uid, itemsQuery()).then(function (r) {
      var items = (r && r.Items || []).filter(function (i) { return i.BackdropImageTags && i.BackdropImageTags.length; });
      // Stil „Duo“: die Empfehlung links nicht noch einmal in der Media Bar zeigen
      if (isDuo() && MB.reco && items.length > 1) items = items.filter(function (i) { return i.Id !== MB.reco.Id; });
      return items.slice(0, S.mediaBar.count);
    });
  }

  // Vorrat: die nächste Auswahl liegt samt Bildern schon bereit. Sonst wartet jeder Start auf die Abfrage und auf Bilder, die der
  // Server für diese Titel oft zum ersten Mal verkleinern muss (je Bild bis zu 2,5 s).
  var MB_STOCK = 'jellydrax-mb-next', MB_RANDOM = ['random', 'unwatched', 'favorites'];
  function mbStock(key) {
    try {
      var o = JSON.parse(localStorage.getItem(MB_STOCK) || 'null');
      return o && o.key === key && o.items && o.items.length && Date.now() - o.at < 14 * 864e5 ? o.items : null;
    } catch (e) { return null; }
  }
  function mbSame(a, b) { return a.length === b.length && a.every(function (x, i) { return x.Id === b[i].Id; }); }
  // alles, was man auf der Folie sieht und was sich zwischen zwei Starts ändern kann
  function mbSig(it) {
    var u = it.UserData || {};
    return [it.Id, it.Name, (it.BackdropImageTags || [])[0], (it.ImageTags || {}).Logo, it.ChildCount, !!u.IsFavorite, u.PlaybackPositionTicks > 0].join('|');
  }
  // Titel austauschen, ohne die sichtbare Folie anzufassen
  function mbSwap(items) {
    var cur = MB.items[MB.idx], keep = slides()[MB.idx], at = -1;
    if (!MB.el || !items.length) return;
    items.forEach(function (it, i) { if (cur && it.Id === cur.Id) at = i; });
    if (!keep || at < 0 || mbSig(items[at]) !== mbSig(cur)) { MB.items = items; renderSlides(); return; }
    items[at] = Object.assign(cur, items[at]);
    MB.items = items;
    MB.idx = at;
    var stage = keep.parentNode;
    Array.prototype.slice.call(stage.children).forEach(function (n) { if (n !== keep) n.remove(); });
    items.forEach(function (it, i) { if (i === at) stage.appendChild(keep); else stage.insertBefore(buildSlide(it, i), i < at ? keep : null); });
    keep.setAttribute('data-i', at);
    buildIndicators();
    updateIndicators();
    lazyNear();
  }
  // Stand der Titel aus dem Vorrat nachholen: Favorit, Fortsetzen, inzwischen gesehen oder gelöscht
  function mbCheck(key, stock) {
    var a = api(), uid = userId(), q = itemsQuery();
    ['SortBy', 'SortOrder', 'Filters', 'MinCommunityRating'].forEach(function (k) { delete q[k]; });
    q.Ids = stock.map(function (i) { return i.Id; }).join(',');
    q.Limit = stock.length;
    a.getItems(uid, q).then(function (r) {
      if (!MB.el || MB.key !== key || MB.items !== stock) return;
      var by = {}, src = S.mediaBar.source;
      (r && r.Items || []).forEach(function (i) { by[i.Id] = i; });
      var now = stock.map(function (i) { return by[i.Id]; }).filter(function (i) {
        var u = i && i.UserData || {};
        return i && i.BackdropImageTags && i.BackdropImageTags.length && !(src === 'unwatched' && u.Played) && !(src === 'favorites' && !u.IsFavorite) &&
          !(isDuo() && MB.reco && MB.reco.Id === i.Id && stock.length > 1);
      });
      if (!now.length) { refreshMediaBar(true); return; }
      if (now.map(mbSig).join() === stock.map(mbSig).join()) stock.forEach(function (i) { i.UserData = by[i.Id].UserData; });
      else mbSwap(now);
    }).catch(function () { /* der Vorrat bleibt stehen */ });
  }
  // Auswahl für den nächsten Start holen und ihre Bilder nacheinander laden, erst wenn die Startseite steht
  function mbPrepare(key) {
    clearTimeout(MB.prepT);
    var run = MB.prep = (MB.prep || 0) + 1;
    MB.prepT = setTimeout(function () {
      if (MB.key !== key || !userId()) return;
      loadItems().then(function (items) {
        if (run !== MB.prep || MB.key !== key || !items.length) return;
        try { localStorage.setItem(MB_STOCK, JSON.stringify({ key: key, at: Date.now(), items: items })); } catch (e) { return; }
        // feste Reihenfolge (neu, bestbewertet …): neue Titel gleich zeigen
        if (MB_RANDOM.indexOf(S.mediaBar.source) < 0 && MB.el && !mbSame(items, MB.items)) mbSwap(items.map(clone));
        var urls = [];
        // die ersten drei Folien, die beim Start gebraucht werden, zuerst
        items.slice(0, 2).concat(items.slice(-1), items.slice(2, -1)).forEach(function (it) {
          urls.push(imageUrl(it, 'Backdrop', { maxWidth: 1920 }));
          if (S.mediaBar.showLogo) urls.push(imageUrl(it, 'Logo', { maxWidth: 800 }));
        });
        quietLoad(urls, true);
      }).catch(function () { /* beim nächsten Start wird normal geladen */ });
    }, 3000);
  }

  function applyMediaBarAttrs() {
    var m = S.mediaBar, e = MB.el;
    e.setAttribute('data-style', m.style);
    e.setAttribute('data-anim', m.animation);
    e.setAttribute('data-kenburns', m.kenburns ? 'on' : 'off');
    e.setAttribute('data-text', m.text);
    e.setAttribute('data-ind', m.indicator);
    e.setAttribute('data-height', m.height);
    e.style.setProperty('--jdx-mb-interval', m.interval + 's');
    e.style.setProperty('--jdx-mb-dur', (m.transition || 1.2) + 's');
    renderTiles();
    updatePull();
  }

  // ---------------------------------------------- Media-Bar-Stil „Kacheln“: Bibliotheken als Farbkacheln
  // Rechts neben der Media Bar: je Bibliothek eine farbige Kachel (Name, Anzahl), dazu Favoriten und Suche.
  // Die Liste kommt einmal je Benutzer vom Server (Users/{id}/Views), die Anzahl je Bibliothek ebenso.
  var KT = { uid: '', views: null, loading: false, counts: {} };
  // je Bibliotheksart: Symbol, Elementtyp zum Zählen, Mehrzahl, Einzahl
  var KT_TYPES = {
    movies: ['movie', 'Movie', 'Filme', 'Film'], tvshows: ['tv', 'Series', 'Serien', 'Serie'], music: ['library_music', 'MusicAlbum', 'Alben', 'Album'],
    boxsets: ['video_library', 'BoxSet', 'Sammlungen', 'Sammlung'], homevideos: ['photo_library', '', ''], livetv: ['live_tv', '', ''],
    books: ['menu_book', 'Book', 'Bücher', 'Buch'], musicvideos: ['music_video', 'MusicVideo', 'Musikvideos', 'Musikvideo'], playlists: ['queue_music', 'Playlist', 'Playlists', 'Playlist'],
    photos: ['photo_library', '', '']
  };
  function ktHref(v) {
    var id = encodeURIComponent(v.Id), t = v.CollectionType || '';
    // gleiche Ziele wie Jellyfins eigene Navigation
    var nav = Array.prototype.find.call(document.querySelectorAll('.MuiAppBar-root .MuiToolbar-root > .MuiStack-root > .MuiButton-root[href]'), function (b) {
      return (b.getAttribute('href') || '').indexOf(v.Id) >= 0;
    });
    if (nav) return nav.getAttribute('href');
    if (t === 'movies') return '#/movies?topParentId=' + id + '&collectionType=movies';
    if (t === 'tvshows') return '#/tv?topParentId=' + id + '&collectionType=tvshows';
    if (t === 'music') return '#/music?topParentId=' + id + '&collectionType=music';
    if (t === 'boxsets') return '#/boxsets?topParentId=' + id + '&collectionType=boxsets';
    if (t === 'homevideos') return '#/homevideos?topParentId=' + id;
    if (t === 'livetv') return '#/livetv?collectionType=livetv';
    return '#/list?parentId=' + id;
  }
  function loadTiles(uid) {
    var a = api();
    if (!a || KT.loading) return;
    KT.loading = true;
    a.getJSON(a.getUrl('Users/' + uid + '/Views')).then(function (r) {
      KT.uid = uid;
      KT.views = (r && r.Items) || [];
      KT.counts = {};
      KT.views.forEach(function (v) {
        var ty = KT_TYPES[v.CollectionType || ''];
        if (!ty || !ty[1]) return;
        a.getItems(uid, { ParentId: v.Id, Recursive: true, IncludeItemTypes: ty[1], Limit: 0 }).then(function (c) {
          KT.counts[v.Id] = c && c.TotalRecordCount;
          renderTiles();
        }).catch(function () { /* ohne Anzahl */ });
      });
    }).catch(function (e) { console.warn('[JellyDrax] Bibliotheken', e); KT.views = []; KT.uid = uid; })
      .then(function () { KT.loading = false; renderTiles(); });
  }
  function renderTiles() {
    var box = MB.el && MB.el.querySelector('.jdx-kt');
    if (!box) return;
    if (S.mediaBar.style !== 'kachel') { if (box.firstChild) box.textContent = ''; box._key = ''; return; }
    var uid = userId();
    if (!uid) return;
    if (KT.uid !== uid) { loadTiles(uid); return; }
    // Drei große Rechtecke: Filme, Serien, Anime & Cartoons. Darunter drei Drittel: Sammlungen, Heimvideos, Favoriten.
    // Andere Bibliotheken bleiben über die Navigation erreichbar; Suche steht in der Kopfleiste.
    var big = [], heim = null, coll = null;
    (KT.views || []).forEach(function (v) {
      var ty = KT_TYPES[v.CollectionType || ''] || ['folder', '', ''];
      var n = KT.counts[v.Id];
      var item = { name: v.Name, href: ktHref(v), icon: ty[0], sub: n ? n + ' ' + (n === 1 && ty[3] ? ty[3] : ty[2]) : '' };
      var anime = /anime|cartoon/i.test(v.Name || '');
      if (anime) item.icon = 'jdx-anime';   // Symbol aus dem Design Flix (Maske, siehe CSS)
      if (anime && (v.CollectionType === 'tvshows' || v.CollectionType === 'movies')) big[2] = item;
      else if (v.CollectionType === 'movies') big[0] = item;
      else if (v.CollectionType === 'tvshows') big[1] = item;
      else if (v.CollectionType === 'homevideos') heim = item;
      else if (v.CollectionType === 'boxsets') coll = item;
    });
    big = big.filter(Boolean);
    // Skizze: links oben Filme, rechts oben Serien, links unten Anime & Cartoons; rechts unten Heimvideos, Favoriten, Sammlung
    var small = [heim, { name: 'Favoriten', href: '#/home?tab=1', icon: 'favorite', sub: '' }, coll].filter(Boolean);
    var bigPos = [[1, 2, 1, 2], [2, 3, 1, 2], [1, 2, 2, 5]], smallPos = [[2, 3, 2, 3], [2, 3, 3, 4], [2, 3, 4, 5]];
    var list = big.slice(0, 3).map(function (t, i) { return Object.assign({ big: true, pos: bigPos[i] }, t); })
      .concat(small.slice(0, 3).map(function (t, i) { return Object.assign({ big: false, pos: smallPos[i] }, t); }));
    var key = JSON.stringify(list);
    if (box._key === key) return;
    box._key = key;
    box.textContent = '';
    list.forEach(function (t, i) {
      box.appendChild(el('a', { class: 'jdx-kt-tile ' + (t.big ? 'is-big' : 'is-small'), href: t.href, 'data-c': String(i % 7), title: t.name,
        style: 'grid-column:' + t.pos[0] + ' / ' + t.pos[1] + ';grid-row:' + t.pos[2] + ' / ' + t.pos[3] }, [
        icon(t.icon),
        el('b', { text: t.name }),
        t.sub ? el('small', { text: t.sub }) : null
      ]));
    });
  }

  // Diese Stile reichen bis unter die (dann transparente) Kopfleiste
  var PULL_STYLES = ['cinema', 'minimal'];
  function updatePull() {
    if (!MB.el) return;
    MB.el.style.marginTop = '';
    if (PULL_STYLES.indexOf(S.mediaBar.style) < 0 || !MB.visible) return;
    var top = MB.el.getBoundingClientRect().top + window.scrollY;
    if (top > 0 && top < 400) MB.el.style.marginTop = (-top) + 'px';
  }

  function formatRuntime(ticks) {
    if (!ticks) return null;
    var min = Math.round(ticks / 600000000);
    if (!min) return null;
    var h = Math.floor(min / 60), m = min % 60;
    return h ? h + ' Std. ' + (m ? m + ' Min.' : '') : m + ' Min.';
  }

  function buildSlide(item, i) {
    var m = S.mediaBar;
    var logo = m.showLogo ? imageUrl(item, 'Logo', { maxWidth: 800 }) : null;
    var title = logo
      ? el('div', null, [el('img', { class: 'jdx-title-logo', src: logo, alt: item.Name, draggable: 'false' })])
      : el('h2', { class: 'jdx-title-text', text: item.Name });

    var meta = null;
    if (m.showMeta) {
      var bits = [];
      if (S.ratings.inMediaBar) {
        var rbox = el('span', { class: 'jdx-ratings' });
        fillRatings(rbox, item);
        bits.push(rbox);
      }
      if (item.ProductionYear) bits.push(el('span', { text: String(item.ProductionYear) }));
      if (item.Type === 'Series' && item.ChildCount) bits.push(el('span', { text: item.ChildCount + (item.ChildCount === 1 ? ' Staffel' : ' Staffeln') }));
      else if (formatRuntime(item.RunTimeTicks)) bits.push(el('span', { text: formatRuntime(item.RunTimeTicks) }));
      if (item.OfficialRating) bits.push(el('span', { class: 'jdx-badge', text: item.OfficialRating }));
      if (item.Genres && item.Genres.length) bits.push(el('span', { class: 'jdx-genres', text: item.Genres.slice(0, 3).join(' · ') }));
      meta = el('div', { class: 'jdx-meta' }, bits);
    }

    var tagline = item.Taglines && item.Taglines[0] && m.showOverview ? el('p', { class: 'jdx-tagline', text: item.Taglines[0] }) : null;
    var overview = m.showOverview && item.Overview ? el('p', { class: 'jdx-overview', text: item.Overview }) : null;

    var resume = item.UserData && item.UserData.PlaybackPositionTicks > 0;
    var fav = item.UserData && item.UserData.IsFavorite;
    var favBtn = el('button', { class: 'jdx-btn jdx-btn-icon' + (fav ? ' is-fav' : ''), type: 'button', title: 'Favorit' }, [icon(fav ? 'favorite' : 'favorite_border')]);
    favBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleFavorite(item, favBtn); });

    var actions = el('div', { class: 'jdx-actions' }, [
      el('button', { class: 'jdx-btn jdx-btn-primary', type: 'button', onclick: function (e) { e.stopPropagation(); playItem(item); } },
        [icon('play_arrow'), resume ? 'Fortsetzen' : 'Abspielen']),
      el('button', { class: 'jdx-btn', type: 'button', title: 'Mehr Infos', onclick: function (e) { e.stopPropagation(); showDetails(item); } },
        [icon('info_outline'), 'Mehr Infos']),
      favBtn
    ]);

    var body = el('div', { class: 'jdx-slide-body' }, [title, tagline, meta, overview, actions]);
    var backdrop = imageUrl(item, 'Backdrop', { maxWidth: 1920 });

    return el('article', { class: 'jdx-slide', 'data-i': i, 'aria-roledescription': 'slide', 'aria-label': item.Name }, [
      el('div', { class: 'jdx-slide-media' }, [
        el('div', { class: 'jdx-slide-img', 'data-src': backdrop }),
        el('div', { class: 'jdx-slide-video' })
      ]),
      el('div', { class: 'jdx-slide-shade' }),
      body
    ]);
  }

  function lazyImages(slide) {
    if (!slide) return;
    slide.querySelectorAll('[data-src]').forEach(function (n) {
      var src = n.getAttribute('data-src');
      if (src && src !== 'null') n.style.backgroundImage = 'url("' + src + '")';
      n.removeAttribute('data-src');
    });
  }

  function lazyNear() {
    var all = slides(), n = all.length;
    if (!n) return;
    lazyImages(all[(MB.idx + 1) % n]);
    lazyImages(all[(MB.idx - 1 + n) % n]);
  }

  function buildIndicators() {
    var ind = MB.el.querySelector('.jdx-mb-ind');
    ind.textContent = '';
    var mode = S.mediaBar.indicator;
    if (mode === 'counter') {
      ind.appendChild(el('div', { class: 'jdx-ind-counter' }, [el('b'), el('span')]));
      ind.appendChild(el('div', { class: 'jdx-ind-line' }, [el('i')]));
      return;
    }
    MB.items.forEach(function (item, i) {
      var b;
      if (mode === 'bars') b = el('button', { class: 'jdx-ind-bar', type: 'button', tabindex: '-1', 'aria-label': item.Name }, [el('i')]);   // Balken und Punkte nicht per Tab (sonst 12 winzige Stopps); Pfeile und Wischen bleiben
      else if (mode === 'thumbs') b = el('button', { class: 'jdx-ind-thumb', type: 'button', title: item.Name, style: { backgroundImage: 'url("' + imageUrl(item, 'Backdrop', { maxWidth: 320 }) + '")' } });
      else b = el('button', { class: 'jdx-ind-dot', type: 'button', tabindex: '-1', 'aria-label': item.Name });
      b.addEventListener('click', function (e) { e.stopPropagation(); go(i, i < MB.idx ? -1 : 1); });
      ind.appendChild(b);
    });
  }

  function updateIndicators() {
    var ind = MB.el.querySelector('.jdx-mb-ind');
    if (S.mediaBar.indicator === 'counter') {
      var c = ind.querySelector('.jdx-ind-counter');
      if (c) {
        c.querySelector('b').textContent = ('0' + (MB.idx + 1)).slice(-2);
        c.querySelector('span').textContent = ' / ' + ('0' + MB.items.length).slice(-2);
      }
      var line = ind.querySelector('.jdx-ind-line');
      if (line) { line.textContent = ''; line.appendChild(el('i')); }
      return;
    }
    Array.prototype.forEach.call(ind.children, function (b, i) {
      b.classList.toggle('is-active', i === MB.idx);
      if (i === MB.idx && S.mediaBar.indicator === 'thumbs') {
        ind.scrollTo({ left: b.offsetLeft - ind.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
      }
      b.classList.toggle('is-done', i < MB.idx);
      if (i === MB.idx && S.mediaBar.indicator === 'bars') {
        var bar = b.querySelector('i'); var n = el('i'); b.replaceChild(n, bar);
      }
    });
  }

  function createMediaBar(tab) {
    MB.el = el('section', { id: 'jdx-mediabar', class: 'jdx-mb', tabindex: '0', 'aria-roledescription': 'carousel', 'aria-label': 'Media Bar' }, [
      el('div', { class: 'jdx-reco', 'aria-label': 'Empfehlung' }),
      el('div', { class: 'jdx-mb-stage' }),
      el('nav', { class: 'jdx-kt', 'aria-label': 'Bibliotheken' }),
      el('button', { class: 'jdx-mb-nav jdx-mb-prev', type: 'button', 'aria-label': 'Zurück', text: '‹' }),
      el('button', { class: 'jdx-mb-nav jdx-mb-next', type: 'button', 'aria-label': 'Weiter', text: '›' }),
      el('button', { class: 'jdx-mb-mute', type: 'button', title: 'Ton an/aus' }, [icon('volume_off')]),
      el('div', { class: 'jdx-mb-ind' })
    ]);
    applyRecoLook();
    MB.el.querySelector('.jdx-mb-prev').addEventListener('click', function (e) { e.stopPropagation(); prev(); });
    MB.el.querySelector('.jdx-mb-next').addEventListener('click', function (e) { e.stopPropagation(); next(); });
    MB.el.querySelector('.jdx-mb-mute').addEventListener('click', function (e) { e.stopPropagation(); toggleMute(); });
    // Kamerafahrt anhalten, solange die Media Bar nicht im Bild ist (spart GPU beim Scrollen durch die Startseite)
    if (window.IntersectionObserver) {
      var mbEl = MB.el;
      new IntersectionObserver(function (en) { mbEl.classList.toggle('jdx-mb-offscreen', !en[en.length - 1].isIntersecting); }).observe(mbEl);
    }
    MB.el.addEventListener('mouseenter', function () { MB.hovering = true; syncPause(); });
    MB.el.addEventListener('mouseleave', function () { MB.hovering = false; syncPause(); });
    MB.el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { prev(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
    });
    MB.el.addEventListener('click', function (e) {
      if (e.target.closest('button') || e.target.closest('.jdx-kt')) return;
      if (e.target.closest('.jdx-reco')) { if (MB.reco) showDetails(MB.reco); return; }
      var item = MB.items[MB.idx];
      if (item) showDetails(item);
    });
    // Wischen per Touch/Maus
    var startX = null;
    MB.el.addEventListener('pointerdown', function (e) { startX = e.target.closest('.jdx-reco, .jdx-kt') ? null : e.clientX; });
    MB.el.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX; startX = null;
      if (Math.abs(dx) > 60) { dx < 0 ? next() : prev(); }
    });
    tab.insertBefore(MB.el, tab.firstChild);
    // außerhalb des sichtbaren Bereichs (weit nach unten gescrollt) pausieren: kein Timer, keine Trailer
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        MB.inView = entries[entries.length - 1].isIntersecting;
        syncPause();
      }, { threshold: 0.15 }).observe(MB.el);
    }
    applyMediaBarAttrs();
  }

  function renderSlides(start) {
    var stage = MB.el.querySelector('.jdx-mb-stage');
    renderReco();
    ensureReco(false);
    stage.textContent = '';
    stopTrailer();
    if (!MB.items.length) {
      stage.appendChild(el('div', { class: 'jdx-mb-empty', text: MB.loading ? '' : 'Keine passenden Titel mit Hintergrundbild gefunden.' }));
      MB.el.querySelector('.jdx-mb-ind').textContent = '';
      return;
    }
    MB.items.forEach(function (item, i) { stage.appendChild(buildSlide(item, i)); });
    MB.idx = start > 0 && start < MB.items.length ? start : 0;
    buildIndicators();
    activate(MB.idx, 1, true);
  }

  function slides() { return MB.el ? MB.el.querySelectorAll('.jdx-slide') : []; }

  function activate(i, dir, first) {
    var all = slides();
    if (!all.length) return;
    var prevSlide = MB.el.querySelector('.jdx-slide.is-active');
    MB.el.classList.toggle('dir-prev', dir < 0);
    all.forEach(function (s) { s.classList.remove('is-leaving'); });
    if (prevSlide && !first) {
      prevSlide.classList.remove('is-active');
      prevSlide.classList.add('is-leaving');
      prevSlide.classList.remove('has-video');
      clearTimeout(prevSlide._leaveTimer);
      prevSlide._leaveTimer = setTimeout(function () { prevSlide.classList.remove('is-leaving'); }, (S.mediaBar.transition || 1.2) * 1400 + 100);
    }
    var cur = all[i];
    var pic = cur.querySelector('.jdx-slide-img[data-src]'), src = first && pic && pic.getAttribute('data-src');
    lazyImages(cur);
    // Animation neu starten
    cur.classList.remove('is-active');
    void cur.offsetWidth;
    cur.classList.add('is-active');
    MB.idx = i;
    // beim ersten Bild warten die Nachbarn, sonst teilen sich drei große Bilder Leitung und Server
    if (src) { var im = new Image(); im.onload = im.onerror = function () { if (MB.el) lazyNear(); }; im.src = src; } else lazyNear();
    updateIndicators();
    stopTrailer();
    MB.el.classList.remove('has-video');
    schedule(S.mediaBar.interval * 1000);
    maybeStartTrailer(MB.items[i], cur);
    moodRefresh();
  }

  function go(i, dir) {
    if (!MB.items.length) return;
    var n = MB.items.length;
    i = ((i % n) + n) % n;
    if (i === MB.idx) return;
    activate(i, dir || 1, false);
  }
  function next() { go(MB.idx + 1, 1); }
  function prev() { go(MB.idx - 1, -1); }

  function schedule(ms) {
    clearTimeout(MB.timer);
    MB.remaining = ms;
    MB.timerEnd = Date.now() + ms;
    if (!MB.paused && MB.items.length > 1) MB.timer = setTimeout(next, ms);
  }

  function syncPause() {
    var shouldPause = !MB.visible || !MB.inView || document.hidden || (S.mediaBar.pauseOnHover && MB.hovering) || !!document.getElementById('jdx-settings');
    if (shouldPause === MB.paused) return;
    MB.paused = shouldPause;
    if (!MB.el) return;
    MB.el.classList.toggle('is-paused', shouldPause);
    var v = MB.el.querySelector('.jdx-slide.is-active video');
    if (shouldPause) {
      clearTimeout(MB.timer);
      MB.remaining = Math.max(500, MB.timerEnd - Date.now());
      if (v) v.pause();
      if (!MB.visible || !MB.inView) stopTrailer();
    } else {
      MB.timerEnd = Date.now() + MB.remaining;
      if (MB.items.length > 1) MB.timer = setTimeout(next, MB.remaining);
      if (v) v.play().catch(function () {});
    }
  }

  // ------------------------------------------------------------ Trailer

  function youtubeId(url) {
    var m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url || '');
    return m ? m[1] : null;
  }

  function stopTrailer() {
    clearTimeout(MB.trailerTimer);
    if (!MB.el) return;
    MB.el.querySelectorAll('.jdx-slide-video').forEach(function (c) { c.textContent = ''; });
    MB.el.querySelectorAll('.jdx-slide.has-video').forEach(function (s) { s.classList.remove('has-video'); });
    MB.el.classList.remove('has-video');
  }

  function trailerShown(slide, maxSeconds) {
    if (!slide.classList.contains('is-active')) return;
    slide.classList.add('has-video');
    MB.el.classList.add('has-video');
    schedule(Math.max(S.mediaBar.interval, maxSeconds) * 1000);
  }

  function maybeStartTrailer(item, slide) {
    var mode = S.mediaBar.trailers;
    if (mode === 'off' || !item) return;
    MB.muted = !S.mediaBar.trailerSound;
    updateMuteIcon();
    MB.trailerTimer = setTimeout(function () {
      if (MB.paused || !slide.classList.contains('is-active')) return;
      var box = slide.querySelector('.jdx-slide-video');
      var a = api(), uid = userId();
      var tryYoutube = function () {
        if (mode !== 'all') return;
        var yt = null;
        (item.RemoteTrailers || []).some(function (t) { yt = youtubeId(t.Url); return !!yt; });
        if (!yt) return;
        var f = el('iframe', {
          src: 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&mute=' + (MB.muted ? 1 : 0) + '&controls=0&disablekb=1&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&enablejsapi=1&start=5',
          allow: 'autoplay; encrypted-media', tabindex: '-1', title: 'Trailer'
        });
        f.addEventListener('load', function () { setTimeout(function () { trailerShown(slide, 45); }, 1800); });
        box.appendChild(f);
      };
      if (item.LocalTrailerCount > 0 && a && uid) {
        a.getLocalTrailers(uid, item.Id).then(function (t) {
          if (!t || !t.length || !slide.classList.contains('is-active')) return tryYoutube();
          var v = el('video', { muted: true, playsinline: true, preload: 'auto' });
          v.muted = MB.muted;
          v.src = a.getUrl('Videos/' + t[0].Id + '/stream', { Static: true, api_key: a.accessToken() });
          v.addEventListener('playing', function () { trailerShown(slide, Math.min(v.duration || 60, 90)); }, { once: true });
          v.addEventListener('ended', function () { if (slide.classList.contains('is-active')) next(); });
          v.addEventListener('error', function () { v.remove(); tryYoutube(); });
          box.appendChild(v);
          v.play().catch(function () { v.muted = true; MB.muted = true; updateMuteIcon(); v.play().catch(function () {}); });
        }).catch(tryYoutube);
      } else {
        tryYoutube();
      }
    }, 1800);
  }

  function updateMuteIcon() {
    if (!MB.el) return;
    var b = MB.el.querySelector('.jdx-mb-mute');
    b.textContent = '';
    b.appendChild(icon(MB.muted ? 'volume_off' : 'volume_up'));
  }

  function toggleMute() {
    MB.muted = !MB.muted;
    updateMuteIcon();
    var slide = MB.el.querySelector('.jdx-slide.is-active');
    if (!slide) return;
    var v = slide.querySelector('video');
    if (v) v.muted = MB.muted;
    var f = slide.querySelector('iframe');
    if (f && f.contentWindow) {
      f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: MB.muted ? 'mute' : 'unMute', args: [] }), '*');
    }
  }

  // ------------------------------------------------- Aktionen der Media Bar

  function showDetails(item) {
    try {
      if (window.Emby && window.Emby.Page && window.Emby.Page.showItem) {
        window.Emby.Page.showItem(item.Id, item.ServerId);
        return;
      }
    } catch (e) { /* Fallback unten */ }
    location.hash = '#/details?id=' + encodeURIComponent(item.Id) + '&serverId=' + encodeURIComponent(item.ServerId || '');
  }

  // Abspielen über den regulären Jellyfin-Player: Play-Befehl an die eigene
  // Sitzung -> Web-Client startet die Wiedergabe wie gewohnt (inkl. Plugins).
  function playItem(item) {
    var a = api(), uid = userId();
    if (!a || !uid) return showDetails(item);
    stopTrailer();
    var target = Promise.resolve({ id: item.Id, ticks: item.UserData && item.UserData.PlaybackPositionTicks || 0 });
    if (item.Type === 'Series') {
      target = a.getNextUpEpisodes({ SeriesId: item.Id, UserId: uid, Limit: 1, EnableTotalRecordCount: false })
        .then(function (r) {
          var ep = r && r.Items && r.Items[0];
          return ep ? { id: ep.Id, ticks: ep.UserData && ep.UserData.PlaybackPositionTicks || 0 } : { id: item.Id, ticks: 0 };
        })
        .catch(function () { return { id: item.Id, ticks: 0 }; });
    }
    target.then(function (t) {
      var deviceId = a.deviceId();
      return a.getSessions({ deviceId: deviceId }).then(function (sessions) {
        var own = (sessions || []).filter(function (s) { return s.DeviceId === deviceId; })[0];
        if (!own) throw new Error('Keine eigene Sitzung gefunden');
        var cmd = { PlayCommand: 'PlayNow', ItemIds: t.id };
        if (t.ticks) cmd.StartPositionTicks = t.ticks;
        return a.sendPlayCommand(own.Id, cmd);
      });
    }).catch(function (e) {
      console.warn('[JellyDrax] Direktes Abspielen nicht möglich, öffne Detailseite', e);
      showDetails(item);
    });
  }

  // ------------------------------------------- Player: "Vorherige Folge"
  // Jellyfin lädt die Warteschlange einer Serie erst ab der gestarteten Folge (startItemId) –
  // "Zurück" kommt deshalb nie vor die Folge, mit der die Wiedergabe begonnen hat (z. B. nicht
  // zurück zu Folge 1, wenn bei Folge 2 gestartet wurde). Bei Folgen ermittelt JellyDrax die
  // vorherige Folge selbst und startet sie; sonst übernimmt Jellyfin wie gewohnt.
  var prevBusy = false;
  function playPreviousEpisode(a) {
    var deviceId = a.deviceId();
    return a.getSessions({ deviceId: deviceId }).then(function (sessions) {
      var own = (sessions || []).filter(function (s) { return s.DeviceId === deviceId; })[0];
      var cur = own && own.NowPlayingItem;
      if (!cur || cur.Type !== 'Episode' || !cur.SeriesId) return false;
      return a.getEpisodes(cur.SeriesId, { UserId: userId(), IsMissing: false, IsVirtualUnaired: false, Fields: 'Path' }).then(function (r) {
        var items = (r && r.Items) || [], i = -1;
        for (var k = 0; k < items.length; k++) if (items[k].Id === cur.Id) { i = k; break; }
        if (i <= 0) return false;
        return a.sendPlayCommand(own.Id, { PlayCommand: 'PlayNow', ItemIds: items[i - 1].Id, StartPositionTicks: 0 }).then(function () { return true; });
      });
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('#videoOsdPage .btnPreviousTrack');
    var a = api();
    if (!btn || btn.__jdxPass || !a || !a.getSessions || !a.getEpisodes) return;
    // vor Jellyfins eigenem Klick-Handler abfangen; klappt es nicht, Klick an Jellyfin weiterreichen
    e.preventDefault();
    e.stopImmediatePropagation();
    if (prevBusy) return;
    prevBusy = true;
    function done(ok) {
      prevBusy = false;
      if (ok) return;
      btn.__jdxPass = true;
      try { btn.click(); } finally { btn.__jdxPass = false; }
    }
    playPreviousEpisode(a).then(done, function (err) { console.warn('[JellyDrax] Vorherige Folge:', err); done(false); });
  }, true);
  // Umschalt+P (Jellyfins Tastenkürzel für "Zurück") denselben Weg nehmen lassen
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'KeyP' || !e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var btn = document.querySelector('#videoOsdPage:not(.hide) .btnPreviousTrack');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    btn.click();
  }, true);

  // ------------------------------------------- Player: Vorschlag am Filmende
  // Bei Filmen erscheint ab dem Abspann (Medien-Segment „Outro“, z. B. von Intro Skipper) oder sonst 2 Minuten vor
  // Ende ein ähnlicher, noch nicht gesehener Film. Das Video wird dabei verkleinert (Klasse jdx-next-open am <html>).
  // Klick auf den Vorschlag startet ihn über playItem; „Schließen“ blendet ihn für diesen Film aus. Kein Autostart.
  var NEXT = { id: null, busy: false, item: null, outro: 0, dismissed: false, video: null, el: null, src: '', lastQ: 0 };
  function nextReset() {
    nextClose();
    NEXT.id = null; NEXT.item = null; NEXT.outro = 0; NEXT.dismissed = false; NEXT.src = ''; NEXT.lastQ = 0;
    if (NEXT.video) NEXT.video.removeEventListener('timeupdate', nextCheck);
    NEXT.video = null;
  }
  function nextClose() {
    document.documentElement.classList.remove('jdx-next-open');
    if (NEXT.el) { NEXT.el.remove(); NEXT.el = null; }
  }
  function nextStart(dur) {
    // Abspann-Beginn; ohne Segment 2 Minuten vor Ende, aber nie vor drei Vierteln des Films
    return NEXT.outro || Math.max(dur - 120, dur * 0.75);
  }
  function nextCheck() {
    var v = NEXT.video;
    if (!v || !NEXT.item || NEXT.dismissed || !isFinite(v.duration) || !v.duration) return;
    var on = v.currentTime >= nextStart(v.duration) && !v.ended;
    if (on && !NEXT.el) nextShow();
    else if (!on && NEXT.el) nextClose();
  }
  function nextShow() {
    var it = NEXT.item, page = document.getElementById('videoOsdPage');
    if (!page) return;
    var img = imageUrl(it, 'Primary', { maxWidth: 480 });
    var meta = [it.ProductionYear, formatRuntime(it.RunTimeTicks), it.OfficialRating].filter(Boolean).join(' · ');
    var play = function (e) { e.stopPropagation(); nextClose(); NEXT.dismissed = true; playItem(it); };
    // quer: links das Poster, rechts Kopfzeile, Titel, Daten, Beschreibung und Abspielen
    NEXT.el = el('div', { id: 'jdx-next', role: 'dialog', 'aria-label': 'Als Nächstes' }, [
      el('button', { class: 'jdx-next-poster', type: 'button', 'aria-label': it.Name + ' abspielen', onclick: play,
        style: img ? { backgroundImage: 'url("' + img + '")' } : null }, [el('span', { class: 'jdx-next-playicon' }, [icon('play_arrow')])]),
      el('div', { class: 'jdx-next-body' }, [
        el('div', { class: 'jdx-next-head' }, [
          el('span', { text: 'Als Nächstes' }),
          el('button', { class: 'jdx-next-x', type: 'button', 'aria-label': 'Vorschlag schließen', title: 'Schließen', onclick: function (e) { e.stopPropagation(); nextDismiss(); } }, [icon('close')])
        ]),
        el('div', { class: 'jdx-next-title', text: it.Name }),
        meta ? el('div', { class: 'jdx-next-meta', text: meta }) : null,
        it.Overview ? el('p', { class: 'jdx-next-desc', text: it.Overview }) : null,
        el('button', { class: 'jdx-next-play', type: 'button', onclick: play }, [icon('play_arrow'), 'Abspielen'])
      ])
    ]);
    // Klicks im Panel nicht an den Player (Pause/Steuerleiste) durchreichen
    ['click', 'mousedown', 'pointerdown', 'dblclick'].forEach(function (t) { NEXT.el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    page.appendChild(NEXT.el);
    document.documentElement.classList.add('jdx-next-open');
  }
  function nextDismiss() { NEXT.dismissed = true; nextClose(); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && NEXT.el) { e.preventDefault(); e.stopImmediatePropagation(); nextDismiss(); }
  }, true);
  function refreshNextMovie() {
    var page = document.querySelector('#videoOsdPage:not(.hide)');
    var v = page && document.querySelector('video.htmlvideoplayer');
    var a = api();
    if (!S.player.nextMovie || !v || !a || !a.getSessions) { if (NEXT.id || NEXT.el) nextReset(); return; }
    if (NEXT.video !== v) {
      if (NEXT.video) NEXT.video.removeEventListener('timeupdate', nextCheck);
      NEXT.video = v;
      v.addEventListener('timeupdate', nextCheck);
    }
    // laufendes Element nur bei neuer Quelle oder alle 15 s nachfragen (nicht bei jedem tick)
    var src = v.currentSrc || v.src || '';
    if (NEXT.busy || (src === NEXT.src && Date.now() - NEXT.lastQ < 15000)) return;
    NEXT.busy = true; NEXT.src = src; NEXT.lastQ = Date.now();
    var deviceId = a.deviceId();
    a.getSessions({ deviceId: deviceId }).then(function (sessions) {
      var own = (sessions || []).filter(function (x) { return x.DeviceId === deviceId; })[0];
      var cur = own && own.NowPlayingItem;
      var id = cur && cur.Type === 'Movie' ? cur.Id : '-';
      if (id === NEXT.id) return null;
      nextClose();
      NEXT.id = id; NEXT.item = null; NEXT.outro = 0; NEXT.dismissed = false;
      if (id === '-') return null;
      var segs = a.fetch({ url: a.getUrl('MediaSegments/' + id, { includeSegmentTypes: 'Outro' }), type: 'GET', dataType: 'json' })
        .then(function (r) {
          var o = ((r && r.Items) || []).filter(function (x) { return x.Type === 'Outro'; })[0];
          return o ? o.StartTicks / 1e7 : 0;
        }, function () { return 0; });
      var fields = 'PrimaryImageAspectRatio,UserData,ProductionYear,RunTimeTicks,OfficialRating,Overview';
      var sim = a.getSimilarItems(id, { userId: userId(), limit: 12, fields: fields })
        .then(function (r) {
          var items = ((r && r.Items) || []).filter(function (x) { return x.Type === 'Movie'; });
          return items.filter(function (x) { return !(x.UserData && x.UserData.Played); })[0] || items[0] || null;
        }, function () { return null; })
        .then(function (it) {
          // keine ähnlichen Titel (z. B. fehlende Metadaten): ein zufälliger, noch nicht gesehener Film
          if (it) return it;
          return a.getItems(userId(), { IncludeItemTypes: 'Movie', Recursive: true, IsPlayed: false, SortBy: 'Random', Limit: 2, ExcludeItemIds: id, Fields: fields })
            .then(function (r) { return ((r && r.Items) || []).filter(function (x) { return x.Id !== id; })[0] || null; }, function () { return null; });
        });
      return Promise.all([segs, sim]).then(function (res) {
        if (NEXT.id !== id) return;
        NEXT.outro = res[0]; NEXT.item = res[1];
        nextCheck();
      });
    }).catch(function (e) { console.warn('[JellyDrax] Vorschlag am Filmende:', e); })
      .then(function () { NEXT.busy = false; });
  }

  function toggleFavorite(item, btn) {
    var a = api(), uid = userId();
    if (!a || !uid) return;
    var fav = !(item.UserData && item.UserData.IsFavorite);
    a.updateFavoriteStatus(uid, item.Id, fav).then(function (ud) {
      item.UserData = ud || item.UserData || {};
      item.UserData.IsFavorite = fav;
      btn.classList.toggle('is-fav', fav);
      btn.textContent = '';
      btn.appendChild(icon(fav ? 'favorite' : 'favorite_border'));
    }).catch(function () {});
  }

  // ------------------------------------------- Empfehlung (Stil „Duo“)
  // Links neben der Media Bar steht ein fester Titel, der nicht wechselt. Der „Tipp des Tages“
  // bleibt einen Tag lang gleich (aus den am besten bewerteten, noch nicht gesehenen Titeln).

  var RECO_STORE = 'jellydrax-reco';
  var RECO_SOURCES = [['daily', 'Tipp des Tages (gut bewertet, noch nicht gesehen)'], ['latest', 'Neu hinzugefügt'], ['resume', 'Weiterschauen (zuletzt angefangen)'], ['favorite', 'Aus den Favoriten']];
  var RECO_LABELS = { daily: 'Tipp des Tages', latest: 'Neu in deiner Mediathek', resume: 'Weiterschauen', favorite: 'Aus deinen Favoriten' };

  function isDuo() { return S.mediaBar.style === 'duo'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  // „Andere Empfehlung“ verschiebt die Auswahl bis zum Ende des Tages
  function recoState() {
    try { var v = JSON.parse(localStorage.getItem(RECO_STORE) || 'null'); if (v && v.day === today()) return v; } catch (e) { /* ignorieren */ }
    return { day: today(), shift: 0 };
  }
  function nextReco() {
    var st = recoState();
    st.shift = (st.shift || 0) + 1;
    try { localStorage.setItem(RECO_STORE, JSON.stringify(st)); } catch (e) { /* ignorieren */ }
    ensureReco(true);
  }
  function hashStr(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function recoKey() { var st = recoState(); return [userId(), S.mediaBar.reco || 'daily', st.day, st.shift || 0, recoImage()].join('|'); }
  // Art und Größe der Tipp-Karte: „cover“ (Poster füllt die Karte), „poster“ (Poster oben, Infos darunter),
  // „side“ (Poster links, Infos rechts), „thumb“ (Miniatur im Querformat mit Hintergrundbild)
  var RECO_STYLES = [
    ['cover', 'Poster', 'Das Poster füllt die Karte, Titel und Buttons liegen unten darauf'],
    ['poster', 'Poster mit Infos', 'Poster oben, Titel und Buttons darunter'],
    ['side', 'Poster und Text', 'Breite Karte: Poster links, rechts Titel, Beschreibung und Buttons'],
    ['thumb', 'Miniatur', 'Querformat mit Hintergrundbild und Text']
  ];
  var RECO_SIZES = [['small', 'Klein'], ['medium', 'Mittel'], ['large', 'Groß']];
  var RECO_F = { small: 0.9, medium: 1.12, large: 1.38 };
  function recoStyle() { var v = S.mediaBar.recoStyle; return RECO_STYLES.some(function (o) { return o[0] === v; }) ? v : 'cover'; }
  function recoImage() { return recoStyle() === 'thumb' ? 'Backdrop' : 'Primary'; }
  function applyRecoLook() {
    if (!MB.el) return;
    MB.el.setAttribute('data-reco', recoStyle());
    MB.el.style.setProperty('--jdx-reco-f', String(RECO_F[S.mediaBar.recoSize] || RECO_F.medium));
  }

  function recoQuery(extra) {
    var q = { IncludeItemTypes: 'Movie,Series', Recursive: true, ImageTypes: recoImage(), EnableUserData: true, IsMissing: false,
      Fields: 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,ChildCount',
      EnableImageTypes: 'Backdrop,Logo,Primary', ImageTypeLimit: 1 };
    Object.keys(extra).forEach(function (k) { q[k] = extra[k]; });
    return q;
  }

  function loadReco() {
    var a = api(), uid = userId();
    if (!a || !uid) return Promise.resolve(null);
    var mode = S.mediaBar.reco || 'daily', st = recoState();
    var pick = function (r) {
      var items = ((r && r.Items) || []).filter(function (i) { return recoImage() === 'Backdrop' ? (i.BackdropImageTags || []).length : i.ImageTags && i.ImageTags.Primary; });
      if (!items.length) return null;
      return items[((mode === 'daily' ? hashStr(uid + st.day) : 0) + (st.shift || 0)) % items.length];
    };
    var daily = function () {
      var sort = { SortBy: 'CommunityRating,SortName', SortOrder: 'Descending', Limit: 24 };
      return a.getItems(uid, recoQuery(Object.assign({ Filters: 'IsUnplayed' }, sort))).then(pick).then(function (it) {
        return it || a.getItems(uid, recoQuery(sort)).then(pick);
      });
    };
    var p;
    if (mode === 'latest') p = a.getItems(uid, recoQuery({ SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 12 })).then(pick);
    else if (mode === 'favorite') p = a.getItems(uid, recoQuery({ Filters: 'IsFavorite', SortBy: 'SortName', Limit: 60 })).then(pick);
    else if (mode === 'resume') {
      // zuletzt angefangener Film oder die Serie der zuletzt angefangenen Folge
      p = a.getItems(uid, { IncludeItemTypes: 'Movie,Episode', Recursive: true, Filters: 'IsResumable', SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 1, Fields: 'SeriesId' }).then(function (r) {
        var it = r && r.Items && r.Items[0];
        if (!it) return null;
        return a.getItems(uid, recoQuery({ Ids: it.Type === 'Episode' ? it.SeriesId : it.Id })).then(pick);
      });
    } else p = daily();
    return p.then(function (item) { return item || (mode === 'daily' ? null : daily()); });
  }

  function ensureReco(force) {
    if (!MB.el || !isDuo()) return Promise.resolve(MB.reco);
    if (!force && MB.recoKey === recoKey()) return Promise.resolve(MB.reco);
    if (MB.recoP) return MB.recoP;
    MB.recoKey = recoKey();
    MB.recoP = loadReco().catch(function (e) { console.warn('[JellyDrax] Empfehlung', e); return null; }).then(function (item) {
      MB.recoP = null;
      MB.reco = item;
      renderReco();
      return item;
    });
    return MB.recoP;
  }

  function renderReco() {
    var box = MB.el && MB.el.querySelector('.jdx-reco');
    if (!box) return;
    box.textContent = '';
    applyRecoLook();
    var item = isDuo() ? MB.reco : null;
    box.classList.toggle('is-empty', !item);
    if (!item) return;
    var mode = S.mediaBar.reco || 'daily';
    var bits = [];
    if (item.CommunityRating) bits.push(el('span', { class: 'jdx-reco-star' }, [icon('star'), item.CommunityRating.toFixed(1)]));
    if (item.ProductionYear) bits.push(el('span', { text: String(item.ProductionYear) }));
    if (item.Genres && item.Genres.length) bits.push(el('span', { text: item.Genres[0] }));
    var resume = mode === 'resume' || (item.UserData && item.UserData.PlaybackPositionTicks > 0);
    var style = recoStyle();
    box.setAttribute('data-reco', style);
    var img = style === 'thumb' ? imageUrl(item, 'Backdrop', { maxWidth: 1280 }) : imageUrl(item, 'Primary', { maxHeight: 900 });
    var bg = img ? { backgroundImage: 'url("' + img + '")' } : null;
    var label = el('span', { class: 'jdx-reco-label', text: RECO_LABELS[mode] || RECO_LABELS.daily });
    var actions = el('div', { class: 'jdx-actions' }, [
      el('button', { class: 'jdx-btn jdx-btn-primary', type: 'button', onclick: function (e) { e.stopPropagation(); playItem(item); } }, [icon('play_arrow'), resume ? 'Fortsetzen' : 'Abspielen']),
      el('button', { class: 'jdx-btn jdx-btn-icon', type: 'button', title: 'Mehr Infos', onclick: function (e) { e.stopPropagation(); showDetails(item); } }, [icon('info_outline')])
    ]);
    var withPoster = style === 'poster' || style === 'side';
    // „poster“/„side“: dahinter dasselbe Poster stark weichgezeichnet als Glasfläche
    box.appendChild(el('div', { class: 'jdx-reco-img', style: bg }));
    box.appendChild(el('div', { class: 'jdx-reco-shade' }));
    if (withPoster) box.appendChild(el('div', { class: 'jdx-reco-poster', style: bg }, [style === 'poster' ? label : null]));
    box.appendChild(el('div', { class: 'jdx-reco-body' }, [
      style !== 'poster' ? label : null,
      el('h2', { class: 'jdx-reco-title', text: item.Name, title: item.Name }),
      bits.length ? el('div', { class: 'jdx-reco-meta' }, bits) : null,
      style === 'side' && item.Overview ? el('p', { class: 'jdx-reco-overview', text: item.Overview }) : null,
      actions
    ]));
  }

  // ------------------------------------------------- Lebenszyklus der Bar

  function mediaBarKey() {
    var m = S.mediaBar;
    return [userId(), m.source, (m.types || []).join(','), m.count].join('|');
  }

  function removeMediaBar() {
    if (MB.el) { stopTrailer(); clearTimeout(MB.timer); MB.el.remove(); }
    MB.inView = true;
    MB.el = null; MB.items = []; MB.key = ''; MB.reco = null; MB.recoKey = '';
    document.documentElement.classList.remove('jdx-hero-top');
  }

  function refreshMediaBar(force) {
    var m = S.mediaBar;
    var tab = homeTab();
    MB.visible = !!(MB.el && tabShown(tab) && tab.contains(MB.el));
    if (!m.enabled || !userId()) { if (MB.el) removeMediaBar(); return; }
    if (!tab) { syncPause(); updateHeroHeader(); return; }

    if (!MB.el || !tab.contains(MB.el)) {
      if (MB.el) MB.el.remove();
      createMediaBar(tab);
      MB.visible = tabShown(tab);
      // Jellyfin hat die Startseite neu aufgebaut: dieselben Titel weiter zeigen statt neu zu laden
      if (!MB.loading && MB.items.length && MB.key === mediaBarKey() && Date.now() - MB.loadedAt < 20 * 60 * 1000) { renderSlides(MB.idx); updatePull(); }
      else MB.key = '';
    } else if (tab.firstElementChild !== MB.el) {
      tab.insertBefore(MB.el, tab.firstChild);
    }

    var key = mediaBarKey();
    var stale = Date.now() - MB.loadedAt > 20 * 60 * 1000 && !MB.visible;
    if ((force || key !== MB.key || stale) && !MB.loading) {
      MB.key = key;
      var stock = mbStock(key);
      if (stock && isDuo() && MB.reco && stock.length > 1) stock = stock.filter(function (i) { return i.Id !== MB.reco.Id; });
      // liegt gerade nichts Neues bereit, normal laden
      if (stock && !(force && mbSame(stock, MB.items))) {
        MB.items = stock;
        MB.loadedAt = Date.now();
        renderSlides();
        updatePull();
        mbCheck(key, stock);
        mbPrepare(key);
        syncPause();
        updateHeroHeader();
        return;
      }
      MB.loading = true;
      ensureReco(false).then(loadItems).then(function (items) {
        MB.items = items;
        MB.loadedAt = Date.now();
      }).catch(function (e) {
        console.warn('[JellyDrax] Media Bar konnte nicht geladen werden', e);
        MB.items = [];
      }).then(function () {
        MB.loading = false;
        if (MB.el) renderSlides();
        updatePull();
        if (MB.items.length) mbPrepare(key);
      });
    }
    syncPause();
    updateHeroHeader();
  }

  function updateHeroHeader() {
    // Flix: Kopfleiste erst nach dem Scrollen als Milchglas
    var scrolled = window.scrollY > 8;
    if (document.documentElement.classList.contains('jdx-scrolled') !== scrolled) document.documentElement.classList.toggle('jdx-scrolled', scrolled);
    var on = !!(MB.el && MB.visible && S.mediaBar.enabled && PULL_STYLES.indexOf(S.mediaBar.style) >= 0 && window.scrollY < 60);
    document.documentElement.classList.toggle('jdx-hero-top', on);
  }

  // =================================================== Einstellungsfenster

  var TABS = [
    { id: 'design', label: 'Design', icon: 'palette' },
    { id: 'mediabar', label: 'Media Bar', icon: 'view_carousel' },
    { id: 'ratings', label: 'Bewertungen', icon: 'star' },
    { id: 'player', label: 'Player', icon: 'smart_display' },
    { id: 'anim', label: 'Animationen', icon: 'animation' },
    { id: 'home', label: 'Startseite', icon: 'home' },
    { id: 'advanced', label: 'Erweitert', icon: 'tune' }
  ];
  if (FEATURES.updates) TABS.push({ id: 'updates', label: 'Updates', icon: 'system_update' });

  var MB_STYLES = [
    ['cinema', 'Kino', 'Volle Breite, Text links, reicht bis unter die Kopfleiste'],
    ['card', 'Karte', 'Abgerundete Karte, Text unten links, Pfeile als Pillen unten rechts'],
    ['diagonal', 'Diagonal', 'Farbfläche mit schrägem Bildanschnitt'],
    ['minimal', 'Minimal', 'Deckend, nur Bild, Titel und Buttons – mittig unten'],
    ['duo', 'Duo', 'Links eine feste Empfehlung als Poster, rechts die Media Bar – zwei abgerundete Karten nebeneinander'],
    ['kachel', 'Kacheln', 'Links die Media Bar als große Kachel, rechts deine Bibliotheken als farbige Kacheln'],
    ['block', 'Block', 'Ein Glasblock: links das Bild, rechts Titel, Infos und Knöpfe – im Design Fade neben „Weiterschauen“']
  ];

  var MB_ANIMS = [
    ['fade', 'Überblenden'], ['slide', 'Schieben (seitlich)'], ['rise', 'Hochschieben'], ['zoom', 'Zoom'],
    ['blur', 'Unschärfe'], ['wipe', 'Wischen'], ['diagonal', 'Diagonal wischen'], ['split', 'Öffnen von der Mitte'],
    ['glitch', 'Glitch'], ['metro', 'Metro (von rechts, Kacheln)']
  ];
  var TEXT_ANIMS = [['rise', 'Von unten einblenden'], ['fade', 'Einblenden'], ['slide', 'Von links hereingleiten'], ['scale', 'Heranzoomen'], ['blur', 'Aus Unschärfe'], ['none', 'Keine']];
  var INDICATORS = [['bars', 'Fortschrittsbalken'], ['dots', 'Punkte'], ['thumbs', 'Vorschaubilder'], ['counter', 'Zähler'], ['none', 'Keine']];
  var HEIGHTS = [['small', 'Klein'], ['medium', 'Mittel'], ['large', 'Groß'], ['full', 'Fast Vollbild']];
  var SOURCES = [['random', 'Zufällig'], ['latest', 'Neu hinzugefügt'], ['released', 'Neueste Veröffentlichungen'], ['toprated', 'Am besten bewertet'], ['unwatched', 'Noch nicht gesehen'], ['favorites', 'Favoriten']];
  var TRAILERS = [['off', 'Aus'], ['local', 'Nur lokale Trailer'], ['all', 'Lokale + YouTube-Trailer']];
  var HOVERS = [
    ['lift', 'Anheben', 'Die Karte hebt sich leicht an – ruhig, ohne Kippen'],
    ['tilt3d', '3D-Neigung', 'Die Karte neigt sich zur Maus – ohne sich zu heben, das Bild bleibt unverändert'],
    // passend zum Design Kacheln: flach, eckig, ohne Schatten
    ['ktbar', 'Kachel-Balken', 'Unten läuft ein weißer Balken von links durch die Karte'],
    ['ktzoom', 'Kachel-Zoom', 'Die Karte wächst flach nach vorn, ohne Schatten und ohne Anheben'],
    ['ktframe', 'Kachel-Rahmen', 'Ein Rahmen in der Akzentfarbe legt sich innen um die Karte'],
    // passend zum Design Fade
    ['glow', 'Lichtschein', 'Heller Rahmen und ein Lichtschein, der der Maus folgt; die Karte wächst leicht'],
    ['none', 'Keine', 'Keine Hover-Animation']
  ];
  var PAGE_ANIMS = [['rise', 'Von unten einblenden'], ['fade', 'Einblenden'], ['scale', 'Heranzoomen'], ['slide', 'Seitlich hereingleiten'], ['none', 'Keine']];
  var BG_STYLES = [['theme', 'Theme-eigener Hintergrund'], ['glow', 'Sanfter Farbschein'], ['gradient', 'Farbverlauf'], ['solid', 'Einfarbig']];
  var FONT_OPTS = [['segoe', 'Segoe UI (Windows)'], ['bahnschrift', 'Bahnschrift'], ['noto', 'Noto Sans (Jellyfin)'], ['serif', 'Georgia (Serifen)'], ['mono', 'Monospace (Terminal)'], ['condensed', 'Schmal (Condensed)']];

  var activeTab = 'design';
  var needsReload = false;

  function getPath(path) { return path.split('.').reduce(function (o, k) { return o && o[k]; }, S); }
  function setPath(path, value) {
    var parts = path.split('.'), o = S;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = value;
  }

  function changed(path) {
    save();
    applyAll();
    if (path.indexOf('player.') === 0) schedulePlayerLayout();
    if (path.indexOf('genres.') === 0) {
      if (path === 'genres.types') { S.genres.selected = null; refreshGenres(true); }
      else { var t = homeTab(); var b = document.getElementById('jdx-genres'); if (b) b.remove(); if (S.genres.enabled && t && GENRES.list) renderGenres(t); else refreshGenres(true); }
    }
    if (path.indexOf('fade.') === 0) fadeHome();
    if (path.indexOf('top10.') === 0) refreshTop10();
    if (path.indexOf('home.continue.') === 0) { if (CONT.el) CONT.el.remove(); CONT.el = null; CONT.key = CONT.key.split('#')[0] + '#'; refreshContinue(); decorateSections(); }
    if (path.indexOf('stats.') === 0) { if (!S.stats.enabled) { watchEnd(); } refreshStats(); }
    if (path.indexOf('home.sections.') === 0) {
      decorateSections();
      if (path === 'home.sections.genres.shape') { var gt = homeTab(); var gb = document.getElementById('jdx-genres'); if (gb) gb.remove(); if (S.genres.enabled && gt && GENRES.list) renderGenres(gt); }
    }
    if (path.indexOf('ratings.') === 0) {
      if (MB.el && path !== 'ratings.size' && path !== 'ratings.style') renderSlides();
      document.querySelectorAll('.jdx-detail-ratings').forEach(function (n) { n.remove(); });
      ensureDetailRatings();
    }
    if (path.indexOf('mediaBar.') === 0) {
      var p = path.slice(9);
      if (['source', 'types', 'count'].indexOf(p) >= 0) refreshMediaBar(true);
      else if (p === 'reco') ensureReco(true);
      else if (p === 'recoStyle' || p === 'recoSize') { applyRecoLook(); if (MB.recoKey !== recoKey()) ensureReco(true); else renderReco(); }
      else if (MB.el && ['showLogo', 'showOverview', 'showMeta', 'indicator', 'trailers', 'style'].indexOf(p) >= 0) renderSlides();
      else if (MB.el && p === 'interval') schedule(S.mediaBar.interval * 1000);
      else if (p === 'enabled') refreshMediaBar(true);
    }
  }

  function row(label, hint, control) {
    return el('div', { class: 'jdx-row' }, [el('label', null, [label, hint ? el('small', { text: hint }) : null]), control]);
  }

  function selectCtl(path, options) {
    var s = el('select');
    options.forEach(function (o) { s.appendChild(el('option', { value: o[0], text: o[1] })); });
    s.value = getPath(path);
    s.addEventListener('change', function () { setPath(path, s.value); changed(path); });
    return s;
  }

  function toggleCtl(path, onChange) {
    var input = el('input', { type: 'checkbox' });
    input.checked = !!getPath(path);
    input.addEventListener('change', function () { setPath(path, input.checked); changed(path); if (onChange) onChange(); });
    return el('span', { class: 'jdx-switch' }, [input, el('span')]);
  }

  function rangeCtl(path, min, max, step, fmt) {
    var input = el('input', { type: 'range', min: min, max: max, step: step });
    input.value = getPath(path);
    var out = el('output', { text: fmt(getPath(path)) });
    input.addEventListener('input', function () {
      var v = parseFloat(input.value);
      setPath(path, v);
      out.textContent = fmt(v);
      changed(path);
    });
    return el('div', { class: 'jdx-range' }, [input, out]);
  }

  // Regler „Filmhintergrund“: beim Bewegen tritt das Fenster zurück (jdx-peek), damit die Wirkung zu sehen ist
  function glowRow() {
    var n = row('Filmhintergrund', 'Wie stark Bild und Farben des Titels überall in Fade durchscheinen. 0 % zeigt nur die Farbe der Variante, 50 % ist die Vorgabe.', rangeCtl('fade.glow', 0, 100, 5, function (v) { return v + ' %'; }));
    var input = n.querySelector('input'), timer;
    var root = function () { return document.getElementById('jdx-settings'); };
    var end = function () { clearTimeout(timer); timer = setTimeout(function () { if (root()) root().classList.remove('jdx-peek'); }, 700); };
    n.classList.add('jdx-row-peek');
    input.addEventListener('input', function () { clearTimeout(timer); if (root()) root().classList.add('jdx-peek'); });
    ['change', 'pointerup', 'pointercancel', 'blur'].forEach(function (t) { input.addEventListener(t, end); });
    return n;
  }

  function tiles(path, options, sketch, onChange) {
    var wrap = el('div', { class: 'jdx-tiles' });
    options.forEach(function (o) {
      var t = el('button', { class: 'jdx-tile' + (getPath(path) === o[0] ? ' is-active' : ''), type: 'button' }, [
        sketch ? sketch(o[0]) : null, el('strong', { text: o[1] }), o[2] ? el('small', { text: o[2] }) : null
      ]);
      t.addEventListener('click', function () {
        setPath(path, o[0]);
        wrap.querySelectorAll('.jdx-tile').forEach(function (x) { x.classList.remove('is-active'); });
        t.classList.add('is-active');
        changed(path);
        if (onChange) onChange();
      });
      wrap.appendChild(t);
    });
    return wrap;
  }

  // kleine schematische Vorschau der Media-Bar-Stile
  var DETAIL_LAYOUTS = [
    ['duo', 'Duo', 'Links das Poster, rechts das Hintergrundbild; darunter ein Block mit Knöpfen, Infos, Bewertungen und Spurauswahl'],
    ['kino', 'Kino', 'Das Hintergrundbild groß über die volle Breite, Logo, Infos und Knöpfe links unten'],
    ['panel', 'Panel', 'Poster und ein Glas-Block mit Titel, Infos, Knöpfen und Handlung vor dem unscharfen Hintergrundbild']
  ];
  function detailSketch(layout) {
    var s = el('div', { class: 'jdx-sketch' });
    function bar(css, cls) { var i = el('i', cls ? { class: cls } : null); Object.assign(i.style, css); s.appendChild(i); }
    var img = 'linear-gradient(135deg,#4b3a7a,#c08a5a)', poster = 'linear-gradient(160deg,#1f4f94,#7a9cc8)';
    s.style.background = '#16171a';
    if (layout === 'kino') {
      bar({ left: '5%', top: '7%', width: '90%', height: '60%', background: img, borderRadius: '7px' });
      bar({ left: '10%', top: '22%', width: '26%', height: '9px', background: '#fff' });
      bar({ left: '10%', top: '40%', width: '30%', height: '5px', opacity: '.7' });
      bar({ left: '10%', top: '52%', width: '12%', height: '7px', borderRadius: '5px' }, 's-btn');
      bar({ left: '5%', top: '73%', width: '90%', height: '20%', background: 'rgba(255,255,255,.1)', borderRadius: '6px' });
    } else if (layout === 'panel') {
      s.style.background = 'linear-gradient(135deg,#2a2240,#3a3020)';
      bar({ left: '5%', top: '8%', width: '24%', height: '62%', background: poster, borderRadius: '6px' });
      bar({ left: '32%', top: '8%', width: '63%', height: '62%', background: 'rgba(255,255,255,.13)', borderRadius: '7px' });
      bar({ left: '36%', top: '16%', width: '30%', height: '8px', background: '#fff' });
      bar({ left: '36%', top: '30%', width: '34%', height: '5px', opacity: '.7' });
      bar({ left: '36%', top: '40%', width: '12%', height: '7px', borderRadius: '5px' }, 's-btn');
      bar({ left: '36%', top: '53%', width: '52%', height: '4px', opacity: '.45' });
      bar({ left: '36%', top: '60%', width: '44%', height: '4px', opacity: '.45' });
      bar({ left: '5%', top: '76%', width: '90%', height: '17%', background: 'rgba(255,255,255,.1)', borderRadius: '6px' });
    } else {
      // Poster und Bild ohne Titel, darunter der Steuer-Block (Knöpfe links, Infos rechts) und die Handlung
      bar({ left: '5%', top: '7%', width: '24%', height: '50%', background: poster, borderRadius: '6px' });
      bar({ left: '32%', top: '7%', width: '63%', height: '50%', background: img, borderRadius: '7px' });
      bar({ left: '5%', top: '62%', width: '90%', height: '19%', background: 'rgba(255,255,255,.13)', borderRadius: '6px' });
      bar({ left: '9%', top: '68%', width: '14%', height: '7px', borderRadius: '5px' }, 's-btn');
      bar({ left: '62%', top: '66%', width: '29%', height: '4px', opacity: '.7' });
      bar({ left: '70%', top: '74%', width: '21%', height: '4px', opacity: '.45' });
      bar({ left: '5%', top: '85%', width: '90%', height: '9%', background: 'rgba(255,255,255,.1)', borderRadius: '6px' });
    }
    return s;
  }
  function styleSketch(style) {
    var s = el('div', { class: 'jdx-sketch' });
    function bar(css, cls) { var i = el('i', cls ? { class: cls } : null); Object.assign(i.style, css); s.appendChild(i); }
    if (style === 'cinema') {
      s.style.background = 'linear-gradient(90deg, #0d0b14 0%, rgba(13,11,20,.4) 55%, transparent), linear-gradient(135deg,#4b3a7a,#1f5a7a)';
      bar({ left: '8%', top: '40%', width: '38%', height: '9px' }); bar({ left: '8%', top: '58%', width: '30%', height: '5px', opacity: '.6' });
      bar({ left: '8%', top: '72%', width: '16%', height: '8px', borderRadius: '6px' }, 's-btn');
    } else if (style === 'card') {
      s.style.background = '#0d0b14';
      bar({ left: '5%', top: '8%', width: '90%', height: '84%', background: 'linear-gradient(135deg,#4b3a7a,#c08a5a)', borderRadius: '8px' });
      bar({ left: '9%', top: '52%', width: '30%', height: '8px', background: '#fff' }); bar({ left: '9%', top: '66%', width: '38%', height: '5px', opacity: '.6' });
      bar({ left: '9%', top: '77%', width: '12%', height: '7px', borderRadius: '5px' }, 's-btn');
      bar({ left: '70%', top: '77%', width: '9%', height: '8px', borderRadius: '5px', opacity: '.55' }); bar({ left: '82%', top: '77%', width: '9%', height: '8px', borderRadius: '5px', opacity: '.55' });
    } else if (style === 'diagonal') {
      s.style.background = '#17141f';
      bar({ left: '36%', top: '0', width: '64%', height: '100%', background: 'linear-gradient(135deg,#4b3a7a,#1f5a7a)', borderRadius: '0', clipPath: 'polygon(22% 0,100% 0,100% 100%,0 100%)' });
      bar({ left: '7%', top: '36%', width: '26%', height: '9px' }); bar({ left: '7%', top: '54%', width: '22%', height: '5px', opacity: '.6' });
      bar({ left: '7%', top: '70%', width: '13%', height: '8px', borderRadius: '6px' }, 's-btn');
    } else if (style === 'kachel') {
      s.style.background = '#101418';
      bar({ left: '4%', top: '8%', width: '50%', height: '84%', background: 'linear-gradient(135deg,#4b3a7a,#c08a5a)', borderRadius: '0' });
      bar({ left: '8%', top: '62%', width: '24%', height: '8px', background: '#fff', borderRadius: '0' });
      bar({ left: '8%', top: '76%', width: '11%', height: '7px', borderRadius: '0' }, 's-btn');
      [['56%', '8%', '20%', '#2563eb'], ['78%', '8%', '18%', '#16a34a'], ['56%', '51%', '9%', '#ea580c'], ['67%', '51%', '9%', '#db2777'], ['78%', '51%', '18%', '#7c3aed']].forEach(function (t) {
        bar({ left: t[0], top: t[1], width: t[2], height: '41%', background: t[3], borderRadius: '0' });
      });
    } else if (style === 'block') {
      s.style.background = 'linear-gradient(120deg,#22355c,#53365f 55%,#5d412f)';
      bar({ left: '5%', top: '16%', width: '90%', height: '68%', background: 'rgba(255,255,255,.18)', borderRadius: '8px' });
      bar({ left: '8%', top: '23%', width: '42%', height: '54%', background: 'linear-gradient(135deg,#4b3a7a,#c08a5a)', borderRadius: '5px' });
      bar({ left: '55%', top: '28%', width: '30%', height: '8px', background: '#fff' }); bar({ left: '55%', top: '43%', width: '34%', height: '4px', opacity: '.6' });
      bar({ left: '55%', top: '64%', width: '15%', height: '9px', borderRadius: '6px', background: '#fff' });
    } else if (style === 'duo') {
      s.style.background = '#0d0b14';
      bar({ left: '4%', top: '10%', width: '22%', height: '80%', background: 'rgba(255,255,255,.12)', borderRadius: '7px' });
      bar({ left: '6.5%', top: '15%', width: '17%', height: '50%', background: 'linear-gradient(160deg,#1f4f94,#7a9cc8)', borderRadius: '5px' });
      bar({ left: '6.5%', top: '70%', width: '13%', height: '5px' }); bar({ left: '6.5%', top: '79%', width: '8%', height: '5px', borderRadius: '5px' }, 's-btn');
      bar({ left: '29%', top: '10%', width: '67%', height: '80%', background: 'linear-gradient(135deg,#4b3a7a,#c08a5a)', borderRadius: '7px' });
      bar({ left: '33%', top: '24%', width: '30%', height: '7px', background: '#fff' }); bar({ left: '33%', top: '68%', width: '11%', height: '6px', borderRadius: '5px' }, 's-btn');
    } else if (style === 'minimal') {
      s.style.background = 'linear-gradient(0deg, #0d0b14 0%, transparent 60%), linear-gradient(135deg,#4b3a7a,#1f5a7a)';
      bar({ left: '35%', top: '58%', width: '30%', height: '8px' }); bar({ left: '42%', top: '74%', width: '16%', height: '7px', borderRadius: '5px' }, 's-btn');
    } else {
      s.style.background = '#0d0b14';
      bar({ left: '5%', top: '28%', width: '90%', height: '44%', background: 'linear-gradient(90deg,#1a1626,#4b3a7a 60%,#1f5a7a)', borderRadius: '6px' });
      bar({ left: '10%', top: '42%', width: '26%', height: '7px' }); bar({ left: '10%', top: '56%', width: '12%', height: '6px', borderRadius: '5px' }, 's-btn');
    }
    return s;
  }

  function sketchBase() {
    var s = el('div', { class: 'jdx-sketch' });
    s.style.background = '#0d0b14';
    var bar = function (css, cls) { var i = el('i', cls ? { class: cls } : null); Object.assign(i.style, css); s.appendChild(i); return i; };
    return { s: s, bar: bar };
  }
  var SK_CARD = 'linear-gradient(135deg,#4b3a7a,#c08a5a)', SK_CARD2 = 'linear-gradient(135deg,#1f4f94,#7a9cc8)';

  // Skizzen der Tipp-Karten-Arten: links die Karte, rechts angedeutet die Media Bar
  function recoSketch(style) {
    var k = sketchBase(), bar = k.bar, POSTER = 'linear-gradient(160deg,#c08a5a,#4b3a7a 70%)';
    var w = { cover: 30, poster: 28, side: 50, thumb: 40 }[style] || 30;
    bar({ left: (6 + w + 3) + '%', top: '10%', right: '5%', height: '80%', background: SK_CARD2, borderRadius: '6px', opacity: '.55' });
    if (style === 'cover') {
      bar({ left: '6%', top: '10%', width: w + '%', height: '80%', background: POSTER, borderRadius: '6px' });
      bar({ left: '6%', top: '56%', width: w + '%', height: '34%', background: 'linear-gradient(0deg,rgba(0,0,0,.75),transparent)', borderRadius: '0 0 6px 6px' });
      bar({ left: '9%', top: '66%', width: '18%', height: '5px' });
      bar({ left: '9%', top: '77%', width: '13%', height: '6px', borderRadius: '4px' }, 's-btn');
    } else if (style === 'poster') {
      bar({ left: '6%', top: '10%', width: w + '%', height: '80%', background: 'rgba(255,255,255,.14)', borderRadius: '6px' });
      bar({ left: '8%', top: '14%', width: (w - 4) + '%', height: '50%', background: POSTER, borderRadius: '4px' });
      bar({ left: '9%', top: '69%', width: '16%', height: '5px' });
      bar({ left: '9%', top: '78%', width: '12%', height: '6px', borderRadius: '4px' }, 's-btn');
    } else if (style === 'side') {
      bar({ left: '6%', top: '10%', width: w + '%', height: '80%', background: 'rgba(255,255,255,.14)', borderRadius: '6px' });
      bar({ left: '8%', top: '15%', width: '19%', height: '70%', background: POSTER, borderRadius: '4px' });
      bar({ left: '31%', top: '22%', width: '20%', height: '6px' });
      bar({ left: '31%', top: '35%', width: '22%', height: '3px', opacity: '.5' });
      bar({ left: '31%', top: '42%', width: '18%', height: '3px', opacity: '.5' });
      bar({ left: '31%', top: '70%', width: '13%', height: '6px', borderRadius: '4px' }, 's-btn');
    } else {
      bar({ left: '6%', top: '10%', width: w + '%', height: '80%', background: SK_CARD, borderRadius: '6px' });
      bar({ left: '6%', top: '10%', width: (w * 0.7) + '%', height: '80%', background: 'linear-gradient(90deg,rgba(13,11,20,.85),transparent)', borderRadius: '6px 0 0 6px' });
      bar({ left: '9%', top: '22%', width: '16%', height: '6px' });
      bar({ left: '9%', top: '34%', width: '12%', height: '3px', opacity: '.6' });
      bar({ left: '9%', top: '72%', width: '13%', height: '6px', borderRadius: '4px' }, 's-btn');
    }
    return k.s;
  }

  function contSketch(style) {
    var k = sketchBase(), bar = k.bar;
    if (style === 'mixed') {
      bar({ left: '6%', top: '14%', width: '30%', height: '7px' });
      [0, 1, 2, 3].forEach(function (i) {
        bar({ left: (6 + i * 23) + '%', top: '34%', width: '21%', height: '42%', background: i < 2 ? SK_CARD : SK_CARD2, borderRadius: '4px' });
        if (i < 2) bar({ left: (7 + i * 23) + '%', top: '70%', width: '12%', height: '3px', background: '#ff9f1c' });
        else bar({ left: (7 + i * 23) + '%', top: '38%', width: '10%', height: '5px', borderRadius: '4px' }, 's-btn');
      });
    } else if (style === 'stacked') {
      bar({ left: '4%', top: '6%', width: '92%', height: '88%', background: 'rgba(255,255,255,.1)', borderRadius: '7px' });
      [10, 52].forEach(function (y, r) {
        bar({ left: '8%', top: y + '%', width: '24%', height: '5px' });
        [0, 1, 2, 3].forEach(function (i) { bar({ left: (8 + i * 22) + '%', top: (y + 9) + '%', width: '20%', height: '26%', background: r ? SK_CARD2 : SK_CARD, borderRadius: '3px' }); });
      });
    } else {
      bar({ left: '4%', top: '6%', width: '92%', height: '88%', background: 'rgba(255,255,255,.1)', borderRadius: '7px' });
      bar({ left: '8%', top: '14%', width: '40%', height: '12px', background: 'rgba(255,255,255,.18)', borderRadius: '7px' });
      bar({ left: '8.5%', top: '16.5%', width: '19%', height: '8px', borderRadius: '5px' }, 's-btn');
      [0, 1, 2, 3].forEach(function (i) { bar({ left: (8 + i * 22) + '%', top: '40%', width: '20%', height: '44%', background: SK_CARD, borderRadius: '4px' }); });
    }
    return k.s;
  }

  var CARD_SIZES = [['small', 'Klein'], ['medium', 'Mittel (wie Jellyfin)'], ['large', 'Groß']];
  var CARD_SHAPES = [['portrait', 'Poster (Hochformat)'], ['backdrop', 'Querformat']];

  // Fade: zwei Größen für Startseite, Suche, Favoriten und Filmseiten (statt einer je Rubrik), dazu die der Bibliotheken
  function fadeSizeRows(add) {
    var name = function (v) { return FADE_SIZES[Math.round(v) - 1] || ''; };
    add(row('Größe der Poster', 'Hochformat: Startseite, Suche, Favoriten und Filmseiten. Für Bibliotheken gibt es eine eigene Größe.', rangeCtl('fade.poster', 1, 5, 1, name)));
    add(row('Größe der Miniaturen', 'Querformat: „Weiterschauen“, „Als Nächstes“ und Folgen', rangeCtl('fade.thumb', 1, 5, 1, name)));
  }
  // Größe der Poster in den Bibliotheken: eine für alle, auf Wunsch je Bibliothek eine andere. Die Liste kommt einmal je Benutzer vom Server
  var FDL = { uid: '', views: null };
  function fadeLibRows(add) {
    var name = function (v) { return FADE_SIZES[Math.round(v) - 1] || 'Wie alle'; }, uid = userId(), a = api();
    add(row('Alle Bibliotheken', 'Größe der Karten beim Stöbern in Filmen, Serien und allen anderen Bibliotheken. Die Startseite bleibt, wie sie ist.', rangeCtl('fade.lib', 1, 5, 1, name)));
    var box = el('div', { class: 'jdx-fd-libs' });
    add(box);
    var fill = function () {
      if (!S.fade.libs || typeof S.fade.libs !== 'object') S.fade.libs = {};
      (FDL.views || []).forEach(function (v) {
        if (v.CollectionType === 'livetv') return;
        if (S.fade.libs[v.Id] === undefined) S.fade.libs[v.Id] = 0;
        box.appendChild(row(v.Name, null, rangeCtl('fade.libs.' + v.Id, 0, 5, 1, name)));
      });
    };
    if (FDL.uid === uid && FDL.views) { fill(); return; }
    if (!a || !uid) return;
    a.getJSON(a.getUrl('Users/' + uid + '/Views')).then(function (r) { FDL.uid = uid; FDL.views = (r && r.Items) || []; fill(); })
      .catch(function (e) { console.warn('[JellyDrax] Bibliotheken', e); });
  }

  // Größe und Titel einer Rubrik
  function sectionRows(add, id, withShape) {
    if (!isFade()) add(row('Kartengröße', null, selectCtl('home.sections.' + id + '.size', CARD_SIZES)));
    if (withShape) add(row('Kartenform', null, selectCtl(withShape, CARD_SHAPES)));
    add(row('Titel unter den Karten', null, toggleCtl('home.sections.' + id + '.titles')));
  }

  function themePreview(t) {
    var img = t.prevImage || t.bgImage;
    var prevBg = img ? img + ', ' + t.bg : t.bg;
    // Kacheln: das Mosaik ist schon die Vorschau, ohne die Balken für Text und Akzent
    return el('div', { class: 'jdx-theme-prev', style: { background: prevBg } }, t.prevImage ? [] : [
      el('b', { style: { background: t.text } }), el('em', { style: { background: t.muted } }),
      el('u', { style: { background: 'linear-gradient(135deg,' + t.accent + ',' + t.accent2 + ')' } })
    ]);
  }

  // Hauptdesigns als große Kacheln (Vorschau in der aktiven bzw. Standard-Variante)
  function designGrid() {
    var grid = el('div', { class: 'jdx-designs' });
    var cur = designOf(S.theme);
    Object.keys(DESIGNS).forEach(function (id) {
      var d = DESIGNS[id], t = THEMES[id === cur ? S.theme : d.def];
      var b = el('button', { class: 'jdx-theme jdx-design' + (id === cur ? ' is-active' : ''), type: 'button', 'aria-pressed': id === cur ? 'true' : 'false' }, [
        themePreview(t),
        el('div', { class: 'jdx-design-text' }, [el('b', { text: d.name }), el('small', { text: d.desc })])
      ]);
      b.addEventListener('click', function () { if (designOf(S.theme) !== id) selectTheme(d.def); });
      grid.appendChild(b);
    });
    return grid;
  }

  // Farbvarianten des aktiven Designs
  function variantGrid() {
    var grid = el('div', { class: 'jdx-themes jdx-variants' });
    DESIGNS[designOf(S.theme)].variants.forEach(function (id) {
      var t = THEMES[id];
      if (!t) return;
      var b = el('button', { class: 'jdx-theme' + (S.theme === id ? ' is-active' : ''), type: 'button', title: t.variantName || t.name, 'aria-pressed': S.theme === id ? 'true' : 'false' }, [
        themePreview(t), el('div', { class: 'jdx-theme-name', style: { background: t.surface, color: t.text } }, [t.variantName || t.name])
      ]);
      b.addEventListener('click', function () { if (S.theme !== id) selectTheme(id); });
      grid.appendChild(b);
    });
    return grid;
  }

  // ------------------------------------------- Design-Werte pro Theme
  // Ein Theme kann Einstellungen mitbringen (Schrift, Rundung, Hover, Media-Bar-Stil …). Damit ein
  // Wechsel eigene Anpassungen nicht überschreibt, merkt sich JellyDrax diese Werte pro Theme:
  // beim Verlassen gesichert, beim Zurückkehren wiederhergestellt. Die Vorgaben eines Themes
  // gelten nur, solange es für dieses Theme noch nichts Gemerktes gibt.
  var THEME_KEYS = (function () {
    var top = {}, mb = { style: 1, height: 1, indicator: 1 }, home = { blocks: 1 };
    Object.keys(THEMES).forEach(function (id) {
      var t = THEMES[id];
      if (t.preset) Object.keys(t.preset).forEach(function (k) { top[k] = 1; });
      if (t.mediaBar) Object.keys(t.mediaBar).forEach(function (k) { mb[k] = 1; });
      if (t.home) Object.keys(t.home).forEach(function (k) { home[k] = 1; });
    });
    return { top: Object.keys(top), mediaBar: Object.keys(mb), home: Object.keys(home) };
  })();

  function themeSnapshot() {
    var o = { mediaBar: {}, home: {} };
    THEME_KEYS.top.forEach(function (k) { if (S[k] !== undefined) o[k] = S[k]; });
    THEME_KEYS.mediaBar.forEach(function (k) { if (S.mediaBar[k] !== undefined) o.mediaBar[k] = S.mediaBar[k]; });
    THEME_KEYS.home.forEach(function (k) { if (S.home[k] !== undefined) o.home[k] = S.home[k]; });
    return o;
  }

  function themeRestore(o) {
    THEME_KEYS.top.forEach(function (k) { if (o[k] !== undefined) S[k] = o[k]; });
    Object.keys(o.mediaBar || {}).forEach(function (k) { S.mediaBar[k] = o.mediaBar[k]; });
    Object.keys(o.home || {}).forEach(function (k) { S.home[k] = o.home[k]; });
  }

  // Vorgaben eines Themes (Schrift, Rundung, Hover, Media Bar „Duo“, Glas-Blöcke …) in die Einstellungen st
  function presetInto(st, t) {
    if (t.preset) Object.keys(t.preset).forEach(function (k) { st[k] = t.preset[k]; });
    if (t.mediaBar) Object.keys(t.mediaBar).forEach(function (k) { st.mediaBar[k] = t.mediaBar[k]; });
    if (t.home) Object.keys(t.home).forEach(function (k) { st.home[k] = t.home[k]; });
  }

  function applyThemePreset(t) {
    presetInto(S, t);
  }

  function themeApplied(t) {
    changed('theme');
    if (MB.el) renderSlides();
    // Flix ist als Glasfenster gestaltet: Titelleiste ausblenden, Fenster-Buttons sitzen oben rechts in der Kopfleiste
    if ((t.flix || t.fade) && FEATURES.frameless && !WIN.frameless) winPost('set-frameless', { value: true });
    renderTab();
  }

  // Farbvariante im selben Design: nur die Farben wechseln. Anderes Design: Anpassungen des alten Designs
  // merken und die des neuen wiederherstellen (sonst dessen Vorgaben).
  function selectTheme(id) {
    var t = THEMES[id];
    if (!t) return;
    var from = designOf(S.theme), to = designOf(id);
    if (from !== to) {
      if (!S.designState || typeof S.designState !== 'object') S.designState = {};
      if (THEMES[S.theme]) S.designState[from] = themeSnapshot();
      if (S.designState[to]) themeRestore(S.designState[to]);
      else applyThemePreset(t);
    }
    S.theme = id;
    themeApplied(t);
  }

  // bewusst zurück auf die Vorgaben des aktuellen Themes
  function resetThemeDesign() {
    var t = THEMES[S.theme];
    if (!t) return;
    if (S.designState) delete S.designState[designOf(S.theme)];
    if (t.fade) S.fade.glow = 50;
    applyThemePreset(t);
    themeApplied(t);
  }

  function hoverPreview() {
    var wrap = el('div', { class: 'jdx-preview-cards' });
    var p = palette();
    [['#4b3a7a', '#1f5a7a'], [p.accent, p.accent2], ['#7a3a4b', '#7a6a1f'], ['#1f7a5a', '#1f3a7a']].forEach(function (g) {
      wrap.appendChild(el('div', { class: 'card' }, [el('div', { class: 'cardBox' }, [el('div', { class: 'cardScalable' }, [
        el('div', { class: 'cardImageContainer', style: { background: 'linear-gradient(160deg,' + g[0] + ',' + g[1] + ')' } })
      ])])]));
    });
    return wrap;
  }

  // Überschriften in den Einstellungen ein- und ausklappbar. Gemerkt wird je Tab und Überschrift, welche
  // eingeklappt sind (lokaler Speicher der App, bleibt über Neustarts erhalten).
  var COLLAPSE_KEY = 'jdx-settings-collapsed';
  function collapsedMap() { try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY)) || {}; } catch (e) { return {}; } }
  function saveCollapsed(m) { try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(m)); } catch (e) {} }
  function collapsibleHeadings() {
    var root = document.getElementById('jdx-settings');
    var c = root && root.querySelector('.jdx-content');
    if (!c) return;
    var scroll = c.scrollTop;
    var heads = Array.prototype.filter.call(c.children, function (n) { return n.tagName === 'H3'; });
    if (heads.length < 2) return;
    var map = collapsedMap(), groups = [];
    heads.forEach(function (h) {
      var key = activeTab + ':' + h.textContent;
      var body = el('div', { class: 'jdx-group-body' });
      while (h.nextSibling && h.nextSibling.tagName !== 'H3') body.appendChild(h.nextSibling);
      var grp = el('section', { class: 'jdx-group' + (map[key] ? ' is-collapsed' : '') });
      h.parentNode.insertBefore(grp, h);
      grp.appendChild(h); grp.appendChild(body);
      h.classList.add('jdx-group-head'); h.setAttribute('role', 'button'); h.tabIndex = 0;
      h.setAttribute('aria-expanded', String(!map[key]));
      var toggle = function () {
        var m = collapsedMap(), now = !grp.classList.contains('is-collapsed');
        grp.classList.toggle('is-collapsed', now); h.setAttribute('aria-expanded', String(!now));
        if (now) m[key] = true; else delete m[key];
        saveCollapsed(m);
      };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      groups.push({ grp: grp, h: h, key: key });
    });
    var setAll = function (collapse) {
      var m = collapsedMap();
      groups.forEach(function (g) {
        g.grp.classList.toggle('is-collapsed', collapse); g.h.setAttribute('aria-expanded', String(!collapse));
        if (collapse) m[g.key] = true; else delete m[g.key];
      });
      saveCollapsed(m);
    };
    c.insertBefore(el('div', { class: 'jdx-group-all' }, [
      el('button', { class: 'jdx-b', type: 'button', text: 'Alle ausklappen', onclick: function () { setAll(false); } }),
      el('button', { class: 'jdx-b', type: 'button', text: 'Alle einklappen', onclick: function () { setAll(true); } })
    ]), c.firstChild);
    c.scrollTop = scroll;
  }
  function renderTab() { renderTabContent(); collapsibleHeadings(); }

  function renderTabContent() {
    var root = document.getElementById('jdx-settings');
    if (!root) return;
    root.querySelectorAll('nav button[data-tab]').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === activeTab); });
    var tab = TABS.filter(function (t) { return t.id === activeTab; })[0];
    root.querySelector('header h2').textContent = tab.label;
    var c = root.querySelector('.jdx-content');
    var scroll = c.scrollTop;
    c.textContent = '';
    var add = function (n) { c.appendChild(n); };
    var px = function (v) { return v + ' px'; };
    var sec = function (v) { return v + ' s'; };

    // Im Design Kacheln fest vorgegeben (CSS überstimmt sie): diese Einstellungen dort nicht anbieten
    var fadeOn = isFade();
    var ktFixed = !!(THEMES[S.theme] && THEMES[S.theme].kachel) || fadeOn;
    var ktTiles = ktFixed && S.mediaBar.style === 'kachel';
    if (activeTab === 'design') {
      add(el('h3', { text: 'Design' })); add(designGrid());
      add(el('h3', { text: 'Farbvariante' })); add(variantGrid());
      add(el('div', { class: 'jdx-buttons' }, [
        el('small', { class: 'jdx-buttons-hint', text: 'Deine Anpassungen (Schrift, Rundung, Media-Bar-Stil …) gelten für alle Farbvarianten eines Designs.' }),
        el('button', { class: 'jdx-b', type: 'button', text: 'Auf Vorgaben von ' + DESIGNS[designOf(S.theme)].name + ' zurücksetzen', onclick: resetThemeDesign })]));
      add(el('h3', { text: 'Darstellung' }));
      if (ktFixed) add(el('small', { class: 'jdx-buttons-hint', text: 'Im Design ' + (fadeOn ? 'Fade' : 'Kacheln') + ' sind Hintergrund, Struktur, Eckenradius, Verzierung und das Layout der Film- und Serienseiten fest vorgegeben.' }));
      if (!ktFixed) add(row('Hintergrund', 'Keine Bilder aus der Mediathek – nur Farbe', selectCtl('bgStyle', BG_STYLES)));
      if (!ktFixed) add(row('Struktur', 'Feine Oberfläche für den Hintergrund – sehr dezent', selectCtl('texture', [['none', 'Keine (glatt)'], ['grain', 'Körnung (fein)'], ['film', 'Körnung (Film)'], ['dots', 'Punktraster'], ['lines', 'Feine Linien'], ['canvas', 'Leinen'], ['scan', 'Scanlines'], ['grid', 'Feines Raster'], ['vignette', 'Vignette (Ränder dunkler)']])));
      if (!ktFixed) add(row('Stärke der Struktur', null, rangeCtl('textureStrength', 5, 100, 5, function (v) { return v + ' %'; })));
      if (!ktFixed) add(row('Eckenradius', 'Karten, Schaltflächen und Dialoge', rangeCtl('radius', 0, 24, 1, px)));
      if (fadeOn) {
        add(glowRow());
        add(row('Leiste links ausgeklappt', 'Zeigt neben den Symbolen die Namen. Umschalten geht auch mit dem Pfeil unten in der Leiste; in schmalen Fenstern bleibt sie eingeklappt.', toggleCtl('fade.side')));
        add(row('Poster klappt auf', 'Beim Überfahren wird das Poster in den Reihen der Startseite zum Breitbild. Die Karten daneben rücken dabei zur Seite.', toggleCtl('fade.expand')));
      }
      add(row('Schriftart', null, selectCtl('font', FONT_OPTS)));
      if (!ktFixed) add(row('Verzierung nach Überschriften', 'Feiner Punkt mit auslaufender Linie in der Akzentfarbe hinter den Rubriken der Startseite', toggleCtl('headingOrnament')));
      add(row('SyncPlay und „Auf Gerät wiedergeben“ ausblenden', 'Die beiden Symbole in der Kopfleiste. Ein laufendes Streamen auf ein anderes Gerät bleibt sichtbar.', toggleCtl('hideCastSync')));
      if (!ktFixed) { add(el('h3', { text: 'Film- und Serienseiten' })); add(tiles('detailLayout', DETAIL_LAYOUTS, detailSketch)); }
      if (!fadeOn) add(row('Hintergrundbild des Titels', 'Das Hintergrundbild unscharf hinter der ganzen Seite. Aus: der Hintergrund des Themes', toggleCtl('backdrops')));
      if (fadeOn) {
        add(el('h3', { text: 'Größe in den Bibliotheken' })); fadeLibRows(add);
        add(el('h3', { text: 'Größe auf Startseite und übrigen Seiten' })); fadeSizeRows(add);
      }
    } else if (activeTab === 'mediabar') {
      add(row('Media Bar anzeigen', 'Große Vorschau oben auf der Startseite', toggleCtl('mediaBar.enabled')));
      add(el('h3', { text: 'Stil' })); add(tiles('mediaBar.style', MB_STYLES, styleSketch, renderTab));
      add(row('Höhe', null, selectCtl('mediaBar.height', HEIGHTS)));
      add(row('Indikator', null, selectCtl('mediaBar.indicator', INDICATORS)));
      add(el('h3', { text: 'Animation' }));
      add(row('Übergang', 'Wie die Bilder wechseln', selectCtl('mediaBar.animation', MB_ANIMS)));
      add(row('Kamerafahrt (Ken Burns)', 'Langsamer Zoom und Schwenk über das Bild – lässt sich mit jedem Übergang kombinieren. Hinweis: belastet die Grafikkarte deutlich, solange die Media Bar zu sehen ist', toggleCtl('mediaBar.kenburns')));
      add(row('Übergangsdauer', 'Wie lange ein Wechsel dauert (größer = langsamer)', rangeCtl('mediaBar.transition', 0.3, 3, 0.1, function (v) { return v.toFixed(1) + ' s'; })));
      add(row('Text-Animation', 'Wie Titel, Infos und Buttons erscheinen', selectCtl('mediaBar.text', TEXT_ANIMS)));
      add(row('Anzeigedauer', 'Pro Titel', rangeCtl('mediaBar.interval', 4, 20, 1, sec)));
      add(row('Beim Überfahren mit der Maus anhalten', null, toggleCtl('mediaBar.pauseOnHover')));
      add(el('h3', { text: 'Inhalt' }));
      add(row('Auswahl', null, selectCtl('mediaBar.source', SOURCES)));
      var types = el('div', { class: 'jdx-checks' });
      [['Movie', 'Filme'], ['Series', 'Serien'], ['MusicAlbum', 'Musikalben'], ['BoxSet', 'Sammlungen']].forEach(function (t) {
        var cb = el('input', { type: 'checkbox' });
        cb.checked = S.mediaBar.types.indexOf(t[0]) >= 0;
        cb.addEventListener('change', function () {
          var list = S.mediaBar.types.filter(function (x) { return x !== t[0]; });
          if (cb.checked) list.push(t[0]);
          if (!list.length) { cb.checked = true; return; }
          S.mediaBar.types = list;
          changed('mediaBar.types');
        });
        types.appendChild(el('label', null, [cb, t[1]]));
      });
      add(row('Medientypen', null, types));
      add(row('Anzahl Titel', null, rangeCtl('mediaBar.count', 3, 20, 1, String)));
      add(row('Logo statt Titeltext', 'Falls ein Logo vorhanden ist', toggleCtl('mediaBar.showLogo')));
      // „Duo“ zeigt weder Beschreibung noch Genres (zu wenig Platz neben der Tipp-Karte)
      if (!isDuo()) add(row('Beschreibung', null, toggleCtl('mediaBar.showOverview')));
      add(row(isDuo() ? 'Infos (Bewertung, Jahr, Laufzeit)' : 'Infos (Bewertung, Jahr, Laufzeit, Genres)', null, toggleCtl('mediaBar.showMeta')));
      // Empfehlung und Tipp-Karte gibt es nur im Stil „Duo“: bei anderen Stilen ausblenden (Wechsel des Stils rendert neu)
      if (isDuo()) {
        add(el('h3', { text: 'Empfehlung (Stil „Duo“)' }));
        add(row('Empfehlung links', 'Ein fester Titel neben der Media Bar, der nicht wechselt', selectCtl('mediaBar.reco', RECO_SOURCES)));
        add(el('h3', { text: 'Art der Tipp-Karte' })); add(tiles('mediaBar.recoStyle', RECO_STYLES, recoSketch));
        add(row('Größe der Tipp-Karte', 'Die Media Bar rechts daneben passt sich an', selectCtl('mediaBar.recoSize', RECO_SIZES)));
        add(el('div', { class: 'jdx-buttons' }, [el('button', { class: 'jdx-b', type: 'button', text: 'Andere Empfehlung', onclick: nextReco })]));
      }
      add(el('h3', { text: 'Trailer' }));
      add(row('Trailer im Hintergrund', 'Startet kurz nach dem Wechsel, ersetzt das Bild', selectCtl('mediaBar.trailers', TRAILERS)));
      add(row('Trailer mit Ton starten', null, toggleCtl('mediaBar.trailerSound')));
      add(el('div', { class: 'jdx-buttons' }, [el('button', { class: 'jdx-b', type: 'button', text: 'Neue Titel laden', onclick: function () { refreshMediaBar(true); } })]));
    } else if (activeTab === 'player') {
      add(row('Player im JellyDrax-Design', 'Farben, Fortschrittsbalken und Buttons des Videoplayers passend zum Theme. Funktionen und Player-Plugins bleiben unverändert.', toggleCtl('player.theme')));
      add(row('SyncPlay und Cast oben im Player ausblenden', 'Die beiden Symbole oben rechts im Player', toggleCtl('player.hideTopActions')));
      add(row('Größe der Steuerleiste', 'Kompakt nimmt weniger vom Bild ein: kleinere Buttons, schmalere Leiste', selectCtl('player.size', [['compact', 'Kompakt'], ['normal', 'Normal']])));
      add(row('Steuerung ausblenden nach', 'Wie lange nach der letzten Mausbewegung die Bedienelemente sichtbar bleiben (Jellyfin selbst: 3 Sekunden)', selectCtl('player.hideDelay', [['2', '2 Sekunden'], ['3', '3 Sekunden (Jellyfin)'], ['5', '5 Sekunden']])));
      if (!ktFixed) add(row('Steuerleiste als Glas', 'Die Bedienelemente schweben auf einer abgerundeten Glasfläche über dem Bild ', toggleCtl('player.glass')));
      add(row('Medien-Buttons mittig', 'Wiedergabe, Spulen und Titelwechsel in der Mitte der Leiste; bei zu wenig Platz (schmales Fenster, viele Plugin-Buttons) automatisch wie bisher links', toggleCtl('player.centerControls')));
      add(row('Vorschlag am Filmende', 'Beim Abspann (oder 2 Minuten vor Ende) einen ähnlichen, noch nicht gesehenen Film vorschlagen. Das Video wird dabei verkleinert; „Schließen“ stellt die volle Größe wieder her.', toggleCtl('player.nextMovie')));
      add(row('Episodenliste (Plugin) anpassen', 'Das Fenster des Plugins „In-Player Episode Preview“ als Panel rechts im Player, im Design des Themes', toggleCtl('player.episodePanel')));
    } else if (activeTab === 'updates') {
      renderUpdatesTab(add);
    } else if (activeTab === 'ratings') {
      add(el('h3', { text: 'Quellen' }));
      add(row('IMDb', 'Benötigt einen OMDb-Schlüssel (unten) – ohne Schlüssel wird ersatzweise die Community-Bewertung (★) gezeigt', toggleCtl('ratings.imdb')));
      add(row('Rotten Tomatoes', 'Ohne Schlüssel: Kritiker-Wertung aus Jellyfin', toggleCtl('ratings.rt')));
      add(row('Metacritic', 'Benötigt einen OMDb-Schlüssel', toggleCtl('ratings.mc')));
      add(row('Community-Bewertung (★)', 'Bewertung aus den Jellyfin-Metadaten (meist TMDB)', toggleCtl('ratings.community')));
      add(el('h3', { text: 'Anzeige' }));
      add(row('In der Media Bar', null, toggleCtl('ratings.inMediaBar')));
      add(row('Auf Film- und Serienseiten', 'Unter der Infozeile (Jahr, Laufzeit …)', toggleCtl('ratings.onDetails')));
      add(row('Jellyfins eigene Sterne/Tomaten dort ausblenden', 'Vermeidet doppelte Angaben', toggleCtl('ratings.hideJellyfinRatings')));
      add(row('Größe', null, rangeCtl('ratings.size', 0.7, 1.8, 0.05, function (v) { return Math.round(v * 100) + ' %'; })));
      add(row('Darstellung', null, selectCtl('ratings.style', [['badges', 'Farbige Plaketten'], ['plain', 'Schlicht (nur Symbol und Wert)']])));
      add(el('h3', { text: 'OMDb-Schlüssel' }));
      var keyInput = el('input', { type: 'text', spellcheck: 'false', placeholder: 'z. B. a1b2c3d4', value: S.ratings.omdbKey || '' });
      keyInput.addEventListener('change', function () { S.ratings.omdbKey = keyInput.value.trim(); omdbMem = {}; changed('ratings.omdbKey'); });
      var keyOut = el('small', { class: 'jdx-keyout' });
      add(el('div', { class: 'jdx-row' }, [el('label', null, ['API-Schlüssel', el('small', { text: 'Kostenlos unter omdbapi.com → „API Key“ (1.000 Abfragen/Tag). Ergebnisse werden 14 Tage zwischengespeichert.' }), keyOut]),
        el('div', { class: 'jdx-range' }, [keyInput, el('button', { class: 'jdx-b', type: 'button', text: 'Testen', onclick: function () { S.ratings.omdbKey = keyInput.value.trim(); save(); testOmdbKey(keyOut); } })])]));
    } else if (activeTab === 'anim') {
      add(el('h3', { text: 'Hover über Poster und Medienfelder' }));
      add(tiles('hover', HOVERS));
      add(el('div', { class: 'jdx-row' }, [el('label', null, ['Vorschau', el('small', { text: 'Mit der Maus über die Karten fahren' })]), hoverPreview()]));
      add(el('h3', { text: 'Allgemein' }));
      add(row('Seitenwechsel', 'Animation beim Öffnen einer Seite', selectCtl('pageAnim', PAGE_ANIMS)));
      var sysReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      add(row('Animationen reduzieren', sysReduced
        ? 'Hinweis: In Windows sind „Animationseffekte“ ausgeschaltet. JellyDrax zeigt Animationen trotzdem, solange dieser Schalter aus ist.'
        : 'Schaltet Übergänge und Bewegungen weitgehend ab', toggleCtl('reduceMotion')));
      add(row('Geschwindigkeit', 'Faktor für alle Animationen (kleiner = schneller)', rangeCtl('speed', 0.5, 2, 0.1, function (v) { return v.toFixed(1) + '×'; })));
    } else if (activeTab === 'home') {
      if (fadeOn) { add(el('h3', { text: 'Größe der Karten' })); fadeSizeRows(add); }
      add(el('h3', { text: 'Darstellung' }));
      if (!ktFixed) add(row('Rubriken als Glas-Blöcke', 'Jede Rubrik steht auf einer eigenen abgerundeten Glasfläche statt durchgehend auf dem Hintergrund', toggleCtl('home.blocks')));
      if (!fadeOn) add(row('Kompakt-Modus', 'Die ganze Startseite rückt enger zusammen: etwa 25 % kleinere Karten, kleinere Überschriften und Kartentexte, weniger Abstand zwischen den Rubriken. Mehr Titel pro Reihe.', toggleCtl('home.compact')));
      add(row('Scrollleiste ausblenden', 'Scrollen per Mausrad und Touchpad bleibt möglich', toggleCtl('hideScrollbar')));
      add(el('h3', { text: 'Meine Medien' }));
      if (!ktTiles) add(row('Rubriken-Reihe zentrieren', 'Die Bibliotheks-Buttons unter der Media Bar mittig ausrichten', toggleCtl('centerLibraries')));
      if (!ktTiles) add(row('Titel der ersten Rubrik ausblenden', 'z. B. „Meine Medien“', toggleCtl('hideFirstTitle')));
      sectionRows(add, 'libraries');
      add(el('h3', { text: 'Weiterschauen & Als Nächstes' }));
      add(row('Zu einem Block zusammenfassen', 'Angefangene Titel und die nächsten Folgen deiner Serien in einem Block statt in zwei Rubriken. Aus: Jellyfins eigene Rubriken.', toggleCtl('home.continue.merge', renderTab)));
      if (S.home.continue.merge) {
        add(tiles('home.continue.style', CONT_STYLES, contSketch));
        add(row('Kartenform', 'Querformat zeigt das Bild der Szene bzw. Serie, Hochformat das Poster', selectCtl('home.continue.shape', [['backdrop', 'Querformat'], ['portrait', 'Poster (Hochformat)']])));
      }
      if (S.home.continue.merge && isFade()) add(row('Freie Plätze füllen', 'Ist neben deinen angefangenen Titeln Platz, stehen dort Vorschläge: der nächste Teil einer Filmreihe, die du gerade schaust, und ein ungesehener Film für heute Abend (wechselt täglich).', toggleCtl('home.continue.suggest')));
      sectionRows(add, 'continue');
      add(el('h3', { text: 'Statistik' }));
      add(row('Statistik der Woche anzeigen', 'Geschaute Stunden seit Montag, Genres und Tage in Folge, zusammen für alle Geräte deines Kontos. In JellyDrax wird die abgespielte Zeit gemessen und in deinem Konto auf dem Server gespeichert; Wiedergaben in anderen Apps kommen aus dem Protokoll des Servers (für Administratoren lesbar), sonst werden sie geschätzt. Mit dem Server-Plugin „Playback Reporting“ zählen auch dort die Pausen nicht mit. Aus: Es wird auch nichts gemessen.', toggleCtl('stats.enabled')));
      add(el('h3', { text: 'Neu hinzugefügt' }));
      sectionRows(add, 'latest');
      add(row('Nur Titel der letzten', 'Ältere Titel blendet JellyDrax in „Kürzlich hinzugefügt“ aus; eine Rubrik ohne neue Titel verschwindet ganz..', selectCtl('home.sections.latest.maxDays', [['3', '3 Tage'], ['7', '7 Tage'], ['14', '14 Tage'], ['30', '30 Tage'], ['0', 'Unbegrenzt (wie Jellyfin)']])));
      add(el('h3', { text: 'Top 10 der Woche' }));
      add(row('Top 10 anzeigen', 'Die zehn beliebtesten Titel wie bei Netflix – berechnet aus den Wiedergaben der letzten 7 Tage aller Benutzer (als Administrator, sonst nur deine) und jede Kalenderwoche neu. Zwei Karten wie die Media Bar „Duo“: links die Filme, rechts die Serien als Rangliste. Erscheint unter Jellyfins Rubriken, über den Genre-Rubriken.', toggleCtl('top10.enabled')));
      add(row('Top 10 Filme', null, toggleCtl('top10.movies')));
      add(row('Top 10 Serien', null, toggleCtl('top10.series')));
      if (ktFixed) add(row('Darstellung', 'Posterreihen: je eine Reihe mit Postern und Rangzahl, wie die übrigen Rubriken. Farbige Rangliste: Zeilen in den Farben des Designs, daneben das Poster.', selectCtl('top10.layout', [['rows', 'Posterreihen'], ['list', 'Farbige Rangliste']])));
      add(el('h3', { text: 'Genre-Rubriken' }));
      add(row('Genre-Rubriken anzeigen', 'Reihen wie Action, Komödie oder Science-Fiction – jedes Genre nur einmal, auch wenn es in der Mediathek unterschiedlich heißt (z. B. „Comedy“ und „Komödie“)', toggleCtl('genres.enabled')));
      add(row('Position', null, selectCtl('genres.position', [['after', 'Nach den Jellyfin-Rubriken'], ['before', 'Vor den Jellyfin-Rubriken']])));
      add(row('Medientypen', null, selectCtl('genres.types', [['both', 'Filme und Serien'], ['movies', 'Nur Filme'], ['series', 'Nur Serien']])));
      add(row('Reihenfolge der Titel', null, selectCtl('genres.sort', [['random', 'Zufällig'], ['latest', 'Neu hinzugefügt'], ['rating', 'Am besten bewertet']])));
      add(row('Titel pro Rubrik', null, rangeCtl('genres.count', 8, 50, 1, String)));
      sectionRows(add, 'genres', 'home.sections.genres.shape');
      var gl = GENRES.list;
      if (!gl) {
        add(el('div', { class: 'jdx-row' }, [el('label', null, ['Genres', el('small', { text: 'Werden geladen, sobald die Startseite geöffnet war.' })])]));
      } else {
        var current = chosenGenres().map(function (g) { return g.key; });
        var checks = el('div', { class: 'jdx-checks jdx-genre-checks' });
        gl.forEach(function (g) {
          var cb = el('input', { type: 'checkbox' });
          cb.checked = current.indexOf(g.key) >= 0;
          cb.addEventListener('change', function () {
            var sel = chosenGenres().map(function (x) { return x.key; }).filter(function (k) { return k !== g.key; });
            if (cb.checked) sel.push(g.key);
            S.genres.selected = sel;
            changed('genres.selected');
          });
          var merged = g.names.length > 1 ? ' (' + g.names.join(' + ') + ')' : '';
          checks.appendChild(el('label', { title: g.names.join(', ') }, [cb, g.label + (g.count ? ' · ' + g.count : '') + merged]));
        });
        add(el('div', { class: 'jdx-row jdx-row-col' }, [el('label', null, ['Angezeigte Genres', el('small', { text: 'Reihenfolge wie ausgewählt. Gleiche Genres in verschiedenen Schreibweisen sind zusammengefasst (in Klammern).' })]), checks]));
        add(el('div', { class: 'jdx-buttons' }, [el('button', { class: 'jdx-b', type: 'button', text: 'Automatisch (die 6 größten)', onclick: function () { S.genres.selected = null; changed('genres.selected'); renderTab(); } })]));
      }
    } else if (activeTab === 'advanced') {
      if (needsReload) {
        add(el('div', { class: 'jdx-note' }, [el('span', { text: 'Diese Änderung wird nach dem Neuladen wirksam.' }),
          el('button', { class: 'jdx-b primary', type: 'button', text: 'Jetzt neu laden', onclick: function () { location.reload(); } })]));
      }
      if (FEATURES.frameless) {
        var fl = el('input', { type: 'checkbox' });
        fl.checked = WIN.frameless;
        fl.addEventListener('change', function () { winPost('set-frameless', { value: fl.checked }); });
        add(row('Titelleiste ausblenden', 'Minimieren, Maximieren und Schließen sitzen dann rechts in der Kopfleiste; verschieben über die freie Fläche der Kopfleiste, Doppelklick maximiert, Rechtsklick öffnet das Fenstermenü.',
          el('span', { class: 'jdx-switch' }, [fl, el('span')])));
      }
      add(row('Server-CSS ignorieren', 'Das unter Dashboard → Branding hinterlegte CSS (z. B. ElegantFin) wird nicht geladen. Plugins und Player bleiben unverändert.',
        toggleCtl('ignoreServerCss', function () { needsReload = true; renderTab(); })));
      add(el('h3', { text: 'Eigenes CSS' }));
      var ta = el('textarea', { spellcheck: 'false' });
      ta.value = S.customCss || '';
      var t;
      ta.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { S.customCss = ta.value; changed('customCss'); }, 300); });
      add(ta);
      add(el('h3', { text: 'Einstellungen' }));
      add(el('div', { class: 'jdx-buttons' }, [
        el('button', { class: 'jdx-b', type: 'button', text: 'Exportieren (Zwischenablage)', onclick: function (e) {
          var b = e.currentTarget;
          navigator.clipboard.writeText(JSON.stringify(S, null, 2)).then(function () { b.textContent = 'Kopiert ✓'; });
        } }),
        el('button', { class: 'jdx-b', type: 'button', text: 'Importieren', onclick: function () {
          var raw = prompt('JellyDrax-Einstellungen (JSON) einfügen:');
          if (!raw) return;
          try { S = migrate(merge(DEFAULTS, JSON.parse(raw))); changed('import'); refreshMediaBar(true); renderTab(); } catch (err) { alert('Ungültige Einstellungen: ' + err.message); }
        } }),
        el('button', { class: 'jdx-b danger', type: 'button', text: 'Alles zurücksetzen', onclick: function () {
          if (!confirm('Alle JellyDrax-Einstellungen auf Standard zurücksetzen?')) return;
          S = clone(DEFAULTS); changed('reset'); refreshMediaBar(true); renderTab();
        } })
      ]));
    }
    c.scrollTop = scroll;
  }

  function openSettings(tab) {
    if (tab) activeTab = tab;
    var existing = document.getElementById('jdx-settings');
    if (existing) { renderTab(); return; }
    var nav = el('nav', null, [
      el('div', { class: 'jdx-brand' }, [el('i'), el('div', null, ['JellyDrax Beta', el('small', { text: 'Client-Einstellungen' })])])
    ]);
    TABS.forEach(function (t) {
      nav.appendChild(el('button', { type: 'button', 'data-tab': t.id, onclick: function () { activeTab = t.id; renderTab(); } }, [icon(t.icon), t.label]));
    });
    nav.appendChild(el('div', { class: 'jdx-spacer' }));
    nav.appendChild(el('div', { class: 'jdx-ver', text: 'Version ' + VERSION }));

    var root = el('div', { id: 'jdx-settings', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'JellyDrax-Einstellungen' }, [
      el('div', { class: 'jdx-panel' }, [
        nav,
        el('main', null, [
          el('header', null, [el('h2'), el('button', { class: 'jdx-close', type: 'button', title: 'Schließen (Esc)', text: '✕', onclick: closeSettings })]),
          el('div', { class: 'jdx-content' })
        ])
      ])
    ]);
    root.addEventListener('mousedown', function (e) { if (e.target === root) closeSettings(); });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeSettings(); } }, true);
    // Tastatureingaben nicht an Jellyfin weiterreichen (Shortcuts)
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { root.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(root);
    renderTab();
    syncPause();
    var first = root.querySelector('nav button.is-active');
    if (first) first.focus();
  }

  function closeSettings() {
    var root = document.getElementById('jdx-settings');
    if (root) root.remove();
    syncPause();
  }

  // ----------------------------------------------- Button in der Kopfleiste

  var PALETTE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>';
  var headerMisses = 0;

  function removeFab() { var f = document.getElementById('jdx-fab'); if (f) f.remove(); }

  function isVisible(n) { return !!(n && n.getClientRects().length); }

  function ensureHeaderButton() {
    // Buttons in unsichtbaren Kopfleisten entfernen (Jellyfin 12 behält die alte Kopfleiste
    // versteckt im DOM – dort eingefügte Buttons sieht man nicht)
    document.querySelectorAll('.jdx-headerBtn, .jdx-toolbarBtn').forEach(function (b) { if (!isVisible(b)) b.remove(); });

    // a) moderne Kopfleiste (Jellyfin 10.11+/12.x, Standard)
    var toolbar = Array.prototype.filter.call(document.querySelectorAll('.MuiAppBar-root .MuiToolbar-root'), isVisible)[0];
    if (toolbar) {
      headerMisses = 0; removeFab();
      if (toolbar.querySelector('.jdx-toolbarBtn')) return;
      var ref = toolbar.querySelector('a[href*="search"]') ||
        toolbar.querySelector('[aria-label*="Such"], [aria-label*="Search"]');
      var like = ref || toolbar.querySelector('.MuiIconButton-root');
      var btn = document.createElement('button');
      btn.type = 'button';
      // gleiche Klassen wie der Such-Button -> identisches Aussehen
      btn.className = (like ? like.className.replace(/\bMui-disabled\b/g, '') : 'MuiButtonBase-root MuiIconButton-root') + ' jdx-toolbarBtn';
      btn.title = 'JellyDrax-Design (Strg+,)';
      btn.setAttribute('aria-label', 'JellyDrax-Design');
      btn.style.color = 'inherit';
      btn.innerHTML = PALETTE_SVG;
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openSettings(); });
      if (ref && ref.parentNode) ref.parentNode.insertBefore(btn, ref);
      else {
        // ohne Suche (z. B. Dashboard mit Hilfe-Button): in dieselbe Symbol-Box wie die übrigen Buttons,
        // sonst stünde die Palette als eigene Insel neben ihnen
        var box = toolbar.querySelector(':scope > .MuiBox-root');
        if (box && !box.querySelector('[aria-controls="app-user-menu"]')) box.appendChild(btn);
        else toolbar.insertBefore(btn, toolbar.lastElementChild);
      }
      return;
    }

    // b) klassische Kopfleiste (Legacy-Layout / TV)
    var right = Array.prototype.filter.call(document.querySelectorAll('.skinHeader:not(.osdHeader) .headerRight'), isVisible)[0];
    if (right) {
      headerMisses = 0; removeFab();
      if (right.querySelector('.jdx-headerBtn')) return;
      var b = el('button', { type: 'button', class: 'headerButton headerButtonRight paper-icon-button-light jdx-headerBtn', title: 'JellyDrax-Design (Strg+,)' }, [icon('palette')]);
      b.addEventListener('click', function () { openSettings(); });
      var user = right.querySelector('.headerUserButton');
      right.insertBefore(b, user || null);
      return;
    }

    // c) keine sichtbare Kopfleiste -> schwebender Button (nicht im Player)
    if (/^#\/?video/.test(location.hash) || /\/video$/.test(location.pathname) || document.documentElement.classList.contains('transparentDocument')) { removeFab(); return; }
    if (!userId() || ++headerMisses < 4 || document.getElementById('jdx-fab')) return;
    var fab = document.createElement('button');
    fab.id = 'jdx-fab';
    fab.type = 'button';
    fab.title = 'JellyDrax-Design (Strg+,)';
    fab.innerHTML = PALETTE_SVG;
    fab.addEventListener('click', function () { openSettings(); });
    document.body.appendChild(fab);
  }

  // =============================================================== Start

  var started = false;

  function isJellyfin() {
    return !!(window.ApiClient || document.querySelector('.skinHeader, .mainAnimatedPages, #reactRoot .skinBody, .skinBody'));
  }

  // Buchstabenleiste der Bibliotheken: Sie steht in der zweiten Zeile der Kopfleiste, möglichst in der Mitte, sonst in der
  // breitesten Lücke zwischen deren Knöpfen. Die Knöpfe sind je Bibliothek und Design verschieden breit, deshalb wird gemessen.
  function placeAlpha() {
    var a = Array.prototype.filter.call(document.querySelectorAll('.mainAnimatedPage:not(.hide) .alphaPicker-fixed-right'), function (x) { return x.offsetWidth; })[0];
    if (!a) return;
    // Jellyfins ältere Listen (Ordner, Genres …) haben eine eigene Leiste; dort steht sie in der Zeile der Seite und scrollt mit
    var old = a.classList.contains('alphaPicker');
    var row = old ? (a.closest('.pageTabContent') || a.closest('.mainAnimatedPage')).querySelector('.itemsViewSettingsContainer') :
      document.querySelector('.MuiAppBar-root > .MuiToolbar-root + .MuiToolbar-root');
    var W = document.documentElement.clientWidth, pad = 12, w = a.offsetWidth, h = a.offsetHeight;
    if (!row || !w) return;
    // die Knöpfe selbst messen: der rechte Behälter von Jellyfin füllt die ganze Zeile
    var r = row.getBoundingClientRect(), used = [], parts = row.querySelectorAll('button, a, input, .paging, .MuiChip-root, .MuiTypography-root');
    for (var i = 0; i < parts.length; i++) {
      var c = parts[i].getBoundingClientRect();
      if (c.width > 1) used.push([c.left, c.right]);
    }
    used.sort(function (x, y) { return x[0] - y[0]; });
    var best = null, from = pad;
    used.concat([[W - pad, W]]).forEach(function (u) {
      // bei gleicher Breite gewinnt die rechte Lücke
      if (!best || u[0] - from >= best[1] - best[0] - 1) best = [from, u[0]];
      from = Math.max(from, u[1]);
    });
    var lo = best[0] + pad, hi = best[1] - pad - w, ok = hi >= lo;
    if (ok) {
      var o = old && a.offsetParent ? a.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      a.style.setProperty('--jdx-az-left', Math.round(Math.max(lo, Math.min(hi, (W - w) / 2)) - o.left) + 'px');
      a.style.setProperty('--jdx-az-top', Math.round(r.top + (r.height - h) / 2 - o.top) + 'px');
    }
    a.setAttribute('data-jdx-az', ok ? 'ok' : 'none');
  }
  function tick() {
    // Fenster minimiert oder verdeckt: nichts prüfen (spart Rechenzeit im Hintergrund)
    if (started && document.hidden) return;
    if (!started) {
      if (!isJellyfin()) return;
      started = true;
      applyAll();
    }
    reportMenu();
    ensureStyles();
    // Zufallsfarbe für den Hover-Rand auch auf Jellyfins eigenen Karten (ohne data-kt)
    var noKt = document.querySelectorAll('.card:not([data-kt])');
    for (var kc = 0; kc < noKt.length; kc++) noKt[kc].setAttribute('data-kt', String(Math.floor(Math.random() * 6)));
    ensureHeaderButton();
    silencePluginBar();
    refreshMediaBar(false);
    refreshGenres(false);
    refreshTop10();
    decorateSections();
    refreshContinue();
    refreshStats();
    ensureDetailRatings();
    decorateDetailPage();
    updateNavState();
    decorateNavIcons();
    placeAlpha();
    moodRefresh();
    fadeRatings();
    fadeHome();
    contSuggest();
    if (S.player.theme && document.querySelector('.videoOsdBottom .buttons')) schedulePlayerLayout();
    refreshNextMovie();
    refreshAdmin();
    adminMenu();
    adminSearch();
    foldSync();
    if (!updateAsked && FEATURES.updates) { updateAsked = true; hostPost({ jdx: 'update-get' }); }
    if (FEATURES.frameless) {
      if (!winAsked) { winAsked = true; hostPost({ jdx: 'win', action: 'get' }); }
      ensureWindowControls();
    }
  }
  // ---- Adminbereich: Gruppen im Menü links auf- und zuklappen (Klick auf die Überschrift). Der Zustand steht am <html>, weil
  // Jellyfin die Listen beim Seitenwechsel neu aufbaut; ausgeblendet wird im CSS. Die geöffnete Seite bleibt immer sichtbar.
  var ADM_HEAD = 'body.dashboardDocument .MuiDrawer-paper .MuiListSubheader-root[id$="-subheader"]';
  function adminMenu() {
    var closed = S.admin.closed.join(' '), r = document.documentElement;
    if (r.getAttribute('data-jdx-adm') !== closed) r.setAttribute('data-jdx-adm', closed);
    document.querySelectorAll(ADM_HEAD).forEach(function (h) {
      var open = String(S.admin.closed.indexOf(h.id.replace('-subheader', '')) < 0);
      if (h.getAttribute('aria-expanded') === open) return;
      h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', open);
    });
  }
  function adminToggle(e) {
    var h = e.target.closest && e.target.closest(ADM_HEAD);
    if (!h || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation();
    var id = h.id.replace('-subheader', ''), at = S.admin.closed.indexOf(id);
    if (at < 0) S.admin.closed.push(id); else S.admin.closed.splice(at, 1);
    save(); adminMenu();
  }
  document.addEventListener('click', adminToggle, true);
  document.addEventListener('keydown', adminToggle, true);

  // ---- Lange Seiten im Adminbereich und in den eigenen Einstellungen: ab drei Abschnitten lassen sie sich über ihre Überschrift
  // auf- und zuklappen, zu Beginn ist nur der erste offen. Ein Abschnitt reicht bis zur nächsten Überschrift oder zum Speichern.
  // Die Felder bleiben dabei im Formular, es wird also immer alles gespeichert.
  var FOLD_MIN = 3;
  // „Transkodierung“ hat von Haus aus keine Abschnitte: Überschrift und das Feld, vor dem sie steht (das erste vorhandene zählt)
  var FOLD_TRANS = [
    ['Hardware und Formate', ['HardwareAccelerationType']],
    ['Tone-Mapping', ['EnableVppTonemapping', 'EnableVideoToolboxTonemapping', 'EnableTonemapping', 'TonemappingAlgorithm']],
    ['Threads und Verzeichnisse', ['EncodingThreadCount']],
    ['Ton', ['EnableAudioVbr']],
    ['Bildqualität', ['MaxMuxingQueueSize']],
    ['Deinterlacing und Untertitel', ['DeinterlaceMethod']],
    ['Drosseln und Segmente', ['EnableThrottling']]
  ];
  function foldPage() { var m = /^#\/((?:dashboard\/|mypreferences)[^?]*)/.exec(location.hash || ''); return m ? m[1].replace(/\/[0-9a-f-]{32,36}(?=\/|$)/ig, '') : ''; }
  function foldTrans(form) {
    FOLD_TRANS.forEach(function (g) {
      var at = null, h = form.querySelector('.jdx-fold-own[data-t="' + g[0] + '"]');
      var f = form.querySelector(g[1].map(function (n) { return '[name="' + n + '"]'; }).join(','));
      for (at = f; at && at.parentElement && at.parentElement.parentElement !== form;) at = at.parentElement;
      if (!at || !at.parentElement) { if (h) h.remove(); return; }
      if (!h) h = el('h2', { class: 'jdx-fold-own MuiTypography-root MuiTypography-h2', 'data-t': g[0], text: g[0] });
      if (at.previousElementSibling !== h) at.parentElement.insertBefore(h, at);
    });
  }
  function foldBody(h) {
    var out = [], e = h.nextElementSibling;
    while (e && !e.matches('h1, h2, [type="submit"], .button-submit') && !e.querySelector('[type="submit"], .button-submit')) { out.push(e); e = e.nextElementSibling; }
    return out;
  }
  function foldHeads(form) {
    return Array.prototype.filter.call(form.querySelectorAll('h2'), function (h) { return !h.closest('.sectionTitleContainer, [role="dialog"]') && foldBody(h).length; });
  }
  function foldKey(page, h) { return page + '|' + (h.textContent || '').trim(); }
  function foldForm() {
    return Array.prototype.filter.call(document.querySelectorAll('body.dashboardDocument main form, .userPreferencesPage form'), function (f) { return f.offsetWidth > 0; })[0];
  }
  function foldSync() {
    var page = foldPage(), form = page && foldForm();
    if (!form) return;
    if (page === 'dashboard/playback/transcoding') foldTrans(form);
    var heads = foldHeads(form), all = form.querySelector('.jdx-fold-all'), shut = 0;
    // manche Abschnitte blendet Jellyfin aus oder erst später ein: sie zählen nicht mit, bekommen ihren Zustand aber gleich
    var seen = heads.filter(function (h) { return h.offsetWidth > 0; });
    if (seen.length < FOLD_MIN) return;
    heads.forEach(function (h) {
      var v = S.admin.fold[foldKey(page, h)], open = v === undefined ? h === seen[0] : !!v, s = open ? 'open' : 'closed';
      if (!open && h.offsetWidth > 0) shut++;
      if (h.getAttribute('data-jdx-fold') !== s) {
        h.setAttribute('data-jdx-fold', s); h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', String(open));
      }
      foldBody(h).forEach(function (e) { if (e.hasAttribute('data-jdx-off') === open) { if (open) e.removeAttribute('data-jdx-off'); else e.setAttribute('data-jdx-off', ''); } });
    });
    // „Alle aufklappen“ über dem ersten Abschnitt
    var f = seen[0], first = f.parentElement.firstElementChild === f ? f.parentElement : f, label = shut ? 'Alle aufklappen' : 'Alle zuklappen';
    if (!all) all = el('button', { type: 'button', class: 'jdx-fold-all' });
    if (all.textContent !== label) all.textContent = label;
    if (all.nextElementSibling !== first) first.parentElement.insertBefore(all, first);
  }
  function foldClick(e) {
    var t = e.target.closest ? e.target : null, h = t && t.closest('[data-jdx-fold]'), all = t && t.closest('.jdx-fold-all'), page = foldPage();
    if (!page || (!h && !all) || (h && t !== h && t.closest('a, button, input'))) return;
    if (e.type === 'keydown' && (all || (e.key !== 'Enter' && e.key !== ' '))) return;   // der Knopf löst selbst einen Klick aus
    e.preventDefault(); e.stopPropagation();
    if (h) S.admin.fold[foldKey(page, h)] = h.getAttribute('data-jdx-fold') === 'open' ? 0 : 1;
    else {
      var heads = foldHeads(all.closest('form')), open = heads.some(function (x) { return x.getAttribute('data-jdx-fold') !== 'open'; });
      heads.forEach(function (x) { S.admin.fold[foldKey(page, x)] = open ? 1 : 0; });
    }
    save(); foldSync();
  }
  document.addEventListener('click', foldClick, true);
  document.addEventListener('keydown', foldClick, true);
  // Ungültige Eingabe in einem zugeklappten Abschnitt: aufklappen, sonst ließe sich ohne Hinweis nicht speichern
  document.addEventListener('invalid', function (e) {
    var page = foldPage(), form = page && e.target.closest && e.target.closest('form');
    if (!form || !e.target.closest('[data-jdx-off]')) return;
    foldHeads(form).forEach(function (h) {
      if (foldBody(h).some(function (b) { return b.contains(e.target); })) S.admin.fold[foldKey(page, h)] = 1;
    });
    save(); foldSync();
  }, true);

  // ---- Suche im Menü des Adminbereichs: findet Seiten und einzelne Einstellungen, auch die eigenen. Ein Treffer öffnet die Seite,
  // klappt den Abschnitt auf und hebt das Feld hervor. Verzeichnis: [Adresse, Titel, Suchwörter, Einstellungen], getrennt mit „|“;
  // „## “ beginnt einen Abschnitt, hinter „~“ stehen Suchwörter. Die Texte sind die der deutschen Oberfläche von Jellyfin.
  var ASR = { q: '', box: null, input: null, list: null, at: 0, hits: [], index: null, jump: 0 };
  var ASR_DATA = [
    ['dashboard', 'Übersicht', 'neustarten herunterfahren server version speicherplatz laufwerk pfade wiedergaben dashboard', ''],
    ['dashboard/settings', 'Allgemein', 'einstellungen', 'Servername|Bevorzugte Anzeigesprache|## Pfade|Cache-Verzeichnis~ordner|Metadaten-Verzeichnis~ordner|## Quick Connect|Quick Connect auf diesem Server aktivieren~anmelden code|## Leistung|Begrenzung für parallele Bibliotheken-Scan-Aufgaben|Begrenzung für parallele Bildkodierung'],
    ['dashboard/branding', 'Branding', 'aussehen logo', 'Aktiviere das Splashscreen-Bild~startbild|Benutzerdefiniertes Bild hochladen|Haftungsausschluss bei der Anmeldung~hinweis text|Benutzerdefinierter CSS-Code~theme design'],
    ['dashboard/users', 'Benutzer', 'konto konten passwort rechte neu anlegen', ''],
    ['dashboard/users', 'Benutzer › Profil', '@', 'Externe Verbindungen zu diesem Server zulassen~fernzugriff|Dieser Benutzer darf den Server verwalten~admin administrator rechte|Erlaube diesem Nutzer, Sammlungen zu bearbeiten|Erlaube diesem Nutzer, Untertitel zu bearbeiten|Live-TV Zugriff zulassen|Medienwiedergabe zulassen|Bitratenlimit für Internet-Streaming (Mbit/s)|SyncPlay-Zugriff|Erlaube Medienlöschung von~löschen|Fernsteuerung anderer Benutzer zulassen|Mediendownloads zulassen~herunterladen|Diesen Benutzer sperren|Verberge diesen Benutzer in den Anmeldebildschirmen|Fehlgeschlagene Anmeldeversuche, bevor der Benutzer gesperrt wird|Maximale Anzahl von gleichzeitigen Benutzer-Sitzungen'],
    ['dashboard/users', 'Benutzer › Zugang', '@', 'Bibliothekszugriff~bibliotheken freigeben'],
    ['dashboard/users', 'Benutzer › Kindersicherung', '@', 'Maximal erlaubte Altersfreigabe~fsk jugendschutz|Erlaube Einträge mit Tags|Blockiere Inhalte mit Tags'],
    ['dashboard/users', 'Benutzer › Passwort', '@', 'Neues Passwort~kennwort ändern'],
    ['dashboard/libraries', 'Bibliotheken', 'medienbibliothek hinzufügen scannen ordner filme serien', ''],
    ['dashboard/libraries/display', 'Bibliotheken › Anzeige', '', 'Verhalten des Hinzufügedatums bei neuen Inhalten|Anzeigen einer Ordneransicht zum Anzeigen einfacher Medienordner|Specials in den Staffeln anzeigen, in den sie ausgestrahlt wurden|Gruppiere Filme in Sammlungen|Serien in Kollektionen gruppieren|Externe Inhalte in Empfehlungen aktivieren~vorschläge'],
    ['dashboard/libraries/metadata', 'Bibliotheken › Metadaten', '', '## Bevorzugte Metadaten-Sprache|Sprache|Land/Region|## Kapitelbilder|Intervall|Auflösung'],
    ['dashboard/libraries/nfo', 'Bibliotheken › NFO-Einstellungen', '', 'Speichere den Gesehen-Status in NFO-Dateien für|Bildpfade in NFO-Dateien speichern|Pfadersetzung aktivieren|Kopiere extrafanart nach extrathumbs Feld'],
    ['dashboard/playback/transcoding', 'Wiedergabe › Transkodierung', 'transcoding umwandeln', '## Hardware und Formate|Hardwarebeschleunigung~gpu grafikkarte nvenc nvidia intel quicksync qsv amd vaapi|Kodierung im HEVC-Format zulassen~h265|Kodierung im AV1-Format erlauben|## Tone-Mapping|Wähle den zu verwendenden Tone-Mapping-Algorithmus aus~hdr sdr farben|Tone-Mapping-Bereich|Tone-Mapping-Entsättigung|Tone-Mapping-Spitze|Tone-Mapping-Parameter|## Threads und Verzeichnisse|Anzahl der Transkodierungsthreads~cpu prozessor|FFmpeg-Verzeichnis|Transkodierungspfad~ordner temp|Verzeichnis für Ausweichschriftarten|Ausweichschriftarten aktivieren~fonts|## Ton|Aktiviere Audiokodierung mit variabler Bitrate (VBR)|Audioverstärkung beim Heruntermischen~lautstärke downmix|Stereo-Downmix-Algorithmus|Audio Vorspul-Methode.|## Bildqualität|Maximale Größe der Muxing-Warteschlange|Kodierungsvoreinstellung~preset|CRF für Kodierung in H.265~hevc|CRF für Kodierung in H.264|## Deinterlacing und Untertitel|Deinterlacing-Methode|Verdoppelung der Bildfrequenz beim Deinterlacing|Echtzeit Extraktion von Untertiteln erlauben|## Drosseln und Segmente|Transkodierung drosseln|Segmente löschen|Drosseln nach|Dauer, die Segmente behalten werden'],
    ['dashboard/playback/resume', 'Wiedergabe › Fortsetzen', 'weiterschauen', 'Minimale Prozent für Wiederaufnahme|Maximale Prozent für Wiederaufnahme~gesehen|Minimale Hörbuch-Fortsetzung in Minuten|Verbleibende Minuten des Hörbuches zum Fortsetzen|Minimale Dauer für Wiederaufnahme'],
    ['dashboard/playback/streaming', 'Wiedergabe › Streaming', '', 'Bitratenlimit für Internet-Streaming (Mbit/s)~bandbreite'],
    ['dashboard/playback/trickplay', 'Wiedergabe › Trickplay', 'vorschaubilder zeitleiste spulen', 'Hardware-Dekoder aktivieren~gpu|Hardwarebeschleunigte MJPEG-Enkodierung aktivieren~gpu|Nur Bilder von Schlüsselbildern erzeugen|Scanverhalten|Prozess-Priorität|Bildintervall|Breitenauflösung|Kachelbreite|Kachelhöhe|JPEG-Qualität|Qscale|FFmpeg-Threads'],
    ['dashboard/devices', 'Geräte', 'abmelden löschen', ''],
    ['dashboard/activity', 'Aktivitäten', 'verlauf anmeldungen', ''],
    ['dashboard/livetv', 'Live-TV', 'fernsehen tuner sender epg', ''],
    ['dashboard/livetv/recordings', 'Digitaler Rekorder', 'aufnehmen dvr', 'Anzahl der Tage, für die Programminformationen geladen werden sollen|Standardaufnahmepfad|Filmaufnahmepfad|Aufnahmepfad für Serien|## Standard-Aufnahmeeinstellungen|Starte wenn möglich|Stoppe wenn möglich|## Nachbearbeitung von Aufnahmen|Anwendung für die Nachbearbeitung|Kommandozeilen-Argumente für die Nachbearbeitung|## Aufzeichnung von Metadaten|Speichern der EPG-Metadaten in NFO|EPG-Bilder der Aufnahme speichern'],
    ['dashboard/plugins', 'Plugins', 'erweiterungen installieren repositories aktualisieren', ''],
    ['dashboard/networking', 'Netzwerk', 'internet', '## Server-Adresseinstellungen|Lokale HTTP-Portnummer|HTTPS aktivieren~ssl|Lokale HTTPS-Portnummer|Basis-URL|An lokale Netzwerkadresse binden|Lokale Netzwerke~lan|Bekannte Proxys~reverse|## HTTPS-Einstellungen|HTTPS erforderlich|Benutzerdefinierter Pfad zum SSL-Zertifikat|Passwort des Zertifikats|## Fernzugriffs-Einstellungen|Externe Verbindungen zu diesem Server zulassen~fernzugriff remote|Filter für externe IP-Adressen|Filtermodus für externe IP-Adressen|Öffentliche HTTP-Portnummer|Öffentliche HTTPS-Portnummer|## IP-Protokolle|IPv4 aktivieren|IPv6 aktivieren|## Netzwerkerkennung|Automatische Erkennung aktivieren|## Firewall- und Proxy-Einstellungen|Die selbe veröffentlichte Server-URI für internen und externen Zugriff verwenden|Veröffentlichte Server-URI'],
    ['dashboard/keys', 'API-Schlüssel', 'key token', ''],
    ['dashboard/backups', 'Backups', 'sicherung wiederherstellen', ''],
    ['dashboard/logs', 'Protokoll', 'log fehler ffmpeg', 'Protokolliere eine Warnung, wenn der Server langsam antwortet|Zeit in ms, nach der eine Antwort als langsam eingestuft wird'],
    ['dashboard/tasks', 'Geplante Aufgaben', 'wartung scannen zeitplan aufräumen', ''],
    ['metadata', 'Metadaten-Manager', 'titel bilder bearbeiten', ''],
    ['mypreferencesdisplay', 'Eigene Einstellungen › Anzeige', '', '## Lokalisierung|Anzeigesprache|Spracheinstellung für Datums-/Zeitangaben|## Anzeige|Anzeigemodus|Theme|Benutzerdefinierter CSS-Code|Server-Dashboard-Theme|Bildschirmschoner|Bildschirmschoner-Zeit|Photo Diashow Intervall|Schnellere Animationen|## Bibliotheken|Größe der Bibliotheksseiten|Hintergründe|Titelsongs|Titelvideos|Fehlende Folgen innerhalb von Staffeln anzeigen|## Als Nächstes|Max. Tage für \'Als Nächstes\'|## Details|Detailbanner'],
    ['mypreferenceshome', 'Eigene Einstellungen › Startseite', '', '## Startseite|Gesehene Inhalte in \'Neueste Medien\' ausblenden|Startseitenbereich 1|## Bibliotheksreihenfolge'],
    ['mypreferencesplayback', 'Eigene Einstellungen › Wiedergabe', '', '## Audioeinstellungen|Maximal erlaubte Audio-Kanäle|Bevorzugte Audiosprache~tonspur|Standardtonspur unabhängig von der Sprache abspielen|VBR-Audiocodierung deaktivieren|## Videoqualität|Qualität des Heimnetzwerk|Google Cast Streaming-Qualität|Maximal erlaubte Auflösung der Videotranskodierung|## Erweitert|Kinomodus~trailer|Nächste Folge automatisch abspielen~autoplay|Untertitel auf Basis des letzten Objekts auswählen|Zeige Informationen zum nächsten Video während der Wiedergabe|Sprungweite vorwärts|Sprungweite rückwärts|Vorspann Segmente~intro überspringen|Abspann Segmente~outro überspringen|## Video Erweitert|DTS zulassen (DCA)|TrueHD aktivieren|Bevorzugter transkodierter Videocodec|## Ton Erweitert|Audio Normalisierung~lautstärke'],
    ['mypreferencessubtitles', 'Eigene Einstellungen › Untertitel', '', 'Bevorzugte Untertitelsprache|Untertitelmodus|Untertitel einbrennen|Untertitelstil|Textgröße|Schriftstärke|Schriftart|Textfarbe|Schlagschatten|Vertikale Position'],
    ['mypreferencescontrols', 'Eigene Einstellungen › Steuerung', '', 'Gamepad aktivieren~controller']
  ];
  function asrFold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss'); }
  function asrIndex() {
    if (ASR.index) return ASR.index;
    ASR.index = [];
    ASR_DATA.forEach(function (d) {
      var sec = '';
      // „@“: Seite eines einzelnen Benutzers, dafür gibt es keinen eigenen Eintrag (erst den Benutzer wählen)
      if (d[2] !== '@') ASR.index.push({ page: d[0], label: d[1].split(' › ').pop(), sub: d[1].indexOf(' › ') > 0 ? d[1].split(' › ')[0] : '', words: d[2], self: true });
      (d[3] ? d[3].split('|') : []).forEach(function (x) {
        if (x.indexOf('## ') === 0) { sec = x.slice(3); return; }
        var p = x.split('~');
        ASR.index.push({ page: d[0], label: p[0], sub: d[1] + (sec ? ' › ' + sec : ''), words: p[1] || '', field: d[2] === '@' ? '' : p[0] });
      });
    });
    ASR.index.forEach(function (e) { e.l = asrFold(e.label); e.w = asrFold(e.words); e.s = asrFold(e.sub); });
    return ASR.index;
  }
  // Plugins stehen nur im Menü selbst: dort nachsehen
  function asrPlugins() {
    return Array.prototype.map.call(document.querySelectorAll('.MuiDrawer-paper a[href^="#/configurationpage"]'), function (a) {
      var t = a.querySelector('.MuiListItemText-primary'), label = ((t || a).textContent || '').trim();
      return { href: a.getAttribute('href'), label: label, sub: 'Plugins', l: asrFold(label), w: 'plugin', s: 'plugins', self: true };
    });
  }
  function asrFind(q) {
    var words = asrFold(q).split(/\s+/).filter(Boolean), out = [];
    if (!words.length) return out;
    asrIndex().concat(asrPlugins()).forEach(function (e, i) {
      var score = 0;
      for (var k = 0; k < words.length; k++) {
        var w = words[k], at = e.l.indexOf(w), s;
        if (at === 0) s = 6; else if (at > 0) s = /[a-z0-9]/.test(e.l.charAt(at - 1)) ? 3 : 5;
        else if ((' ' + e.w).indexOf(' ' + w) >= 0) s = 3; else if (w.length > 2 && e.s.indexOf(w) >= 0) s = 1; else return;
        score += s;
      }
      out.push({ e: e, n: score + (e.self ? 1 : 0), i: i });
    });
    out.sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    // Einträge, bei denen nur der Name der Seite passt, füllen bloß eine kurze Liste auf
    var good = out.filter(function (o) { return o.n > words.length; });
    if (good.length > 2) out = good;
    return out.slice(0, 20).map(function (o) { return o.e; });
  }
  function asrHref(e) { return e.href || '#/' + e.page + (/^mypreferences/.test(e.page) ? '?userId=' + encodeURIComponent(userId() || '') : ''); }
  function asrShow() {
    var r = document.documentElement, on = !!ASR.q.trim();
    if (r.hasAttribute('data-jdx-q') !== on) { if (on) r.setAttribute('data-jdx-q', ''); else r.removeAttribute('data-jdx-q'); }
    ASR.box.querySelector('.jdx-as-x').hidden = !ASR.q;
    ASR.hits = on ? asrFind(ASR.q) : []; ASR.at = 0;
    ASR.list.textContent = '';
    ASR.hits.forEach(function (e, i) {
      var a = el('a', { class: 'jdx-as-hit', href: asrHref(e), role: 'option', id: 'jdx-as-' + i, tabindex: '-1' }, [el('span', { class: 'jdx-as-label', text: e.label })]);
      if (e.sub) a.appendChild(el('span', { class: 'jdx-as-sub', text: e.sub }));
      a.addEventListener('click', function () { asrOpen(e); });
      ASR.list.appendChild(a);
    });
    if (on && !ASR.hits.length) ASR.list.appendChild(el('div', { class: 'jdx-as-none', text: 'Nichts gefunden' }));
    asrMark();
  }
  function asrMark() {
    Array.prototype.forEach.call(ASR.list.querySelectorAll('.jdx-as-hit'), function (a, i) { a.classList.toggle('is-on', i === ASR.at); a.setAttribute('aria-selected', String(i === ASR.at)); });
    var on = ASR.list.querySelector('.is-on');
    if (on) { ASR.input.setAttribute('aria-activedescendant', on.id); on.scrollIntoView({ block: 'nearest' }); } else ASR.input.removeAttribute('aria-activedescendant');
  }
  function asrClear() { ASR.q = ASR.input.value = ''; asrShow(); }
  function asrText(e) { return asrFold(e.textContent).replace(/\s+/g, ' ').replace(/\s*[:*]\s*$/, '').trim(); }
  // Die Seite wird erst geladen: eine Weile nach dem Feld sehen, dann aufklappen und hinspringen
  function asrOpen(e) {
    var run = ++ASR.jump, until = Date.now() + 8000, want = asrFold(e.field || '');
    setTimeout(asrClear, 0);
    if (!want) return;
    var look = function () {
      if (run !== ASR.jump) return;
      var page = foldPage(), form = page === e.page && foldForm();
      var hit = form && Array.prototype.filter.call(form.querySelectorAll('label, legend, .MuiFormLabel-root'), function (x) { return !x.closest('.hide') && asrText(x) === want; })[0];
      if (!hit) { if (Date.now() < until) setTimeout(look, 150); return; }
      foldSync();
      foldHeads(form).forEach(function (h) {
        if (h.getAttribute('data-jdx-fold') === 'closed' && foldBody(h).some(function (b) { return b.contains(hit); })) { S.admin.fold[foldKey(page, h)] = 1; save(); }
      });
      foldSync();
      var box = hit.closest('.MuiFormControl-root, .inputContainer, .selectContainer, .checkboxContainer, .sectioncheckbox') || hit;
      box.scrollIntoView({ block: 'center' });
      box.classList.remove('jdx-as-found'); void box.offsetWidth; box.classList.add('jdx-as-found');
      setTimeout(function () { box.classList.remove('jdx-as-found'); }, 2600);
    };
    setTimeout(look, 60);
  }
  function adminSearch() {
    var first = document.querySelector('body.dashboardDocument .MuiDrawer-paper .MuiList-root[aria-labelledby="server-subheader"]');
    if (!first) return;
    if (!ASR.box) {
      ASR.input = el('input', { type: 'text', class: 'jdx-as-input', placeholder: 'Einstellung suchen', 'aria-label': 'Einstellung suchen', role: 'combobox', 'aria-controls': 'jdx-as-list', 'aria-expanded': 'true', autocomplete: 'off', spellcheck: 'false' });
      ASR.list = el('div', { class: 'jdx-as-list', id: 'jdx-as-list', role: 'listbox' });
      var x = el('button', { type: 'button', class: 'jdx-as-x', 'aria-label': 'Suche leeren' }, [icon('close')]);
      ASR.box = el('div', { class: 'jdx-as' }, [el('div', { class: 'jdx-as-field' }, [icon('search'), ASR.input, x]), ASR.list]);
      ASR.input.addEventListener('input', function () { ASR.q = ASR.input.value; asrShow(); });
      x.addEventListener('click', function () { asrClear(); ASR.input.focus(); });
      ASR.input.addEventListener('keydown', function (e) {
        var n = ASR.hits.length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { ASR.at = (ASR.at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; asrMark(); } }
        else if (e.key === 'Enter') { var on = ASR.list.querySelector('.is-on'); e.preventDefault(); if (on) on.click(); }
        else if (e.key === 'Escape' && ASR.q) { e.preventDefault(); asrClear(); }
        else if (e.key === 'Escape' || e.key === 'Tab') return;
        e.stopPropagation();
      });
      // in schmalen Fenstern schließt Jellyfin das Menü bei jedem Klick darin: nur ein Treffer darf das
      ASR.box.addEventListener('click', function (e) { if (!e.target.closest('.jdx-as-hit')) e.stopPropagation(); });
      asrShow();
    }
    if (first.previousElementSibling !== ASR.box) first.parentElement.insertBefore(ASR.box, first);
  }

  var updateAsked = false, winAsked = false;
  // angemeldeten Nutzer merken (für isAdmin); bei Nutzerwechsel neu laden
  var ADMIN = { uid: null, user: null };
  function refreshAdmin() {
    var a = api(), uid = userId();
    if (!a || !uid || uid === ADMIN.uid) { if (!uid) { ADMIN.uid = null; ADMIN.user = null; } return; }
    ADMIN.uid = uid; ADMIN.user = null;
    fadeSide();
    a.getCurrentUser().then(function (u) { if (ADMIN.uid === uid) { ADMIN.user = u; fadeSide(); } }, function () { ADMIN.uid = null; });
  }
  function isAdmin() { return !!(ADMIN.user && ADMIN.user.Policy && ADMIN.user.Policy.IsAdministrator); }

  window.JellyDrax = {
    version: VERSION,
    openSettings: openSettings,
    closeSettings: closeSettings,
    toggleSettings: function () { document.getElementById('jdx-settings') ? closeSettings() : openSettings(); },
    // für das Kontextmenü des Fensters (Eintrag „Adminbereich“): nur Administratoren
    isAdmin: isAdmin,
    get settings() { return clone(S); },
    themes: THEMES,
    refresh: function () { refreshMediaBar(true); },
    checkUpdates: checkUpdates
  };

  // „Media Bar Enhanced“ (Server-Plugin) bricht ab, wenn es schon läuft. JellyDrax blendet diese Leiste immer aus; ohne die
  // Sperre lädt sie unsichtbar beim Start und dann alle 10 Sekunden große Bilder und zeigt solange ihren Ladebildschirm
  window.mediaBarEnhancedLoaded = true;

  // Farben so früh wie möglich setzen (verhindert Aufblitzen des Standard-Themes)
  if (document.documentElement) {
    document.documentElement.classList.add('jdx');
  }
  document.addEventListener('DOMContentLoaded', tick);
  document.addEventListener('viewshow', function () { CONT.stale = true; STATS.stale = true; setTimeout(tick, 50); }, true);
  window.addEventListener('hashchange', function () { routeClass(); setTimeout(tick, 120); });
  // Klick auf das Logo oben links (Pseudo-Element ::before der ersten Kopfzeilen-Leiste): Startseite neu laden
  document.addEventListener('click', function (e) {
    if (!logoHit(e)) return;
    e.preventDefault();
    e.stopPropagation();
    location.hash = '#/home';
    location.reload();
  }, true);
  window.addEventListener('popstate', function () { routeClass(); setTimeout(tick, 120); });
  window.addEventListener('scroll', updateHeroHeader, { passive: true });
  window.addEventListener('resize', function () { updatePull(); placeAlpha(); fadeHome(); var ht = homeTab(); if (ht) fitCards(ht); });
  document.addEventListener('visibilitychange', syncPause);
  // Tastenkürzel des Fensters (Vollbild, Neu laden, Entwicklertools …) an das Programm geben: Hat die Seite den
  // Fokus, kommen die Tasten sonst nicht immer beim Fenster an. Doppelte Meldungen fängt das Programm ab.
  var HOST_KEYS = { F11: 1, F5: 1, F12: 1, Enter: 2, NumpadEnter: 2, KeyS: 3, KeyI: 3, Escape: 4 };
  window.addEventListener('keydown', function (e) {
    var k = HOST_KEYS[e.code];
    if (!k || !HOST || e.repeat) return;
    if (k === 2 && !(e.altKey && !e.ctrlKey && !e.shiftKey)) return;   // Alt+Enter: Vollbild
    if (k === 3 && !(e.ctrlKey && e.shiftKey && !e.altKey)) return;     // Strg+Umschalt+S / I
    // Esc beendet nur das Fenster-Vollbild (F11); Video-Vollbild und Einstellungsfenster behandeln Esc selbst
    if (k === 4 && !(WIN.fullscreen && !document.fullscreenElement && !document.getElementById('jdx-settings'))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    hostPost({ jdx: 'win', action: 'key', code: e.code, ctrl: e.ctrlKey, shift: e.shiftKey, alt: e.altKey });
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key === ',') { e.preventDefault(); window.JellyDrax.toggleSettings(); }
    else if (e.key === 'Escape' && document.getElementById('jdx-settings')) { e.preventDefault(); e.stopPropagation(); closeSettings(); }
  }, true);
  setInterval(tick, 700);
  // Beim Start kurz öfter nachsehen, damit die Media Bar steht, sobald es die Startseite gibt
  var early = setInterval(function () {
    if (MB.el || performance.now() > 20000 || (started && !S.mediaBar.enabled)) { clearInterval(early); return; }
    if (started && !document.hidden && api() && homeTab() && userId()) tick();
  }, 80);
  // Metro-Stil: in einem zufälligen Takt von 20–40 Sekunden wechseln zufällig viele bunte Kacheln (mindestens zwei)
  // untereinander ihre Startfarben. Die Kacheln, die wechseln, kippen kurz weg.
  function tileFlip(tile, next) {
    if (!tile.animate) { tile.setAttribute('data-c', next); return; }
    // ohne fill: nach dem Kippen bleibt keine gedrehte Endlage hängen (sonst verschwindet die Kachel)
    var out = tile.animate([{ transform: 'perspective(700px) rotateX(0deg)' }, { transform: 'perspective(700px) rotateX(90deg)' }], { duration: 260, easing: 'ease-in' });
    out.onfinish = function () {
      tile.setAttribute('data-c', next);
      tile.animate([{ transform: 'perspective(700px) rotateX(90deg)' }, { transform: 'perspective(700px) rotateX(0deg)' }], { duration: 260, easing: 'ease-out' });
    };
  }
  function tileShuffle() {
    if (document.hidden) return;
    var all = Array.prototype.slice.call(document.querySelectorAll('#homeTab .jdx-kt-tile')).filter(function (t) { return t.isConnected; });
    if (all.length < 2) return;
    // zufällig viele Kacheln (2 bis alle) wählen
    var k = 2 + Math.floor(Math.random() * (all.length - 1));
    var pick = all.slice();
    for (var i = pick.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
    var chosen = pick.slice(0, k);
    // deren Farben untereinander mischen; keine Kachel behält ihre Farbe, wenn möglich
    var colors = chosen.map(function (t) { return t.getAttribute('data-c'); });
    var perm = colors.slice();
    for (var a = 0; a < 8; a++) {
      for (var p = perm.length - 1; p > 0; p--) { var q = Math.floor(Math.random() * (p + 1)); var u = perm[p]; perm[p] = perm[q]; perm[q] = u; }
      if (!perm.some(function (c, idx) { return c === colors[idx]; })) break;
    }
    chosen.forEach(function (tile, idx) { tileFlip(tile, perm[idx]); });
  }
  function tileSchedule() {
    setTimeout(function () { tileShuffle(); tileSchedule(); }, (20 + Math.random() * 20) * 1000);
  }
  if (!window.__jdxTilesScheduled) { window.__jdxTilesScheduled = true; tileSchedule(); }
  tick();
})();
