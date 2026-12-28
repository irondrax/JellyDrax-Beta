package de.jellydrax.mobile

import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.TimeUnit

class Refused(message: String) : IOException(message)

object Downloads {
    private const val WORK = "downloads"
    private const val RESERVE = 300L * 1024 * 1024   // so viel Platz bleibt immer frei

    // ---- Aufträge

    /** Legt Filme, Folgen, Staffeln oder ganze Serien in die Warteschlange. Gibt die Zahl der neuen Titel zurück. */
    fun enqueue(a: Account, ids: List<String>): Int {
        if (!allowed(a)) throw Refused("Dein Jellyfin-Benutzer darf nicht herunterladen. Das Recht vergibt der Administrator des Servers.")
        val fields = "fields=Overview,Genres,MediaSources"
        var added = 0
        // Bricht ein späterer Titel ab, werden die schon eingetragenen trotzdem geladen
        try { for (id in ids.distinct()) {
            val item = Net.getJson(a, "/Items/${enc(id)}?userId=${a.user}&$fields")
            val list = when (item.optString("Type")) {
                "Movie", "Episode", "Video", "MusicVideo" -> listOf(item)
                "Season", "Series", "BoxSet", "Playlist" -> {
                    val r = Net.getJson(a, "/Items?userId=${a.user}&parentId=${enc(id)}&recursive=true&isMissing=false&includeItemTypes=Movie,Episode,Video&sortBy=ParentIndexNumber,IndexNumber&$fields").getJSONArray("Items")
                    r.objects()
                }
                else -> throw Refused("„${item.optString("Name")}“ kann nicht heruntergeladen werden (nur Filme, Folgen, Staffeln und Serien).")
            }
            list.forEach { if (add(a, it)) added++ }
        } } finally {
            if (added > 0) start()
            App.changed()
        }
        return added
    }

    fun allowed(a: Account) = Net.getJson(a, "/Users/${a.user}").optJSONObject("Policy")?.optBoolean("EnableContentDownloading") == true

    private fun enc(s: String) = android.net.Uri.encode(s)

    /** true: neu eingereiht, auch wenn der Titel nach einem Fehler oder angehalten schon in der Liste stand. */
    private fun add(a: Account, j: JSONObject): Boolean {
        val src = j.optJSONArray("MediaSources")?.optJSONObject(0) ?: return false
        if (j.optString("LocationType") == "Virtual") return false
        val ud = j.optJSONObject("UserData") ?: JSONObject()
        val ext = src.optString("Container").substringBefore(',').lowercase().filter { it.isLetterOrDigit() }.ifEmpty { "mkv" }
        val i = Item(
            j.getString("Id"), a.server, a.user, j.getString("Type"), j.optString("Name"),
            j.optString("SeriesId").ifEmpty { null }, j.optString("SeriesName").ifEmpty { null }, j.optInt("ParentIndexNumber"), j.optInt("IndexNumber"),
            j.toString(), ext, St.QUEUED, src.optLong("Size"), 0, null, null, j.optLong("RunTimeTicks"),
            ud.optLong("PlaybackPositionTicks"), ud.optBoolean("Played"), Times.parse(ud.optString("LastPlayedDate")), false,
            Db.folder(a.server, a.user, j.getString("Id")))
        return Db.get().add(i) || Db.get().move(i, listOf(St.ERROR, St.PAUSED), "state" to St.QUEUED, "error" to null)
    }

    fun pause(i: Item) { if (Db.get().move(i, listOf(St.QUEUED, St.RUNNING), "state" to St.PAUSED)) App.changed() }
    fun resume(i: Item) { if (Db.get().move(i, listOf(St.PAUSED, St.ERROR), "state" to St.QUEUED, "error" to null)) { start(); App.changed() } }
    /** Bricht ab oder löscht. Ein laufender Download merkt am fehlenden Eintrag, dass er aufhören soll. */
    fun remove(i: Item) { Db.get().remove(i); i.dir.deleteRecursively(); App.changed() }

    private fun running() = try {
        WorkManager.getInstance(App.instance).getWorkInfosForUniqueWork(WORK).get().any { it.state == WorkInfo.State.RUNNING }
    } catch (e: Exception) { true }

    /** Server oder Netz sind wieder da: wartende Titel sofort laden statt nach Ablauf der Wartezeit. Nicht im Haupt-Thread rufen. */
    fun wake() { if (Db.get().count(Db.OPEN) > 0 && !running()) start(true) }

    /** restart: laufenden Auftrag neu starten, weil sich „nur im WLAN“ geändert hat. Ohne restart nicht im Haupt-Thread rufen. */
    fun start(restart: Boolean = false) {
        val net = if (Store.wifiOnly) NetworkType.UNMETERED else NetworkType.CONNECTED
        val r = OneTimeWorkRequestBuilder<DownloadWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(net).build())
            .setBackoffCriteria(BackoffPolicy.LINEAR, 15, TimeUnit.SECONDS).build()
        // APPEND: kommt der Auftrag, während der laufende gerade fertig wird, geht er nicht verloren.
        // Läuft keiner, wird ein Auftrag ersetzt, der nach einem Fehler noch seine Wartezeit absitzt
        WorkManager.getInstance(App.instance).enqueueUniqueWork(WORK, if (restart || !running()) ExistingWorkPolicy.REPLACE else ExistingWorkPolicy.APPEND_OR_REPLACE, r)
    }

    // ---- Laden

    private val lock = Mutex()

    /** Immer nur ein Lauf: Ein ersetzter Auftrag schreibt noch kurz weiter, erst danach beginnt der neue. */
    suspend fun run(progress: suspend (Item, Int) -> Unit) = lock.withLock {
        val db = Db.get()
        // Was scheitert, kommt im nächsten Lauf wieder dran und hält die übrigen Titel nicht auf
        val tried = HashSet<String>(); val down = HashSet<String>()
        var failed: IOException? = null
        fun later(i: Item, e: IOException) {
            db.move(i, listOf(St.RUNNING), "state" to St.QUEUED)
            tried += i.folder; failed = e
            if (!alive(i.server)) down += i.server
        }
        // Reste eines abgebrochenen Laufs (App beendet, Netz weg) wieder einreihen
        db.list("state=${St.RUNNING.ordinal}").forEach { db.move(it, listOf(St.RUNNING), "state" to St.QUEUED) }
        while (true) {
            val i = db.list("state=${St.QUEUED.ordinal}").firstOrNull { it.folder !in tried && it.server !in down } ?: break
            if (!db.move(i, listOf(St.QUEUED), "state" to St.RUNNING, "error" to null)) continue
            App.changed()
            try {
                load(i, progress)
            } catch (e: CancellationException) {
                db.move(i, listOf(St.RUNNING), "state" to St.QUEUED); throw e
            } catch (e: Refused) {
                db.move(i, listOf(St.RUNNING), "state" to St.ERROR, "error" to e.message)
            } catch (e: HttpError) {
                if (e.code >= 500) later(i, e)
                else db.move(i, listOf(St.RUNNING), "state" to St.ERROR, "error" to when (e.code) {
                    401 -> "Anmeldung abgelaufen. Melde dich in der App neu an."
                    403 -> "Der Server erlaubt diesen Download nicht."
                    404 -> "Der Titel ist auf dem Server nicht mehr vorhanden."
                    else -> "Der Server antwortet mit HTTP ${e.code}."
                })
            } catch (e: IOException) {
                later(i, e)   // Netz weg: später an derselben Stelle weiter
            }
            App.changed()
        }
        failed?.let { throw it }
    }

    private fun alive(server: String) = try {
        val c = Net.open(server + Net.INFO, 5000)
        try { c.responseCode < 500 } finally { c.disconnect() }
    } catch (e: IOException) { false }

    private fun gone(i: Item) = Db.get().find(i)?.state != St.RUNNING

    private suspend fun load(i: Item, progress: suspend (Item, Int) -> Unit) {
        val db = Db.get()
        val a = i.account ?: throw Refused("Anmeldung fehlt. Melde dich in der App neu an.")
        i.dir.mkdirs()
        var shown = percent(i.done, i.size)
        progress(i, shown)
        extras(i, a)
        // Netz- oder Schreibfehler kommen als IOException hier an; der bisherige Teil bleibt liegen
        var have = if (i.etag != null && i.part.exists()) i.part.length() else 0L
        // Angehalten oder gelöscht, während noch geladen wurde
        fun stopped() { if (db.find(i) == null) i.dir.deleteRecursively() else db.update(i, "done" to have) }
        val c = Net.request(a, "/Items/${enc(i.id)}/Download")
        c.readTimeout = 30000
        // Datei wurde auf dem Server ausgetauscht: If-Range sorgt dafür, dass dann alles neu kommt statt eines Gemischs
        if (have > 0) { c.setRequestProperty("Range", "bytes=$have-"); c.setRequestProperty("If-Range", i.etag) }
        try {
            val code = c.responseCode
            // Schon alles da, nur das Umbenennen fehlte noch (im letzten Moment angehalten oder beendet)
            val full = code == 416 && have > 0 && have == i.size
            when (code) {
                206 -> {}
                200 -> have = 0
                416 -> if (!full) { i.part.delete(); db.update(i, "etag" to null, "done" to 0L); throw IOException("Teilstück passt nicht, neuer Anlauf") }
                else -> throw HttpError(code, c.url.toString())
            }
            if (!full) {
                val total = if (c.contentLengthLong > 0) have + c.contentLengthLong else i.size
                val tag = c.getHeaderField("ETag")?.takeIf { !it.startsWith("W/") } ?: c.getHeaderField("Last-Modified")
                db.update(i, "size" to total, "etag" to tag, "done" to have)
                if (total - have > i.dir.usableSpace - RESERVE) throw Refused("Nicht genug Speicherplatz auf dem Gerät.")
                FileOutputStream(i.part, have > 0).use { out ->
                    c.inputStream.use { input ->
                        val buf = ByteArray(256 * 1024)
                        var last = 0L
                        while (true) {
                            val n = input.read(buf)
                            if (n < 0) break
                            out.write(buf, 0, n)
                            have += n
                            val now = System.currentTimeMillis()
                            if (now - last > 700) {
                                last = now
                                currentCoroutineContext().ensureActive()
                                if (gone(i)) { out.close(); c.disconnect(); stopped(); return }
                                db.update(i, "done" to have)
                                val pct = percent(have, total)
                                if (pct != shown) { shown = pct; progress(i, pct) }
                                App.changed(false)
                            }
                        }
                    }
                }
                if (total > 0 && have != total) throw IOException("Übertragung unvollständig")
            }
        } finally { c.disconnect() }
        if (gone(i)) { stopped(); return }
        if (i.part.length() != have) { i.part.delete(); db.update(i, "etag" to null, "done" to 0L); throw IOException("Datei passt nicht zur Übertragung, neuer Anlauf") }
        if (!i.part.renameTo(i.file)) throw Refused("Die Datei konnte nicht gespeichert werden.")
        db.move(i, listOf(St.RUNNING), "state" to St.DONE, "size" to have, "done" to have)
    }

    private fun percent(done: Long, size: Long) = if (size > 0) (done * 100 / size).toInt().coerceIn(0, 100) else 0

    /** Bilder und externe Untertitel. Fehlt etwas davon, ist das kein Grund, den Film nicht zu laden. */
    private fun extras(i: Item, a: Account) {
        val tags = i.info.optJSONObject("ImageTags")
        val poster = i.seriesId ?: i.id
        // Poster und Hintergrund sind bei allen Folgen einer Serie gleich: von einer schon geladenen Folge übernehmen
        val twins = if (i.seriesId == null) emptyList() else Db.get().list("server=? AND user=? AND seriesId=?", i.server, i.user, i.seriesId).map { it.dir }
        save(a, "/Items/${enc(poster)}/Images/Primary?maxHeight=720&quality=88&format=Jpg", File(i.dir, "poster.jpg"), twins)
        if (i.type == "Episode" && tags?.has("Primary") == true) save(a, "/Items/${enc(i.id)}/Images/Primary?maxWidth=640&quality=88&format=Jpg", File(i.dir, "thumb.jpg"))
        save(a, "/Items/${enc(poster)}/Images/Backdrop/0?maxWidth=1280&quality=85&format=Jpg", File(i.dir, "backdrop.jpg"), twins)
        val source = enc(i.source?.optString("Id") ?: return)
        for (s in i.streams) {
            if (s.optString("Type") != "Subtitle" || !s.optBoolean("IsExternal") || !s.optBoolean("IsTextSubtitleStream")) continue
            val f = if (s.optString("Codec").lowercase() in listOf("ass", "ssa")) "ass" else "vtt"
            val index = s.optInt("Index")
            save(a, "/Videos/${enc(i.id)}/$source/Subtitles/$index/0/Stream.$f", File(i.dir, "sub.$index.$f"))
        }
    }

    /** Erst vollständig unter anderem Namen, dann umbenennen: So wird nie ein halbes Bild übernommen. */
    private fun save(a: Account, path: String, to: File, twins: List<File> = emptyList()) {
        if (to.length() > 0) return
        val tmp = File(to.parentFile, "part.tmp").apply { delete() }
        try {
            val twin = twins.map { File(it, to.name) }.firstOrNull { it.length() > 0 }
            if (twin != null) twin.copyTo(tmp, true)
            else {
                val c = Net.request(a, path)
                try { if (c.responseCode == 200) c.inputStream.use { s -> tmp.outputStream().use { s.copyTo(it) } } } finally { c.disconnect() }
            }
            tmp.renameTo(to)
        } catch (e: IOException) { tmp.delete() }
    }
}

class DownloadWorker(c: Context, p: WorkerParameters) : CoroutineWorker(c, p) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        if (Db.get().count(Db.OPEN) == 0) return@withContext Result.success()
        try {
            Downloads.run { i, pct -> show(notice(i.title, pct)) }
            Result.success()
        } catch (e: IOException) {
            App.changed()
            Result.retry()
        }
    }

    private suspend fun show(n: Notification) {
        // Aus dem Hintergrund neu gestartet verbietet Android manchmal den Vordergrunddienst; geladen wird trotzdem
        try {
            setForeground(foreground(n))
        } catch (e: IllegalStateException) { /* siehe oben */ }
    }

    override suspend fun getForegroundInfo(): ForegroundInfo = foreground(notice("Download", 0))

    private fun foreground(n: Notification) = if (Build.VERSION.SDK_INT >= 29) ForegroundInfo(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC) else ForegroundInfo(1, n)

    private fun notice(title: String, pct: Int): Notification {
        val left = Db.get().count("state=${St.QUEUED.ordinal}")
        val open = PendingIntent.getActivity(applicationContext, 0,
            Intent(applicationContext, MainActivity::class.java).putExtra("open", "downloads")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        return NotificationCompat.Builder(applicationContext, App.CHANNEL)
            .setSmallIcon(R.drawable.ic_download).setContentTitle(title)
            .setContentText("$pct %" + if (left > 0) " · noch $left in der Warteschlange" else "")
            .setProgress(100, pct, false).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open).build()
    }
}
