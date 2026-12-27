package de.jellydrax.mobile

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.time.Instant
import java.time.OffsetDateTime
import java.util.concurrent.TimeUnit

object Times {
    fun parse(s: String?): Long = try { if (s.isNullOrEmpty() || s == "null") 0 else OffsetDateTime.parse(s).toInstant().toEpochMilli() } catch (e: Exception) { 0 }
    fun iso(ms: Long): String = Instant.ofEpochMilli(ms).toString()
}

/** Gleicht den Fortschritt der geladenen Titel mit dem Server ab. Der neuere Stand gewinnt. */
class SyncWorker(c: Context, p: WorkerParameters) : CoroutineWorker(c, p) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        var again = false
        val db = Db.get()
        val down = HashSet<String>()   // nicht erreichbare Server: ihre Titel auslassen, die der anderen trotzdem abgleichen
        for (i in db.list("state=${St.DONE.ordinal} OR dirty=1")) {
            val a = i.account ?: continue
            if (i.server in down) { if (i.dirty) again = true; continue }
            try {
                sync(db, i, a)
            } catch (e: HttpError) {
                // 401/404: neu anmelden bzw. Titel gibt es nicht mehr – Wiederholen hilft nicht, der Stand bleibt vorgemerkt
                if (e.code >= 500 && i.dirty) again = true
            } catch (e: IOException) {
                if (i.dirty) again = true
                down += i.server
            }
        }
        App.changed()
        if (again) Result.retry() else Result.success()
    }

    private fun sync(db: Db, i: Item, a: Account) {
        val ud = Net.getJson(a, "/UserItems/${i.id}/UserData?userId=${a.user}")
        val serverAt = Times.parse(ud.optString("LastPlayedDate"))
        val now = db.find(i) ?: return
        if (now.dirty && now.playedAt >= serverAt) {
            Net.post(a, "/UserItems/${i.id}/UserData?userId=${a.user}", JSONObject()
                .put("PlaybackPositionTicks", now.position).put("Played", now.played).put("LastPlayedDate", Times.iso(now.playedAt)))
            // nur als gemeldet abhaken, wenn inzwischen nicht weitergesehen wurde
            if (db.find(i)?.playedAt == now.playedAt) db.update(i, "dirty" to false)
        } else {
            db.update(i, "position" to ud.optLong("PlaybackPositionTicks"), "played" to ud.optBoolean("Played"), "playedAt" to serverAt, "dirty" to false)
        }
    }

    companion object {
        fun start(c: Context) {
            WorkManager.getInstance(c).enqueueUniqueWork("sync", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<SyncWorker>()
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 20, TimeUnit.SECONDS).build())
        }
    }
}
