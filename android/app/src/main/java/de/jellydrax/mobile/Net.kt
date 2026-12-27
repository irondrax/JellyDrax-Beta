package de.jellydrax.mobile

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Build
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.security.cert.CertificateException
import java.security.cert.X509Certificate
import javax.net.ssl.HttpsURLConnection
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLException
import javax.net.ssl.TrustManagerFactory
import javax.net.ssl.X509TrustManager

class HttpError(val code: Int, url: String) : IOException("HTTP $code: ${Uri.parse(url).path}")

object Net {
    fun fingerprint(c: X509Certificate): String =
        MessageDigest.getInstance("SHA-256").digest(c.encoded).joinToString("") { "%02x".format(it) }

    private val system: X509TrustManager by lazy {
        TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm()).run { init(null as java.security.KeyStore?); trustManagers.filterIsInstance<X509TrustManager>().first() }
    }

    /**
     * Nimmt das eine Zertifikat an, das der Nutzer für diesen Host bestätigt hat (oder merkt es sich beim Bestätigen), dazu wie
     * üblich jedes einer anerkannten Stelle. Ob ein solches auch zum Host gehört, prüft danach der HostnameVerifier in [open].
     */
    @SuppressLint("CustomX509TrustManager")
    private class Pinned(val sha: String?, val official: () -> Unit, val seen: (String) -> Unit) : X509TrustManager {
        override fun checkClientTrusted(chain: Array<X509Certificate>, type: String) = throw CertificateException()
        override fun checkServerTrusted(chain: Array<X509Certificate>, type: String) {
            val f = fingerprint(chain[0])
            if (sha == null) { seen(f); return }
            if (f == sha) return
            try { system.checkServerTrusted(chain, type) } catch (e: CertificateException) { throw CertificateException("Das Zertifikat des Servers hat sich geändert", e) }
            official()
        }
        override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
    }

    /** learn: Zertifikat annehmen und merken, weil der Nutzer es gerade ausdrücklich erlaubt hat. */
    fun open(url: String, timeout: Int = 15000, learn: Boolean = false): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = timeout
        c.readTimeout = maxOf(timeout, 6000)
        val host = Uri.parse(url).host ?: ""
        val pin = Store.pin(host)
        if (c is HttpsURLConnection && (pin != null || learn)) {
            val ctx = SSLContext.getInstance("TLS")
            var official = false
            ctx.init(null, arrayOf(Pinned(if (learn) null else pin, { official = true }) { Store.setPin(host, it) }), null)
            c.sslSocketFactory = ctx.socketFactory
            c.setHostnameVerifier { h, s ->
                val shown = (s.peerCertificates.firstOrNull() as? X509Certificate)?.let(::fingerprint)
                // Der Fingerabdruck steht schon für genau diesen Host. Sonst gilt die übliche Prüfung des Namens; besteht der Server
                // sie mit einem anerkannten Zertifikat, wird das früher bestätigte nicht mehr gebraucht
                if (shown != null && shown == Store.pin(host)) h.equals(host, true)
                else HttpsURLConnection.getDefaultHostnameVerifier().verify(h, s).also { if (it && official) Store.setPin(host, null) }
            }
        }
        return c
    }

    private fun quote(s: String) = s.replace(Regex("[\"\\\\\\r\\n]"), "").filter { it.code in 32..126 }

    fun auth(token: String?): String = buildString {
        append("MediaBrowser Client=\"JellyDrax Mobile\", Device=\"").append(quote(Build.MODEL)).append("\", DeviceId=\"").append(Store.deviceId)
        append("\", Version=\"").append(BuildConfig.VERSION_NAME).append('"')
        if (token != null) append(", Token=\"").append(quote(token)).append('"')
    }

    fun request(a: Account, path: String): HttpURLConnection = open(a.server + path).apply { setRequestProperty("Authorization", auth(a.token)) }

    fun getText(a: Account, path: String): String {
        val c = request(a, path)
        try {
            if (c.responseCode != 200) throw HttpError(c.responseCode, c.url.toString())
            return c.inputStream.bufferedReader().readText()
        } finally { c.disconnect() }
    }

    fun getJson(a: Account, path: String) = JSONObject(getText(a, path))

    fun post(a: Account, path: String, body: JSONObject?) {
        val c = request(a, path)
        try {
            c.requestMethod = "POST"
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json")
            c.outputStream.use { it.write((body?.toString() ?: "").toByteArray()) }
            if (c.responseCode !in 200..299) throw HttpError(c.responseCode, c.url.toString())
        } finally { c.disconnect() }
    }

    // ---- Serveradresse prüfen (gleiche Regeln wie ServerProbe.cs)

    data class Found(val url: String, val name: String, val version: String)
    class ProbeError(message: String, val certHost: String? = null) : IOException(message)

    fun candidates(raw: String): List<String> {
        val input = raw.trim()
        if (input.isEmpty()) return emptyList()
        val hasScheme = "://" in input
        val u = Uri.parse(if (hasScheme) input else "http://$input")
        val scheme = u.scheme?.lowercase()
        var host = u.host?.lowercase() ?: return emptyList()
        if (host.isEmpty() || host.any { it.isWhitespace() } || scheme !in listOf("http", "https")) return emptyList()
        if (':' in host && !host.startsWith("[")) host = "[$host]"
        val path = (u.encodedPath ?: "").replace(Regex("/web(/.*)?$", RegexOption.IGNORE_CASE), "").trimEnd('/')
        val port = if (u.port > 0) ":${u.port}" else ""
        return when {
            hasScheme && port.isEmpty() && scheme == "http" -> listOf("http://$host$path", "http://$host:8096$path")
            hasScheme -> listOf("$scheme://$host$port$path")
            port.isNotEmpty() -> listOf("http://$host$port$path", "https://$host$port$path")
            else -> listOf("http://$host:8096$path", "https://$host$path", "http://$host$path")
        }.distinct()
    }

    private const val INFO = "/System/Info/Public"

    /** Erst wie üblich prüfen; nur wenn das scheitert und der Nutzer zugestimmt hat, das eigene Zertifikat annehmen. */
    private fun answer(address: String, timeout: Int, learn: Boolean): HttpURLConnection {
        val c = open(address, timeout)
        try { c.responseCode } catch (e: SSLException) {
            c.disconnect()
            if (!learn) throw e
            return open(address, timeout, true).apply { responseCode }
        }
        return c
    }

    fun probe(raw: String, learn: Boolean = false, timeout: Int = 6000): Found {
        val list = candidates(raw)
        if (list.isEmpty()) throw ProbeError("Ungültige Adresse. Beispiel: 192.168.1.10:8096 oder https://jellyfin.example.de")
        var last: ProbeError? = null
        for (start in list) {
            var base = start
            try {
                var c = answer(base + INFO, timeout, learn)
                // Umleitungen von http auf https befolgt HttpURLConnection nicht selbst; danach gilt die neue Adresse
                var hops = 0
                while (c.responseCode in 300..399 && hops++ < 5) {
                    val to = c.getHeaderField("Location")?.let { URL(c.url, it).toString().substringBefore('?') } ?: break
                    if (!to.startsWith("https://", true) || !to.endsWith(INFO, true)) break
                    c.disconnect()
                    base = to.dropLast(INFO.length).replace(Regex("^(https://[^/]+):443(?=/|$)"), "$1")
                    c = answer(base + INFO, timeout, learn)
                }
                val code = c.responseCode
                try {
                    if (code != 200) { last = last ?: ProbeError("$base antwortet mit HTTP $code."); continue }
                    val j = JSONObject(c.inputStream.bufferedReader().readText())
                    if (!j.has("Version")) { last = ProbeError("$base antwortet, ist aber kein Jellyfin-Server."); continue }
                    return Found(base, j.optString("ServerName", "Jellyfin"), j.getString("Version"))
                } finally { c.disconnect() }
            } catch (e: SSLException) {
                last = ProbeError("Das Zertifikat von $base ist nicht vertrauenswürdig. Bei einem selbst ausgestellten Zertifikat die Option „Zertifikat akzeptieren“ einschalten.", Uri.parse(base).host)
            } catch (e: org.json.JSONException) {
                last = ProbeError("$base antwortet, ist aber kein Jellyfin-Server.")
            } catch (e: IOException) {
                last = last ?: ProbeError(if (e is java.net.SocketTimeoutException) "Zeitüberschreitung bei $base." else "Keine Verbindung zu $base.")
            }
        }
        throw last!!
    }
}
