package de.jellydrax.mobile

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.IOException
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.util.concurrent.Executors

private const val LOCAL = "https://appassets.androidplatform.net"
private const val NO_NET = "Keine Netzverbindung"

/**
 * Zwei übereinanderliegende Ansichten: „web“ zeigt die Oberfläche des Servers (mit jellydrax.js und mobile.js), „local“ die
 * Seiten der App (Verbinden, Downloads). So bleibt die Serverseite geöffnet, während man in den Downloads ist.
 */
class MainActivity : ComponentActivity() {
    private lateinit var root: FrameLayout
    private lateinit var web: MediaWeb
    private lateinit var local: WebView
    private val pool = Executors.newCachedThreadPool()
    private var script: ScriptHandler? = null
    private var scriptServer: String? = null
    /** Über 1 MB: wird beim Start nebenher gelesen, während die App den Server sucht. */
    private val scriptText by lazy { "\nwindow.__JDX_CSS__=" + JSONObject.quote(asset("jellydrax.css") + "\n" + asset("nav.css") + asset("mobile.css")) + ";\n" + asset("mobile.js") + "\n" + asset("jellydrax.js") }
    private var state = JSONObject()
    private var webReady = false          // Serverseite geladen (Downloads lassen sich dann einfach schließen)
    private var localPage = ""            // connect | downloads | "" (ausgeblendet)
    private var offlineReason = ""
    private var attempt = 0               // laufender Verbindungsversuch; ältere Antworten werden verworfen
    private var video = false
    private val gestures by lazy { PlayerGestures(this) }
    private val mini by lazy { Mini(this, { media("toggle") }, { media("seek", it) }, { media("pause") }).also { it.onListen = { on -> web.keep(on) } } }
    private var bottomInset = 0
    private var topInset = 0
    private var typing = false
    private var toDownloads = false       // über die Benachrichtigung geöffnet: nicht zum laufenden Titel springen
    private var custom: View? = null
    private var customDone: WebChromeClient.CustomViewCallback? = null
    private var fileDone: ValueCallback<Array<Uri>>? = null
    private val pick = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        fileDone?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(it.resultCode, it.data)); fileDone = null
    }
    private val askNotify = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}
    private val onChanged: (Boolean) -> Unit = { titles -> if (localPage == "downloads") pushDownloads(); if (titles) pushBadge() }

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        // Manche Starter legen beim Antippen des Symbols eine zweite Ansicht über die laufende App: dann einfach zu dieser zurück
        if (!isTaskRoot && intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_LAUNCHER)) { finish(); return }
        enableEdgeToEdge()
        root = FrameLayout(this)
        setContentView(root)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT) || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            Toast.makeText(this, "Bitte „Android System WebView“ im Play Store aktualisieren – diese Version ist zu alt.", Toast.LENGTH_LONG).show()
            finish(); return
        }
        web = makeWeb(); local = makeWeb()
        root.addView(web, FrameLayout.LayoutParams(-1, -1)); root.addView(local, FrameLayout.LayoutParams(-1, -1))
        web.webViewClient = ServerClient(); local.webViewClient = LocalClient()
        WebViewCompat.addWebMessageListener(local, "JDXN", setOf(LOCAL)) { _, m, _, main, _ -> if (main) onLocal(m.data) }
        ViewCompat.setOnApplyWindowInsetsListener(root) { _, i ->
            val bars = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = i.getInsets(WindowInsetsCompat.Type.ime()).bottom
            // Beim Abspielen füllt das Bild den ganzen Schirm; sonst hält die Seite selbst Abstand zu Uhr und
            // Gestenleiste (--jdxm-top, --jdxm-bottom), damit der Hintergrund des Designs bis an den Rand reicht.
            if (video || custom != null) root.setPadding(0, 0, 0, 0) else root.setPadding(bars.left, 0, bars.right, ime)
            val b = if (ime > 0) 0 else (bars.bottom / resources.displayMetrics.density).toInt()
            if ((ime > 0) != typing) { typing = ime > 0; pushInset() }
            val t = if (video || custom != null) 0 else (bars.top / resources.displayMetrics.density).toInt()
            if (b != bottomInset || t != topInset) { bottomInset = b; topInset = t; pushInset() }
            WindowInsetsCompat.CONSUMED
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() = back() })
        applyLook()
        App.listeners.add(onChanged)
        bg { scriptText.length }
        start()
        if (intent.getStringExtra("open") == "downloads") showDownloads("")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.getStringExtra("open") == "downloads") { toDownloads = true; showDownloads("") }
    }

    override fun onResume() {
        super.onResume()
        if (App.online()) SyncWorker.start(this)
        if (toDownloads) toDownloads = false else PlayerActivity.showListening()
    }

    override fun onStart() {
        super.onStart()
        if (video) mini.stopListening()
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (video) mini.leave()
    }

    override fun onPictureInPictureModeChanged(on: Boolean, c: Configuration) {
        super.onPictureInPictureModeChanged(on, c)
        web.evaluateJavascript("window.JDXM&&JDXM.pip&&JDXM.pip($on)", null)
    }

    private fun media(what: String, ms: Long = 0) = web.evaluateJavascript("window.JDXM&&JDXM.media&&JDXM.media(${JSONObject.quote(what)},$ms)", null)

    override fun onStop() {
        super.onStop()
        // Minifenster geschlossen, Bildschirm aus oder Minifenster abgeschaltet: anhalten, außer es soll nur der Ton laufen
        if (video && !mini.listening) web.evaluateJavascript("document.querySelectorAll('video').forEach(function(v){v.pause()})", null)
    }

    override fun onDestroy() {
        App.listeners.remove(onChanged)
        mini.destroy()
        if (this::web.isInitialized) { root.removeAllViews(); web.destroy(); local.destroy() }
        pool.shutdownNow()
        super.onDestroy()
    }

    // ------------------------------------------------------------- Ansichten

    @SuppressLint("SetJavaScriptEnabled")
    private fun makeWeb() = MediaWeb(this).apply {
        setBackgroundColor(Color.TRANSPARENT)
        overScrollMode = View.OVER_SCROLL_NEVER
        isVerticalScrollBarEnabled = false
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            useWideViewPort = true
            loadWithOverviewMode = true
            textZoom = 100
            setSupportMultipleWindows(false)
        }
        webChromeClient = Chrome()
    }

    private fun asset(name: String) = assets.open(name).bufferedReader().readText()

    /** Skript, das auf Seiten des eigenen Servers vor allen anderen läuft. Andere Adressen bekommen weder Skript noch Brücke. */
    private fun registerScript(server: String) {
        val u = Uri.parse(server)
        val origin = "${u.scheme}://${u.encodedAuthority}"
        if (scriptServer != origin) {
            if (scriptServer != null) WebViewCompat.removeWebMessageListener(web, "JDXN")
            WebViewCompat.addWebMessageListener(web, "JDXN", setOf(origin)) { _, m, _, main, _ -> if (main) onServer(m.data) }
            scriptServer = origin
        }
        script?.remove()
        script = WebViewCompat.addDocumentStartJavaScript(web, SHIM +
            "window.__JDX_VERSION__=${JSONObject.quote(BuildConfig.VERSION_NAME)};window.__JDX_FEATURES__={};" +
            "window.__JDX_SETTINGS__=${Store.client};window.__JDXM__=${mobileInfo()};" + scriptText, setOf(origin))
    }

    private fun mobileInfo() = JSONObject().put("deviceId", Store.deviceId).put("deviceName", Build.MODEL).put("version", BuildConfig.VERSION_NAME).put("bottom", bottomInset).put("top", topInset)
        .put("canPip", Mini.possible(this)).put("pip", Store.pip)

    private fun showLocal(page: String) {
        localPage = page; applyLook()
        local.visibility = View.VISIBLE
        local.requestFocus()
        local.loadUrl("$LOCAL/app/$page.html")
    }

    private fun hideLocal() {
        localPage = ""; applyLook()
        local.visibility = View.GONE
        local.loadUrl("about:blank")
        web.requestFocus()
    }

    private fun showDownloads(reason: String) {
        offlineReason = reason
        showLocal("downloads")
    }

    private fun connectPage(mode: String, extra: JSONObject.() -> Unit = {}) {
        state = JSONObject().put("mode", mode).put("server", Store.server ?: "").put("recent", JSONArray(Store.recent)).apply(extra)
        showLocal("connect")
    }

    // ------------------------------------------------------------- Verbinden

    private fun hasDownloads() = Db.get().visible("state=${St.DONE.ordinal}").isNotEmpty()

    private fun start() {
        val server = Store.server
        webReady = false
        if (server == null) { connectPage("connect"); return }
        if (!App.online() && hasDownloads()) { attempt++; showDownloads(NO_NET); return }
        connectPage("loading")
        val my = ++attempt
        pool.execute {
            try {
                val f = Net.probe(server)
                runOnUiThread { if (my == attempt) openServer(f.url) }
            } catch (e: Net.ProbeError) {
                runOnUiThread {
                    if (my != attempt) return@runOnUiThread
                    if (hasDownloads() && e.certHost == null) showDownloads("Server nicht erreichbar")
                    else connectPage("error") { put("message", e.message); if (e.certHost != null) put("certHost", e.certHost) }
                }
            }
        }
    }

    private fun openServer(url: String) {
        if (Store.server != url) Store.server = url
        Store.addRecent(url)
        registerScript(url)
        web.loadUrl("$url/web/")
    }

    private fun connect(url: String, learn: Boolean) {
        val my = ++attempt
        pool.execute {
            val r = JSONObject().put("type", "connectResult")
            try {
                val f = Net.probe(url, learn)
                r.put("ok", true).put("name", f.name).put("version", f.version)
                runOnUiThread { if (my == attempt) { emit(local, r); web.clearHistory(); openServer(f.url) } }
            } catch (e: Exception) {
                r.put("ok", false).put("error", e.message ?: "Verbindung fehlgeschlagen.")
                runOnUiThread { if (my == attempt) emit(local, r) }
            }
        }
    }

    private fun changeServer() {
        attempt++; webReady = false
        web.loadUrl("about:blank")
        connectPage("connect") { put("canGoBack", Store.server != null) }
    }

    // ------------------------------------------------------------- Nachrichten

    private fun emit(w: WebView, m: JSONObject) = w.evaluateJavascript("window.__jdxEmit&&__jdxEmit($m)", null)

    private fun onLocal(text: String?) {
        val m = try { JSONObject(text ?: return) } catch (e: Exception) { return }
        when (m.optString("type")) {
            "connect" -> connect(m.optString("url"), m.optBoolean("insecure"))
            "cancel" -> attempt++
            "retry" -> start()
            "changeServer" -> changeServer()
            "trustCert" -> Store.server?.let { s -> connectPage("connect"); connect(s, true) }
            "removeRecent" -> Store.recent = Store.recent.filter { it != m.optString("url") }
            "downloads" -> showDownloads(m.optString("reason"))
            "ready" -> { pushInset(); pushDownloads() }
            "nav" -> if (webReady) { hideLocal(); emit(web, JSONObject().put("jdxm", "nav").put("to", m.optString("to"))) } else start()
            "wifiOnly" -> { Store.wifiOnly = m.optBoolean("value"); Downloads.start(true); pushDownloads() }
            "play" -> item(m)?.let { play(it) }
            "pause" -> item(m)?.let { bg { Downloads.pause(it) } }
            "resume" -> item(m)?.let { bg { Downloads.resume(it) } }
            "remove" -> item(m)?.let { bg { Downloads.remove(it) } }
        }
    }

    private fun item(m: JSONObject) = Db.get().visible("server=? AND id=?", m.optString("server"), m.optString("id")).firstOrNull()
    private fun bg(f: () -> Unit) { pool.execute(f) }
    private fun play(i: Item) {
        if (i.state == St.DONE) startActivity(Intent(this, PlayerActivity::class.java).putExtra("server", i.server).putExtra("user", i.user).putExtra("id", i.id))
    }

    private fun onServer(text: String?) {
        val m = try { JSONObject(text ?: return) } catch (e: Exception) { return }
        when (m.optString("jdx")) {
            "save" -> m.optJSONObject("settings")?.let { Store.client = it.toString(); Store.server?.let(::registerScript) }
            "fetch" -> omdb(m.optString("id"), m.optString("url"))
        }
        when (m.optString("jdxm")) {
            "look" -> m.optJSONObject("look")?.let { Store.look = it.toString(); applyLook() }
            "auth" -> {
                val a = Account(Store.server ?: return, m.optString("user"), m.optString("token"))
                if (a.user.isEmpty() || a.token.isEmpty()) return
                if (Store.account(a.server, a.user) != a) { Store.setAccount(a); SyncWorker.start(this) }
                if (Store.user(a.server) != a.user) { Store.setUser(a.server, a.user); App.changed() }
            }
            "video" -> setVideo(m.optBoolean("on"))
            "full" -> if (!video) immersive(m.optBoolean("on"))   // Vollbild im Buch-, Comic- oder PDF-Leser
            "play" -> if (video) mini.update(Now(m.optString("title"), m.optBoolean("on"), m.optLong("pos"), m.optLong("dur"), m.optInt("w").takeIf { it > 0 } ?: 16, m.optInt("h").takeIf { it > 0 } ?: 9))
            "pip" -> { Store.pip = m.optBoolean("on"); Store.server?.let(::registerScript) }
            "gesture" -> if (video) when (m.optString("at")) {
                "start" -> gestures.start(m.optString("side") == "left")
                "move" -> gestures.move(m.optDouble("by", 0.0).toFloat())
                else -> gestures.end()
            }
            "download" -> download(m)
            "downloads" -> showDownloads("")
            "changeServer" -> changeServer()
            "open" -> external(Uri.parse(m.optString("url")))
            "badge" -> pushBadge()
            "exit" -> moveTaskToBack(true)
        }
    }

    private fun download(m: JSONObject) {
        val a = Store.account(Store.server ?: return, m.optString("user")) ?: return toast("Bitte zuerst anmelden.")
        val ids = m.optJSONArray("ids") ?: return
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            askNotify.launch(Manifest.permission.POST_NOTIFICATIONS)
        toast("Wird vorbereitet …")
        bg {
            val text = try {
                val n = Downloads.enqueue(a, ids.strings())
                when (n) { 0 -> "Schon in den Downloads."; 1 -> "Download hinzugefügt."; else -> "$n Downloads hinzugefügt." }
            } catch (e: HttpError) { "Der Server hat die Anfrage abgelehnt (HTTP ${e.code})." }
            catch (e: Refused) { e.message!! }
            catch (e: IOException) { "Der Server ist nicht erreichbar." }
            runOnUiThread { toast(text) }
        }
    }

    private fun toast(t: String) = emit(web, JSONObject().put("jdxm", "toast").put("text", t))

    /** Bewertungen für jellydrax.js; wie in der Windows-App ausschließlich https://www.omdbapi.com. */
    private fun omdb(id: String, url: String) = bg {
        val r = JSONObject().put("jdx", "fetchResult").put("id", id).put("ok", false)
        val u = Uri.parse(url)
        if (u.scheme != "https" || u.host?.lowercase() !in listOf("www.omdbapi.com", "omdbapi.com")) r.put("error", "Adresse nicht erlaubt")
        else try {
            val c = Net.open(url)
            val code = c.responseCode
            r.put("ok", code in 200..299 || code == 401).put("status", code).put("body", (if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.readText() ?: "")
            c.disconnect()
        } catch (e: IOException) { r.put("error", "Keine Verbindung") }
        runOnUiThread { emit(web, r) }
    }

    private fun pushInset() {
        val js = "(function(s){s.setProperty('--jdxm-bottom','${bottomInset}px');s.setProperty('--jdxm-top','${topInset}px');document.documentElement.classList.toggle('jdxm-ime',$typing)})(document.documentElement.style)"
        web.evaluateJavascript(js, null); local.evaluateJavascript(js, null)
    }

    private fun pushBadge() {
        if (webReady) bg {
            val open = Db.get().visible(Db.OPEN).size
            val ids = JSONArray(Db.get().visible("state=${St.DONE.ordinal}").map { it.id })
            runOnUiThread { emit(web, JSONObject().put("jdxm", "badge").put("open", open).put("ids", ids)) }
        }
    }

    private fun pushDownloads() = bg {
        val dir = Db.root()
        val m = JSONObject().put("jdxm", "downloads").put("items", Db.toJson()).put("used", Db.get().used()).put("free", dir.usableSpace).put("total", dir.totalSpace)
            .put("wifiOnly", Store.wifiOnly).put("reason", if (offlineReason == NO_NET && App.online()) "online" else offlineReason).put("online", webReady).put("server", Store.server ?: "")
            .put("waiting", waiting()).put("version", BuildConfig.VERSION_NAME)
        runOnUiThread { emit(local, m) }
    }

    private fun waiting(): String {
        val cm = getSystemService(android.net.ConnectivityManager::class.java)
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return "Wartet auf eine Netzverbindung"
        return if (Store.wifiOnly && !caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_NOT_METERED)) "Wartet auf WLAN" else ""
    }

    // ------------------------------------------------------------- Aussehen, Vollbild, Zurück

    private fun applyLook() {
        val c = try { if (localPage == "connect") Color.parseColor("#0d0b14") else Color.parseColor(JSONObject(Store.look).getString("bg")) } catch (e: Exception) { Color.BLACK }
        root.setBackgroundColor(if (video) Color.BLACK else c)
        val light = ColorUtils.calculateLuminance(c) > 0.5
        WindowCompat.getInsetsController(window, root).apply { isAppearanceLightStatusBars = light; isAppearanceLightNavigationBars = light }
    }

    private fun setVideo(on: Boolean) {
        if (video == on) return
        video = on
        if (!on) {
            gestures.reset()
            mini.update(null)
            // im Minifenster zu Ende geschaut: Fenster schließen, statt darin die Startseite zu zeigen
            if (isInPictureInPictureMode) moveTaskToBack(true)
        }
        requestedOrientation = if (on) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        immersive(on)
    }

    private fun immersive(on: Boolean) {
        applyLook()
        WindowCompat.getInsetsController(window, root).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            if (on) hide(WindowInsetsCompat.Type.systemBars()) else show(WindowInsetsCompat.Type.systemBars())
        }
        ViewCompat.requestApplyInsets(root)
    }

    private fun back() {
        if (custom != null) { customDone?.onCustomViewHidden(); return }
        val w = if (localPage.isNotEmpty()) local else web
        // zuerst die Seite fragen: offene Fenster schließen, bevor die Seite wechselt
        w.evaluateJavascript("window.JDXM&&JDXM.back?JDXM.back():false") { r ->
            when {
                r == "true" -> {}
                r == "\"home\"" -> moveTaskToBack(true)
                localPage == "downloads" && webReady -> hideLocal()
                localPage.isNotEmpty() -> moveTaskToBack(true)
                web.canGoBack() -> web.goBack()
                else -> moveTaskToBack(true)
            }
        }
    }

    private fun external(u: Uri) {
        if (u.scheme !in listOf("http", "https", "mailto")) return
        try { startActivity(Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)) } catch (e: ActivityNotFoundException) { toast("Keine App zum Öffnen gefunden.") }
    }

    private fun isServer(u: Uri): Boolean {
        val s = Uri.parse(Store.server ?: return false)
        return s.scheme == u.scheme && s.encodedAuthority.equals(u.encodedAuthority, true)
    }

    // ------------------------------------------------------------- WebView

    private inner class ServerClient : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (!r.isForMainFrame || isServer(r.url)) return false
            external(r.url)
            return true
        }

        override fun onPageCommitVisible(v: WebView, url: String) {
            if (!isServer(Uri.parse(url))) return
            webReady = true
            if (localPage == "connect") hideLocal()
            // App über die Benachrichtigung geöffnet: Die Downloads stehen schon da und bekommen jetzt ihre Navigation
            else if (localPage == "downloads") { offlineReason = ""; pushDownloads() }
            pushInset()
            bg { Downloads.wake() }
        }

        override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
            if (!r.isForMainFrame || !isServer(r.url)) return
            webReady = false
            if (hasDownloads()) showDownloads("Server nicht erreichbar") else connectPage("error") { put("message", "Der Server ist nicht erreichbar. Läuft Jellyfin, und ist das Smartphone im richtigen Netz?") }
        }

        @SuppressLint("WebViewClientOnReceivedSslError")
        override fun onReceivedSslError(v: WebView, h: SslErrorHandler, e: SslError) {
            // nur genau das Zertifikat durchlassen, das der Nutzer für diesen Host bestätigt hat
            val cert = if (Build.VERSION.SDK_INT >= 29) e.certificate.x509Certificate else android.net.http.SslCertificate.saveState(e.certificate)?.getByteArray("x509-certificate")
                ?.let { CertificateFactory.getInstance("X.509").generateCertificate(ByteArrayInputStream(it)) as X509Certificate }
            val pin = Store.pin(Uri.parse(e.url).host ?: "")
            if (cert != null && pin != null && Net.fingerprint(cert) == pin) h.proceed() else h.cancel()
        }

        /** Eigenes CSS des Servers ausblenden, wenn die Einstellung „ignoreServerCss“ an ist (wie in der Windows-App). */
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            val p = r.url.path ?: return null
            if (!p.contains("/Branding/", true) || r.method != "GET" || !isServer(r.url)) return null
            if (!JSONObject(Store.client).optBoolean("ignoreServerCss", true)) return null
            if (p.contains("/Branding/Css", true)) return WebResourceResponse("text/css", "utf-8", ByteArrayInputStream(ByteArray(0)))
            if (!p.endsWith("/Branding/Configuration", true)) return null
            return try {
                val c = Net.open(r.url.toString())
                r.requestHeaders["Authorization"]?.let { c.setRequestProperty("Authorization", it) }
                if (c.responseCode != 200) return null
                val j = JSONObject(c.inputStream.bufferedReader().readText()).put("CustomCss", "")
                WebResourceResponse("application/json", "utf-8", ByteArrayInputStream(j.toString().toByteArray()))
            } catch (e: Exception) { null }
        }

        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
    }

    private inner class LocalClient : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }

        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (!r.url.toString().startsWith("$LOCAL/")) return null
            val p = r.url.pathSegments
            return when {
                p == listOf("app", "connect.html") -> html(connectHtml())
                p == listOf("app", "downloads.html") -> html(asset("downloads.html").replace("/*__SHIM__*/", SHIM + "window.__LOOK__=${Store.look};").replace("/*__NAV_CSS__*/", asset("nav.css")))
                p.size == 3 && p[0] == "files" -> image(p[1], p[2])
                else -> none()
            }
        }

        private fun none() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        private fun html(t: String) = WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(t.toByteArray()))

        private fun image(dir: String, name: String): WebResourceResponse {
            if (!Regex("[0-9a-zA-Z_]+").matches(dir) || name !in listOf("poster.jpg", "thumb.jpg", "backdrop.jpg")) return none()
            val f = File(File(Db.root(), dir), name)
            return if (f.exists()) WebResourceResponse("image/jpeg", null, f.inputStream()) else none()
        }

        /** Verbindungsseite der Windows-App mit zwei Ergänzungen: Name der App und ein Weg zu den geladenen Titeln. */
        private fun connectHtml(): String {
            val theme = JSONObject(Store.look).optString("theme")
            var t = asset("app.html")
                .replace("/*__STATE__*/", SHIM + "window.__STATE__=${state.toString().replace("</", "<\\/")};window.__THEME__=${JSONObject.quote(theme)};")
                .replace("<title>JellyDrax Beta</title>", "<title>JellyDrax Mobile BETA</title>")
                .replace("<small>Beta · Client", "<small>Mobile BETA · Client")
                .replace("right 0 / 83px 100%", "right 0 / 82px 100%")   // sonst steht auf dem Smartphone ein feiner Strich im Schriftzug
                .replace("</style>", "body{background:var(--bg)} input[type=text]{font-size:16px} button{min-height:46px} .check{min-height:46px;margin:6px 0 10px} .check input{width:22px;height:22px} .recent li a{padding:13px 10px} .recent li button{min-width:46px}\n</style>")
            if (hasDownloads()) t = t.replace("</main>",
                "<div class=\"row\" style=\"margin-top:16px\"><button type=\"button\" onclick=\"jdxHost.postMessage({type:'downloads',reason:'Nicht verbunden'})\">Geladene Titel ansehen</button></div></main>")
            return t
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowCustomView(view: View, cb: CustomViewCallback) {
            if (custom != null) { cb.onCustomViewHidden(); return }
            custom = view; customDone = cb
            (window.decorView as ViewGroup).addView(view, ViewGroup.LayoutParams(-1, -1))
            view.setBackgroundColor(Color.BLACK)
            immersive(true)
        }
        override fun onHideCustomView() {
            (window.decorView as ViewGroup).removeView(custom ?: return)
            custom = null; customDone = null
            immersive(video)
        }
        override fun onPermissionRequest(r: PermissionRequest) =
            if (isServer(r.origin) && r.resources.all { it == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID }) r.grant(r.resources) else r.deny()
        override fun onShowFileChooser(w: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            fileDone?.onReceiveValue(null); fileDone = cb
            return try { pick.launch(p.createIntent()); true } catch (e: ActivityNotFoundException) { fileDone = null; false }
        }
    }

    /** „Nur hören“: Chromium hält Videos an, sobald ihr Fenster verschwindet. Solange [keep] gilt, erfährt es davon nichts. */
    private class MediaWeb(c: android.content.Context) : WebView(c) {
        private var keep = false
        private var seen = View.VISIBLE
        fun keep(on: Boolean) { keep = on; if (!on) super.onWindowVisibilityChanged(seen) }
        override fun onWindowVisibilityChanged(v: Int) { seen = v; super.onWindowVisibilityChanged(if (keep) View.VISIBLE else v) }
    }

    private companion object {
        /** Stellt den Seiten die Brücke so bereit, wie jellydrax.js und app.html sie kennen (window.jdxHost). */
        const val SHIM = "(function(){if(!window.JDXN||window.jdxHost)return;var N=window.JDXN,L=[];window.__jdxEmit=function(d){L.forEach(function(f){f({data:d})})};" +
            "window.jdxHost={postMessage:function(m){N.postMessage(JSON.stringify(m))},addEventListener:function(t,f){if(t==='message')L.push(f)}}})();"
    }
}
