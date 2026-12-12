package de.jellydrax.beta;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.http.SslError;
import android.widget.FrameLayout;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hauptfenster: ein WebView (Chromium), das das Web-Interface direkt vom Jellyfin-Server lädt
 * (&lt;server&gt;/web/). Server-Plugins und der Jellyfin-Player laufen unverändert; darüber legt
 * JellyDrax (jellydrax.js/.css) ein eigenes Design, eine eigene Media Bar und ein Einstellungsfenster.
 * Gegenstück zu MainForm.cs der Windows-Version.
 */
public class MainActivity extends Activity {
    private static final String TAG = "JellyDrax";
    /** Adresse der lokalen Seiten (Verbinden/Laden/Fehler); ihr Inhalt kommt aus app.html. */
    private static final String LOCAL_URL = "file:///android_asset/jellydrax/app.html";
    private static final int BACKGROUND = 0xFF101010;
    private static final int LOCAL_BACKGROUND = 0xFF0D0B14;
    private static final int REQ_FILE = 1;
    private static final Pattern HEAD = Pattern.compile("<head[^>]*>", Pattern.CASE_INSENSITIVE);

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newCachedThreadPool();
    /** Geheimnis der Brücke: nur die eingefügten Skripte kennen es (nicht z. B. eingebettete Trailer-iframes). */
    private final String token = randomToken();

    private AppSettings settings;
    private FrameLayout root;
    private WebView web;

    private String pageTemplate, clientJs, clientCssJson, shimJs, version;
    /** jellydrax.js samt CSS und Einstellungen; wird beim Laden des Web-Interfaces eingefügt. */
    private volatile String bootstrap;
    private volatile boolean ignoreServerCss = true;
    private volatile String serverUrl;

    private boolean onLocalPage;          // Verbinden-/Lade-/Fehlerseite wird angezeigt
    private String localMode;
    private String serverTarget;          // nach der Lade-Seite dorthin navigieren
    private boolean serverNavPending;     // Server-Navigation, deren Seite noch nicht sichtbar ist
    private boolean clearHistoryPending;  // Lade-Seite aus dem Verlauf entfernen, sobald der Server da ist
    private int navSeq;
    private ServerProbe probe;

    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;
    private ValueCallback<Uri[]> fileCallback;
    private int barColor = BACKGROUND;
    private boolean lightBars;
    private boolean videoPlaying;

    // ------------------------------------------------------------------ Start

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        settings = new AppSettings(this);
        serverUrl = settings.serverUrl;
        ignoreServerCss = settings.ignoreServerCss();
        try {
            version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            version = "?";
        }
        pageTemplate = Assets.read(this, "jellydrax/app.html");
        clientJs = Assets.read(this, "jellydrax/jellydrax.js");
        clientCssJson = JSONObject.quote(Assets.read(this, "jellydrax/jellydrax.css"));
        shimJs = Assets.read(this, "jellydrax/android-host.js").replace("__TOKEN__", token);
        rebuildBootstrap();

        root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        setupWebView();

        Intent intent = getIntent();
        String start = intent != null ? intent.getStringExtra("server") : null;
        if (start != null && !start.trim().isEmpty()) showConnectPage(start, true, null);
        else if (settings.serverUrl != null && !settings.serverUrl.trim().isEmpty()) goToServer();
        else showConnectPage(null, false, null);
    }

    private void setupWebView() {
        WebView.setWebContentsDebuggingEnabled(true); // chrome://inspect (wie die Entwicklertools unter Windows)
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // "Nächste Folge" & Hintergrundmusik ohne Tippen
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setSupportMultipleWindows(true);            // target=_blank -> onCreateWindow -> externer Browser
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new Bridge(), "JdxAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                openExternal(url);
            }
        });
    }

    private static String randomToken() {
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.ROOT, "%02x", x));
        return sb.toString();
    }

    // ------------------------------------------------------------- Navigation

    private void goToServer() {
        if (settings.serverUrl == null || settings.serverUrl.trim().isEmpty()) {
            showConnectPage(null, false, null);
            return;
        }
        // Zuerst die lokale Lade-Seite: Sie bleibt sichtbar und bedienbar (Server wechseln), bis der Server antwortet.
        JSONObject state = new JSONObject();
        put(state, "mode", "loading");
        put(state, "frameless", false);
        put(state, "server", settings.serverUrl);
        showPage(state);
        serverTarget = trimSlash(settings.serverUrl);
    }

    private void startServerNavigation(final String baseUrl) {
        navSeq++;
        final int seq = navSeq;
        serverNavPending = true;
        clearHistoryPending = true;
        // Das Web-Interface wird vom Server selbst ausgeliefert: dadurch greifen dessen Plugins
        // (z. B. JavaScript Injector, Intro Skipper, Custom Tabs) ohne Umwege.
        web.loadUrl(baseUrl + "/web/");
        // Ist der Rechner des Servers aus, meldet das WebView den Fehler erst nach dem TCP-Timeout.
        // Kommt hier binnen 7 s gar keine HTTP-Antwort, wird die Fehlerseite schon vorher gezeigt.
        final boolean trusted = isTrustedUrl(baseUrl);
        io.execute(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection c = null;
                try {
                    c = Http.open(baseUrl + "/System/Info/Public", trusted, 7000);
                    c.getResponseCode();
                } catch (SocketTimeoutException e) {
                    ui.post(new Runnable() {
                        @Override
                        public void run() {
                            if (seq == navSeq && serverNavPending) {
                                web.stopLoading();
                                showErrorPage("Der Server ist nicht erreichbar. Läuft Jellyfin und ist der Rechner im Netzwerk?",
                                        "ServerUnreachable", null);
                            }
                        }
                    });
                } catch (Exception ignored) {
                    // jeder andere Fehler bleibt Sache des WebViews
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        });
    }

    private void showErrorPage(String message, String status, String certHost) {
        JSONObject state = new JSONObject();
        put(state, "mode", "error");
        put(state, "frameless", false);
        put(state, "server", settings.serverUrl);
        put(state, "message", message);
        put(state, "status", status);
        put(state, "certHost", certHost);
        showPage(state);
    }

    private void showConnectPage(String prefill, boolean autoConnect, String error) {
        JSONObject state = new JSONObject();
        put(state, "mode", "connect");
        put(state, "frameless", false);
        put(state, "server", prefill != null ? prefill : (settings.serverUrl != null ? settings.serverUrl : ""));
        put(state, "recent", new JSONArray(settings.recentServers));
        put(state, "autoConnect", autoConnect);
        put(state, "error", error);
        put(state, "canGoBack", settings.serverUrl != null && !settings.serverUrl.trim().isEmpty());
        showPage(state);
    }

    private void showPage(JSONObject state) {
        if (probe != null) probe.cancel();
        if (customView != null) hideCustomView();
        String theme = settings.theme();
        String html = pageTemplate.replace("/*__STATE__*/", shimJs
                + "window.__STATE__ = " + state.toString() + ";"
                + "window.__THEME__ = " + (theme == null ? "null" : JSONObject.quote(theme)) + ";");
        navSeq++;
        serverTarget = null;
        serverNavPending = false;
        onLocalPage = true;
        localMode = state.optString("mode");
        setBarColors(LOCAL_BACKGROUND, false);
        web.loadDataWithBaseURL(LOCAL_URL, html, "text/html", "utf-8", LOCAL_URL);
    }

    private boolean isServerUri(Uri uri) {
        String server = serverUrl;
        if (uri == null || server == null) return false;
        Uri s = Uri.parse(server);
        return s.getScheme() != null && s.getScheme().equalsIgnoreCase(uri.getScheme())
                && s.getHost() != null && s.getHost().equalsIgnoreCase(uri.getHost())
                && port(s) == port(uri);
    }

    private static int port(Uri u) {
        if (u.getPort() != -1) return u.getPort();
        return "https".equalsIgnoreCase(u.getScheme()) ? 443 : 80;
    }

    private boolean isTrustedUrl(String url) {
        return settings.isCertificateTrusted(Uri.parse(url).getHost());
    }

    private static boolean isHttp(String url) {
        return url != null && (url.startsWith("http:") || url.startsWith("https:"));
    }

    private static String trimSlash(String s) {
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        return s;
    }

    private void openExternal(String url) {
        try {
            Intent i;
            if (url.startsWith("intent:")) {
                i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
            } else {
                i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Log.w(TAG, "Keine App für " + url);
        } catch (Exception e) {
            Log.w(TAG, "Link nicht geöffnet: " + url, e);
        }
    }

    // ----------------------------------------------------- JellyDrax-Design

    private void rebuildBootstrap() {
        String features = "{\"updates\":false,\"frameless\":false,\"android\":true}";
        bootstrap = shimJs
                + "window.__JDX_VERSION__=" + JSONObject.quote(version) + ";"
                + "window.__JDX_FEATURES__=" + features + ";"
                + "window.__JDX_CSS__=" + clientCssJson + ";"
                + "window.__JDX_SETTINGS__=" + (settings.client != null ? settings.client : "null") + ";\n"
                + clientJs;
    }

    /** Fügt jellydrax.js ein, falls das Abfangen der Startseite nicht gegriffen hat (z. B. Service Worker). */
    private void ensureClientScript() {
        web.evaluateJavascript("!!window.JellyDrax", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (!onLocalPage && !"true".equals(value) && isServerUri(Uri.parse(String.valueOf(web.getUrl())))) {
                    web.evaluateJavascript(bootstrap, null);
                }
            }
        });
    }

    /** Lädt index.html des Web-Interfaces selbst und setzt jellydrax.js an den Anfang von &lt;head&gt;. */
    private WebResourceResponse interceptIndex(WebResourceRequest req) {
        HttpURLConnection c = null;
        try {
            String url = req.getUrl().toString();
            c = Http.open(url, isTrustedUrl(url), 15000);
            c.setInstanceFollowRedirects(false);
            copyHeaders(req, c);
            if (c.getResponseCode() != 200) return null; // Weiterleitungen/Fehler: WebView lädt selbst
            String type = c.getContentType();
            if (type == null || !type.toLowerCase(Locale.ROOT).contains("text/html")) return null;
            String charset = "UTF-8";
            Matcher cm = Pattern.compile("charset=([\\w-]+)", Pattern.CASE_INSENSITIVE).matcher(type);
            if (cm.find()) charset = cm.group(1);
            String html = new String(Http.readAll(c.getInputStream()), charset);
            String script = "<script>" + bootstrap.replace("</script", "<\\/script") + "</script>";
            Matcher m = HEAD.matcher(html);
            html = m.find() ? html.substring(0, m.end()) + script + html.substring(m.end()) : script + html;
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            return new WebResourceResponse("text/html", "UTF-8", 200, "OK", headers,
                    new ByteArrayInputStream(html.getBytes("UTF-8")));
        } catch (Exception e) {
            Log.w(TAG, "index.html nicht abgefangen", e);
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Branding-Konfiguration selbst abrufen und nur das CustomCss leeren – alles andere bleibt unverändert. */
    private WebResourceResponse interceptBranding(WebResourceRequest req) {
        HttpURLConnection c = null;
        try {
            String url = req.getUrl().toString();
            c = Http.open(url, isTrustedUrl(url), 15000);
            copyHeaders(req, c);
            if (c.getResponseCode() != 200) return null;
            JSONObject json = new JSONObject(new String(Http.readAll(c.getInputStream()), "UTF-8"));
            json.put("CustomCss", "");
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers,
                    new ByteArrayInputStream(json.toString().getBytes("UTF-8")));
        } catch (Exception e) {
            return null; // ohne Antwort lädt das WebView die Originaldaten
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static void copyHeaders(WebResourceRequest req, HttpURLConnection c) {
        for (Map.Entry<String, String> h : req.getRequestHeaders().entrySet()) {
            String k = h.getKey();
            if (k == null || k.equalsIgnoreCase("Host") || k.equalsIgnoreCase("Accept-Encoding")) continue;
            c.setRequestProperty(k, h.getValue());
        }
        String cookies = CookieManager.getInstance().getCookie(req.getUrl().toString());
        if (cookies != null) c.setRequestProperty("Cookie", cookies);
    }

    private static WebResourceResponse emptyCss() {
        return new WebResourceResponse("text/css", "UTF-8", 200, "OK", new HashMap<String, String>(),
                new ByteArrayInputStream(new byte[0]));
    }

    // ------------------------------------------------------------ Nachrichten

    /** Verbindung zu jellydrax.js / app.html (dort als window.jdxHost). */
    private final class Bridge {
        @JavascriptInterface
        public void postMessage(String tok, final String json) {
            if (!token.equals(tok)) return;
            ui.post(new Runnable() {
                @Override
                public void run() {
                    handleMessage(json);
                }
            });
        }
    }

    private void post(JSONObject msg) {
        web.evaluateJavascript("window.__jdxReceive&&window.__jdxReceive(" + msg.toString() + ")", null);
    }

    private void handleMessage(String json) {
        JSONObject msg;
        try {
            msg = new JSONObject(json);
        } catch (Exception e) {
            return;
        }
        String jdx = msg.optString("jdx", null);
        if (jdx != null) {
            if (onLocalPage) return;
            switch (jdx) {
                case "save":
                    JSONObject s = msg.optJSONObject("settings");
                    if (s != null) {
                        settings.client = s.toString();
                        settings.save();
                        ignoreServerCss = settings.ignoreServerCss();
                        rebuildBootstrap();
                    }
                    break;
                case "chrome":
                    applyChromeColors(msg.optString("caption", null), msg.optString("text", null));
                    break;
                case "fetch":
                    proxyFetch(msg.optString("id", null), msg.optString("url", null));
                    break;
                case "win":
                    if ("get".equals(msg.optString("action"))) postWinState();
                    break;
                case "android-playing":
                    videoPlaying = msg.optBoolean("playing");
                    updateKeepScreenOn();
                    break;
                default:
                    break;
            }
            return;
        }
        switch (msg.optString("type")) {
            case "connect":
                connect(msg.optString("url", ""), msg.optBoolean("insecure"));
                break;
            case "cancel":
                if (probe != null) probe.cancel();
                break;
            case "retry":
                goToServer();
                break;
            case "changeServer":
                showConnectPage(null, false, null);
                break;
            case "trustCert":
                String host = msg.optString("host", null);
                if (host != null && !host.trim().isEmpty()) {
                    settings.trustCertificate(host.trim());
                    settings.save();
                }
                goToServer();
                break;
            case "removeRecent":
                settings.removeRecent(msg.optString("url", ""));
                settings.save();
                break;
            default:
                break;
        }
    }

    private void postWinState() {
        JSONObject m = new JSONObject();
        put(m, "jdx", "win-state");
        put(m, "frameless", false);
        put(m, "maximized", false);
        put(m, "fullscreen", customView != null);
        post(m);
    }

    private void connect(final String input, final boolean insecure) {
        if (probe != null) probe.cancel();
        final ServerProbe p = probe = new ServerProbe();
        io.execute(new Runnable() {
            @Override
            public void run() {
                final ServerProbe.Result r = p.probe(input, insecure);
                ui.post(new Runnable() {
                    @Override
                    public void run() {
                        if (r == null || p.isCancelled() || p != probe || !onLocalPage) return;
                        JSONObject res = new JSONObject();
                        put(res, "type", "connectResult");
                        if (r.baseUrl == null) {
                            put(res, "ok", false);
                            put(res, "error", r.error);
                            post(res);
                            return;
                        }
                        if (insecure) settings.trustCertificate(Uri.parse(r.baseUrl).getHost());
                        settings.serverUrl = r.baseUrl;
                        serverUrl = r.baseUrl;
                        settings.addRecent(r.baseUrl);
                        settings.save();
                        put(res, "ok", true);
                        put(res, "name", r.name);
                        put(res, "version", r.version);
                        put(res, "url", r.baseUrl);
                        post(res);
                        ui.postDelayed(new Runnable() {
                            @Override
                            public void run() {
                                if (p == probe && onLocalPage) goToServer();
                            }
                        }, 400);
                    }
                });
            }
        });
    }

    /**
     * Ruft Bewertungen (IMDb/Rotten Tomatoes/Metacritic) über die OMDb-API ab und gibt sie an die Seite zurück.
     * Aus Sicherheitsgründen ausschließlich https://www.omdbapi.com.
     */
    private void proxyFetch(final String id, final String url) {
        if (id == null) return;
        final Uri uri = url == null ? null : Uri.parse(url);
        io.execute(new Runnable() {
            @Override
            public void run() {
                final JSONObject result = new JSONObject();
                put(result, "jdx", "fetchResult");
                put(result, "id", id);
                String host = uri == null ? null : uri.getHost();
                if (uri == null || !"https".equals(uri.getScheme()) || host == null
                        || !(host.equalsIgnoreCase("www.omdbapi.com") || host.equalsIgnoreCase("omdbapi.com"))) {
                    put(result, "ok", false);
                    put(result, "error", "Adresse nicht erlaubt");
                } else {
                    HttpURLConnection c = null;
                    try {
                        c = Http.open(url, false, 15000);
                        int status = c.getResponseCode();
                        String body = Http.readBody(c);
                        // OMDb antwortet bei falschem Schlüssel mit 401 und JSON-Fehlertext -> trotzdem weiterreichen
                        put(result, "ok", (status >= 200 && status < 300) || status == 401);
                        put(result, "status", status);
                        put(result, "body", body);
                    } catch (Exception e) {
                        put(result, "ok", false);
                        put(result, "error", String.valueOf(e.getMessage()));
                    } finally {
                        if (c != null) c.disconnect();
                    }
                }
                ui.post(new Runnable() {
                    @Override
                    public void run() {
                        if (!onLocalPage) post(result);
                    }
                });
            }
        });
    }

    // ------------------------------------------------------- Systemleisten

    /** Färbt Status- und Navigationsleiste passend zum Theme. */
    private void applyChromeColors(String caption, String text) {
        int c = parseColor(caption, BACKGROUND);
        // dunkle Schrift auf der Leiste -> dunkle Symbole (sonst nach Helligkeit der Leiste)
        boolean light = isHexColor(text) ? luminance(Color.parseColor(text)) < 0.4 : luminance(c) > 0.6;
        setBarColors(c, light);
    }

    private static boolean isHexColor(String hex) {
        return hex != null && hex.matches("^#[0-9a-fA-F]{6}$");
    }

    private static int parseColor(String hex, int fallback) {
        return isHexColor(hex) ? Color.parseColor(hex) : fallback;
    }

    private static double luminance(int c) {
        return (0.2126 * Color.red(c) + 0.7152 * Color.green(c) + 0.0722 * Color.blue(c)) / 255.0;
    }

    private void setBarColors(int color, boolean light) {
        barColor = color;
        lightBars = light;
        if (customView != null) return;
        Window w = getWindow();
        w.setStatusBarColor(color);
        w.setNavigationBarColor(color);
        w.getDecorView().setSystemUiVisibility(systemUiFlags());
    }

    private int systemUiFlags() {
        int flags = 0;
        if (lightBars) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        return flags;
    }

    private void updateKeepScreenOn() {
        if (videoPlaying || customView != null) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    // ---------------------------------------------------------------- Vollbild

    private void showCustomView(View view, WebChromeClient.CustomViewCallback callback) {
        if (customView != null) {
            callback.onCustomViewHidden();
            return;
        }
        customView = view;
        customCallback = callback;
        root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setVisibility(View.INVISIBLE);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        updateKeepScreenOn();
        postWinState();
    }

    private void hideCustomView() {
        if (customView == null) return;
        root.removeView(customView);
        customView = null;
        web.setVisibility(View.VISIBLE);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        setBarColors(barColor, lightBars);
        WebChromeClient.CustomViewCallback cb = customCallback;
        customCallback = null;
        if (cb != null) cb.onCustomViewHidden();
        updateKeepScreenOn();
        if (!onLocalPage) postWinState();
    }

    // ------------------------------------------------------- Zurück / Menü

    @Override
    public void onBackPressed() {
        if (customView != null) {
            hideCustomView();
            return;
        }
        if (onLocalPage) {
            if ("connect".equals(localMode) && settings.serverUrl != null && !settings.serverUrl.trim().isEmpty()) goToServer();
            else finish();
            return;
        }
        // offenes JellyDrax-Einstellungsfenster zuerst schließen, dann im Verlauf zurück, am Anfang das App-Menü
        web.evaluateJavascript("(function(){if(document.getElementById('jdx-settings')&&window.JellyDrax){JellyDrax.closeSettings();return 1}return 0})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if ("1".equals(value)) return;
                        if (web.canGoBack()) web.goBack();
                        else showAppMenu();
                    }
                });
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            showAppMenu();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    private void showAppMenu() {
        final boolean server = !onLocalPage;
        final String[] items = server
                ? new String[]{"JellyDrax-Design …", "Server wechseln …", "Neu laden", "Cache leeren und neu laden", "Über JellyDrax Beta", "Beenden"}
                : new String[]{"Server wechseln …", "Über JellyDrax Beta", "Beenden"};
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("JellyDrax Beta")
                .setItems(items, new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        switch (items[which]) {
                            case "JellyDrax-Design …":
                                web.evaluateJavascript("window.JellyDrax && window.JellyDrax.toggleSettings()", null);
                                break;
                            case "Server wechseln …":
                                showConnectPage(null, false, null);
                                break;
                            case "Neu laden":
                                web.reload();
                                break;
                            case "Cache leeren und neu laden":
                                // Anmeldung (localStorage/Cookies) bleibt erhalten, nur zwischengespeicherte Dateien werden gelöscht
                                web.clearCache(true);
                                goToServer();
                                break;
                            case "Über JellyDrax Beta":
                                showAbout();
                                break;
                            case "Beenden":
                                finish();
                                break;
                            default:
                                break;
                        }
                    }
                })
                .show();
    }

    private void showAbout() {
        String ua = web.getSettings().getUserAgentString();
        Matcher m = Pattern.compile("Chrome/([\\d.]+)").matcher(ua);
        String chromium = m.find() ? m.group(1) : "?";
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Über JellyDrax Beta")
                .setMessage("JellyDrax Beta " + version + " für Android\n"
                        + "WebView (Chromium): " + chromium + "\n"
                        + "Server: " + (settings.serverUrl != null ? settings.serverUrl : "–") + "\n\n"
                        + "Zurück-Taste am Anfang des Verlaufs oder Menü-Taste der Fernbedienung: dieses Menü.")
                .setPositiveButton("OK", null)
                .show();
    }

    // ------------------------------------------------------------- Lebenszyklus

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            ValueCallback<Uri[]> cb = fileCallback;
            fileCallback = null;
            if (cb != null) cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onDestroy() {
        if (probe != null) probe.cancel();
        io.shutdownNow();
        if (web != null) {
            root.removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    private static void put(JSONObject o, String key, Object value) {
        try {
            o.put(key, value == null ? JSONObject.NULL : value);
        } catch (Exception ignored) {
            // nur gültige Werte
        }
    }

    // ------------------------------------------------------------ WebView-Client

    private final class Client extends WebViewClient {
        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            onLocalPage = !isHttp(url);
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            if (isHttp(url)) {
                serverNavPending = false;
                ensureClientScript();
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            // Lade-Seite steht -> jetzt zum Server
            if (!isHttp(url)) {
                if (serverTarget != null) {
                    String target = serverTarget;
                    serverTarget = null;
                    startServerNavigation(target);
                }
                return;
            }
            serverNavPending = false;
            if (clearHistoryPending) {
                clearHistoryPending = false;
                web.clearHistory(); // Zurück soll nicht auf der Lade-Seite landen
            }
            ensureClientScript();
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!"GET".equalsIgnoreCase(req.getMethod()) || !isServerUri(u)) return null;
            String path = u.getPath() == null ? "" : u.getPath().toLowerCase(Locale.ROOT);
            if (ignoreServerCss) {
                // Branding-CSS des Servers ignorieren (Jellyfin 10.11+/12.x lädt es über /Branding/Configuration)
                if (path.contains("/branding/css")) return emptyCss();
                if (path.contains("/branding/configuration")) return interceptBranding(req);
            }
            if (req.isForMainFrame() && (path.endsWith("/web/") || path.endsWith("/web/index.html"))) return interceptIndex(req);
            return null;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
            if (!req.isForMainFrame() || !isHttp(req.getUrl().toString())) return;
            String desc = String.valueOf(error.getDescription());
            if (desc.contains("ERR_ABORTED")) return; // abgebrochen / in Download umgewandelt
            serverNavPending = false;
            String message;
            switch (error.getErrorCode()) {
                case ERROR_HOST_LOOKUP:
                    message = "Der Servername konnte nicht aufgelöst werden (DNS).";
                    break;
                case ERROR_CONNECT:
                    message = "Der Server ist nicht erreichbar. Läuft Jellyfin und ist das Gerät im Netzwerk?";
                    break;
                case ERROR_TIMEOUT:
                    message = "Zeitüberschreitung beim Verbinden mit dem Server.";
                    break;
                case ERROR_IO:
                    message = "Die Verbindung wurde unterbrochen.";
                    break;
                case ERROR_FAILED_SSL_HANDSHAKE:
                    message = "Das TLS-Zertifikat des Servers ist ungültig oder selbstsigniert.";
                    break;
                default:
                    message = "Die Seite konnte nicht geladen werden.";
                    break;
            }
            showErrorPage(message, desc, null);
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            Uri u = Uri.parse(error.getUrl());
            if (settings.isCertificateTrusted(u.getHost())) {
                handler.proceed(); // vom Benutzer ausdrücklich bestätigt
                return;
            }
            handler.cancel();
            if (isServerUri(u) && (serverNavPending || !onLocalPage)) {
                showErrorPage("Das TLS-Zertifikat des Servers ist ungültig oder selbstsigniert.", "CertificateIsInvalid", u.getHost());
            }
        }

        // Navigationen im Fenster bleiben im WebView (wie unter Windows); nur fremde Schemata an Android geben.
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleScheme(request.getUrl().toString());
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleScheme(url);
        }

        private boolean handleScheme(String url) {
            String scheme = Uri.parse(url).getScheme();
            if (scheme == null) return false;
            switch (scheme.toLowerCase(Locale.ROOT)) {
                case "http":
                case "https":
                case "about":
                case "data":
                case "blob":
                case "javascript":
                case "file":
                    return false;
                default:
                    openExternal(url);
                    return true;
            }
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            showCustomView(view, callback);
        }

        @Override
        public void onHideCustomView() {
            hideCustomView();
        }

        /** Neue Fenster (Links mit target=_blank, window.open): externe Seiten im Standardbrowser öffnen. */
        @Override
        public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
            final WebView popup = new WebView(MainActivity.this);
            popup.setWebViewClient(new WebViewClient() {
                private boolean done;

                private void go(String url) {
                    if (done || url == null || url.isEmpty() || url.startsWith("about:")) return;
                    done = true;
                    // Seiten des eigenen Servers im App-Fenster (gleiche Anmeldung), alles andere extern
                    if (isServerUri(Uri.parse(url))) web.loadUrl(url);
                    else openExternal(url);
                    ui.post(new Runnable() {
                        @Override
                        public void run() {
                            popup.destroy();
                        }
                    });
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                    go(request.getUrl().toString());
                    return true;
                }

                @Override
                @SuppressWarnings("deprecation")
                public boolean shouldOverrideUrlLoading(WebView v, String url) {
                    go(url);
                    return true;
                }

                @Override
                public void onPageStarted(WebView v, String url, android.graphics.Bitmap favicon) {
                    if (url != null && !url.startsWith("about:")) {
                        v.stopLoading();
                        go(url);
                    }
                }
            });
            WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
            transport.setWebView(popup);
            resultMsg.sendToTarget();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            try {
                startActivityForResult(params.createIntent(), REQ_FILE);
                return true;
            } catch (Exception e) {
                fileCallback = null;
                return false;
            }
        }

        @Override
        public boolean onConsoleMessage(ConsoleMessage m) {
            Log.d(TAG, m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
            return true;
        }
    }

    /** Hilfsklasse zum Lesen der App-Assets. */
    static final class Assets {
        private Assets() {
        }

        static String read(Activity a, String name) {
            try {
                InputStream in = a.getAssets().open(name);
                return new String(Http.readAll(in), "UTF-8");
            } catch (Exception e) {
                throw new IllegalStateException("Asset " + name + " fehlt", e);
            }
        }
    }
}
