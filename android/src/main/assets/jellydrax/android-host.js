/* JellyDrax für Android: stellt window.jdxHost bereit (wie window.chrome.webview unter Windows).
   Nachrichten gehen über die Java-Schnittstelle JdxAndroid an die App; das Token ersetzt die App beim Start
   durch ein Geheimnis, damit eingebettete fremde Seiten (z. B. Trailer-iframes) nichts senden können. */
(function () {
  if (window.jdxHost || !window.JdxAndroid) return;
  var bridge = window.JdxAndroid, token = '__TOKEN__', listeners = [];
  window.jdxHost = {
    postMessage: function (m) { bridge.postMessage(token, JSON.stringify(m)); },
    addEventListener: function (type, fn) { if (type === 'message' && typeof fn === 'function') listeners.push(fn); },
    removeEventListener: function (type, fn) { listeners = listeners.filter(function (f) { return f !== fn; }); }
  };
  window.__jdxReceive = function (m) {
    listeners.slice().forEach(function (fn) {
      try { fn({ data: m }); } catch (e) { setTimeout(function () { throw e; }); }
    });
  };
  // Bildschirm anlassen, solange der Jellyfin-Player ein Video abspielt
  if (/^https?:$/.test(location.protocol)) {
    var playing = false;
    var check = function () {
      var v = document.querySelector('video.htmlvideoplayer');
      var now = !!(v && !v.paused && !v.ended);
      if (now === playing) return;
      playing = now;
      window.jdxHost.postMessage({ jdx: 'android-playing', playing: now });
    };
    ['play', 'playing', 'pause', 'ended', 'emptied'].forEach(function (t) {
      document.addEventListener(t, function () { setTimeout(check, 0); }, true);
    });
    setInterval(check, 5000);
  }
})();
