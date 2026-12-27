package de.jellydrax.mobile

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/** Einstellungen der App (Server, Design, WLAN) im privaten Speicher. */
object Store {
    private val p by lazy { App.instance.getSharedPreferences("jellydrax", Context.MODE_PRIVATE) }

    var server: String?
        get() = p.getString("server", null)
        set(v) = p.edit().putString("server", v).apply()

    var wifiOnly: Boolean
        get() = p.getBoolean("wifiOnly", true)
        set(v) = p.edit().putBoolean("wifiOnly", v).apply()

    /** Minifenster beim Verlassen der App. */
    var pip: Boolean
        get() = p.getBoolean("pip", true)
        set(v) = p.edit().putBoolean("pip", v).apply()

    /** Einstellungen von jellydrax.js, unverändert gespeichert. Beim ersten Start: Fade. */
    var client: String
        get() = p.getString("client", null) ?: DEFAULT_CLIENT
        set(v) = p.edit().putString("client", v).apply()

    /** Farben des gewählten Designs (von mobile.js gemeldet) für die Downloadseite und die Systemleisten. */
    var look: String
        get() = p.getString("look", null) ?: DEFAULT_LOOK
        set(v) = p.edit().putString("look", v).apply()

    val deviceId: String
        get() = p.getString("deviceId", null) ?: UUID.randomUUID().toString().replace("-", "").also { p.edit().putString("deviceId", it).apply() }

    var recent: List<String>
        get() = JSONArray(p.getString("recent", "[]")).let { a -> (0 until a.length()).map { a.getString(it) } }
        set(v) = p.edit().putString("recent", JSONArray(v).toString()).apply()

    fun addRecent(url: String) { recent = (listOf(url) + recent.filter { !it.equals(url, true) }).take(8) }

    /** Fingerabdruck des vom Nutzer angenommenen, selbst ausgestellten Zertifikats (je Host). */
    fun pin(host: String): String? = p.getString("pin:$host", null)
    fun setPin(host: String, sha256: String?) = p.edit().putString("pin:$host", sha256).apply()

    /** Zuletzt angemeldeter Benutzer je Server: Er sieht seine Downloads, die anderer Benutzer nicht. */
    fun user(server: String): String? = p.getString("user:$server", null)
    fun setUser(server: String, user: String) = p.edit().putString("user:$server", user).apply()

    /** Anmeldung je Server und Nutzer; nötig, um Downloads und Fortschritt ohne geöffnete Seite zu bearbeiten. */
    fun account(server: String, user: String): Account? =
        p.getString("acc:$server|$user", null)?.let { Account(server, user, it) }
    fun setAccount(a: Account) = p.edit().putString("acc:${a.server}|${a.user}", a.token).apply()

    private const val DEFAULT_LOOK = """{"theme":"fade","design":"fade","bg":"#0c0d14","surface":"#1a1c26","surface2":"#272a37","text":"#ffffff","muted":"#c0c8d2","accent":"#ffffff","onAccent":"#111111","radius":18}"""
    val DEFAULT_CLIENT: String = JSONObject("""{"theme":"fade","uiRev":5,"radius":18,"bgStyle":"theme","texture":"none","hover":"none","headingOrnament":false,
        "home":{"blocks":false},"mediaBar":{"style":"block","height":"medium","indicator":"dots"}}""").toString()
}

data class Account(val server: String, val user: String, val token: String)
