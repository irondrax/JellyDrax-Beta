package de.jellydrax.mobile

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }
fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }

enum class St { QUEUED, RUNNING, PAUSED, DONE, ERROR }

/** Ein geladener oder wartender Titel; [raw]: Angaben des Servers als JSON. Positionen in Jellyfin-Ticks (100 ns), Zeiten in ms seit 1970 (Uhr des Servers). */
data class Item(
    val id: String, val server: String, val user: String, val type: String, val name: String,
    val seriesId: String?, val series: String?, val season: Int, val episode: Int,
    val raw: String, val ext: String, val state: St, val size: Long, val done: Long, val etag: String?, val error: String?,
    val runtime: Long, val position: Long, val played: Boolean, val playedAt: Long, val dirty: Boolean, val folder: String
) {
    /** Groß und selten gebraucht, darum erst beim ersten Zugriff gelesen. */
    val info by lazy { JSONObject(raw) }
    val source get() = info.optJSONArray("MediaSources")?.optJSONObject(0)
    val streams get() = source?.optJSONArray("MediaStreams")?.objects() ?: emptyList()
    val dir get() = File(Db.root(), folder)
    val file get() = File(dir, "video.$ext")
    val part get() = File(dir, "video.part")
    val key get() = "$server|$id"
    val account get() = Store.account(server, user)
    val title get() = if (series != null) "$series · S$season E$episode · $name" else name
}

class Db private constructor(c: Context) : SQLiteOpenHelper(c, "downloads.db", null, 2) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("""CREATE TABLE items(id TEXT, server TEXT, user TEXT, type TEXT, name TEXT, seriesId TEXT, series TEXT, season INT, episode INT,
            info TEXT, ext TEXT, state INT, size INT, done INT, etag TEXT, error TEXT, runtime INT, position INT, played INT, playedAt INT, dirty INT, created INT, folder TEXT,
            PRIMARY KEY(server, user, id))""")
    }

    /** 1 → 2: Downloads gehören zum Jellyfin-Benutzer. Titel von früher behalten ihren Ordner (leeres Feld, siehe [read]). */
    override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) {
        db.execSQL("ALTER TABLE items RENAME TO items1")
        onCreate(db)
        db.execSQL("INSERT INTO items SELECT items1.*, '' FROM items1")
        db.execSQL("DROP TABLE items1")
    }

    private fun read(c: Cursor) = Item(
        c.getString(0), c.getString(1), c.getString(2), c.getString(3), c.getString(4), c.getString(5), c.getString(6), c.getInt(7), c.getInt(8),
        c.getString(9), c.getString(10), St.entries[c.getInt(11)], c.getLong(12), c.getLong(13), c.getString(14), c.getString(15),
        c.getLong(16), c.getLong(17), c.getInt(18) == 1, c.getLong(19), c.getInt(20) == 1,
        c.getString(22).ifEmpty { folder(c.getString(1), "", c.getString(0)) })

    fun list(where: String = "1", vararg args: String): List<Item> =
        readableDatabase.rawQuery("SELECT * FROM items WHERE $where ORDER BY created, season, episode", args).use { c ->
            buildList { while (c.moveToNext()) add(read(c)) }
        }

    /** Titel des Benutzers, der auf dem jeweiligen Server zuletzt angemeldet war. Vor der ersten Anmeldung (Update der App): alle. */
    fun visible(where: String = "1", vararg args: String): List<Item> {
        val users = HashMap<String, String?>()
        return list(where, *args).filter { i -> users.getOrPut(i.server) { Store.user(i.server) }.let { it == null || it == i.user } }
    }

    fun find(server: String, user: String, id: String) = list(ME, server, user, id).firstOrNull()
    fun find(i: Item) = find(i.server, i.user, i.id)
    private fun me(i: Item) = arrayOf(i.server, i.user, i.id)
    private fun number(sql: String) = readableDatabase.rawQuery(sql, null).use { it.moveToFirst(); it.getLong(0) }
    fun count(where: String) = number("SELECT COUNT(*) FROM items WHERE $where").toInt()
    /** Belegter Platz aller Downloads, auch der anderen Benutzer. */
    fun used() = number("SELECT COALESCE(SUM(done),0) FROM items")

    /** Legt den Titel an; false, wenn es ihn schon gibt. */
    fun add(i: Item): Boolean = writableDatabase.insertWithOnConflict("items", null, ContentValues().apply {
        put("id", i.id); put("server", i.server); put("user", i.user); put("type", i.type); put("name", i.name)
        put("seriesId", i.seriesId); put("series", i.series); put("season", i.season); put("episode", i.episode)
        put("info", i.raw); put("ext", i.ext); put("state", i.state.ordinal); put("size", i.size); put("done", 0)
        put("runtime", i.runtime); put("position", i.position); put("played", if (i.played) 1 else 0); put("playedAt", i.playedAt); put("dirty", 0)
        put("created", System.currentTimeMillis()); put("folder", i.folder)
    }, SQLiteDatabase.CONFLICT_IGNORE) != -1L

    fun update(i: Item, vararg v: Pair<String, Any?>): Int = writableDatabase.update("items", values(v), ME, me(i))

    /** Nur ändern, solange der Zustand noch einer der genannten ist (sonst überschreibt der Download ein „Anhalten“). */
    fun move(i: Item, from: Collection<St>, vararg v: Pair<String, Any?>): Boolean =
        writableDatabase.update("items", values(v), "$ME AND state IN (${from.joinToString(",") { it.ordinal.toString() }})", me(i)) > 0

    fun remove(i: Item) { writableDatabase.delete("items", ME, me(i)) }

    private fun values(v: Array<out Pair<String, Any?>>) = ContentValues().apply {
        v.forEach { (k, x) -> when (x) {
            null -> putNull(k); is St -> put(k, x.ordinal); is Boolean -> put(k, if (x) 1 else 0); is Int -> put(k, x); is Long -> put(k, x); else -> put(k, x.toString())
        } }
    }

    companion object {
        private const val ME = "server=? AND user=? AND id=?"
        /** Wartet oder wird gerade geladen. */
        val OPEN = "state IN (${St.QUEUED.ordinal},${St.RUNNING.ordinal})"

        /** Server und Benutzer bleiben getrennt; der Ordnername enthält nichts, was vom Server frei wählbar ist. */
        fun folder(server: String, user: String, id: String): String =
            listOf(server, user).filter { it.isNotEmpty() }.joinToString("_") { Integer.toHexString(it.hashCode()) } + "_" + id.filter { it.isLetterOrDigit() }

        @Volatile private var db: Db? = null
        fun get(c: Context = App.instance): Db = db ?: synchronized(this) { db ?: Db(c.applicationContext).also { db = it } }
        /** App-eigener Ordner auf dem großen Speicher; Android löscht ihn beim Deinstallieren. */
        fun root(): File = File(App.instance.getExternalFilesDir(null) ?: App.instance.filesDir, "downloads").apply { mkdirs() }

        fun toJson(): JSONArray = JSONArray().also { out ->
            get().visible().forEach { i ->
                fun img(n: String) = File(i.dir, "$n.jpg").takeIf { it.exists() }?.let { "/files/${i.dir.name}/$n.jpg" }
                out.put(JSONObject().apply {
                    put("id", i.id); put("server", i.server); put("key", i.key); put("name", i.name)
                    put("seriesId", i.seriesId); put("series", i.series); put("season", i.season); put("episode", i.episode)
                    put("state", i.state.name.lowercase()); put("size", i.size); put("done", i.done); put("error", i.error)
                    put("runtime", i.runtime); put("position", i.position); put("played", i.played)
                    put("year", i.info.opt("ProductionYear")); put("overview", i.info.optString("Overview")); put("rating", i.info.opt("CommunityRating"))
                    put("genres", i.info.optJSONArray("Genres")); put("official", i.info.optString("OfficialRating"))
                    put("poster", img("poster")); put("backdrop", img("backdrop")); put("thumb", img("thumb"))
                })
            }
        }
    }
}
