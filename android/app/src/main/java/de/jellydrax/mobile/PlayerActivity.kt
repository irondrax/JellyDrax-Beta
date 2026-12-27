package de.jellydrax.mobile

import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.PowerManager
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.annotation.OptIn
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import org.json.JSONObject
import java.io.File

/** Spielt geladene Titel ohne Netz: Tonspuren und Untertitel aus der Datei, dazu extern geladene Untertitel. */
@OptIn(UnstableApi::class)
class PlayerActivity : ComponentActivity() {
    private var player: ExoPlayer? = null
    private lateinit var view: PlayerView
    private lateinit var title: TextView
    private lateinit var head: LinearLayout
    private val mini by lazy { Mini(this, { player?.let { it.playWhenReady = !it.playWhenReady } }, { player?.seekTo(it) }, { player?.pause() }) }
    private var small = false
    private lateinit var error: TextView
    private var queue: List<Item> = emptyList()
    private var index = 0
    private val tick = object : Runnable { override fun run() { save(false); view.postDelayed(this, 5000) } }

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        // ein zweiter Titel löst den im Minifenster ab
        current?.takeIf { it !== this }?.finish()
        current = this
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        view = PlayerView(this).apply {
            setBackgroundColor(Color.BLACK)
            setShowSubtitleButton(true)
            setShowNextButton(true); setShowPreviousButton(false)
            controllerShowTimeoutMs = 3000
            // sonst bleiben Titel und Fortschrittsbalken nach dem ersten Ausblenden noch stehen
            findViewById<androidx.media3.ui.PlayerControlView>(androidx.media3.ui.R.id.exo_controller).isAnimationEnabled = false
        }
        title = TextView(this).apply { setTextColor(Color.WHITE); textSize = 17f; maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; setShadowLayer(8f, 0f, 1f, Color.BLACK) }
        val dp = resources.displayMetrics.density
        val close = ImageButton(this).apply {
            setImageResource(R.drawable.ic_back); setBackgroundColor(Color.TRANSPARENT); contentDescription = "Zurück"; setOnClickListener { finish() }
        }
        head = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(close, LinearLayout.LayoutParams((52 * dp).toInt(), (52 * dp).toInt()))
            addView(title, LinearLayout.LayoutParams(0, -2, 1f))
        }
        error = TextView(this).apply { setTextColor(Color.WHITE); textSize = 16f; gravity = Gravity.CENTER; visibility = View.GONE; setPadding((40 * dp).toInt(), 0, (40 * dp).toInt(), 0) }
        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            addView(view, FrameLayout.LayoutParams(-1, -1))
            addView(error, FrameLayout.LayoutParams(-1, -1))
            addView(head, FrameLayout.LayoutParams(-1, -2, Gravity.TOP))
        }
        setContentView(root)
        view.setControllerVisibilityListener(PlayerView.ControllerVisibilityListener { head.visibility = if (small) View.GONE else it })
        ViewCompat.setOnApplyWindowInsetsListener(root) { _, i ->
            val cut = i.getInsets(WindowInsetsCompat.Type.displayCutout())
            head.setPadding(cut.left + (6 * dp).toInt(), (6 * dp).toInt(), cut.right + (16 * dp).toInt(), 0)
            WindowInsetsCompat.CONSUMED
        }
        WindowCompat.getInsetsController(window, root).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
        // Antippen hält an und spielt weiter; dabei erscheint die Bedienung
        PlayerGestures(this).touch(view) { player?.let { it.playWhenReady = !it.playWhenReady; view.showController() } }
        val db = Db.get()
        val i = db.find(intent.getStringExtra("server") ?: "", intent.getStringExtra("user") ?: "", (saved ?: intent.extras)?.getString("id") ?: "") ?: return finish()
        // bei Serien laufen die folgenden geladenen Folgen der Reihe nach weiter
        queue = if (i.seriesId == null) listOf(i) else db.list("server=? AND user=? AND seriesId=? AND state=${St.DONE.ordinal}", i.server, i.user, i.seriesId)
            .sortedWith(compareBy({ it.season }, { it.episode })).let { l -> l.drop(l.indexOfFirst { it.id == i.id }.coerceAtLeast(0)) }
    }

    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        queue.getOrNull(index)?.let { out.putString("id", it.id) }
    }

    override fun onUserLeaveHint() { super.onUserLeaveHint(); mini.leave() }

    override fun onPictureInPictureModeChanged(on: Boolean, c: Configuration) {
        super.onPictureInPictureModeChanged(on, c)
        small = on
        view.useController = !on
        if (on) head.visibility = View.GONE
    }

    private fun tell() {
        val p = player ?: return
        mini.update(Now(title.text.toString(), p.isPlaying, p.currentPosition, p.duration.coerceAtLeast(0), p.videoSize.width.takeIf { it > 0 } ?: 16, p.videoSize.height.takeIf { it > 0 } ?: 9))
    }

    override fun onStart() {
        super.onStart()
        if (player != null) { mini.stopListening(); return }
        if (queue.isEmpty()) return
        val p = ExoPlayer.Builder(this, DefaultRenderersFactory(this)
                .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON).setEnableDecoderFallback(true))
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .setHandleAudioBecomingNoisy(true).setWakeMode(C.WAKE_MODE_LOCAL).setSeekBackIncrementMs(10000).setSeekForwardIncrementMs(30000).build()
        player = p
        view.player = p
        p.addListener(object : Player.Listener {
            override fun onPositionDiscontinuity(old: Player.PositionInfo, new: Player.PositionInfo, reason: Int) {
                // Wechsel zur nächsten Folge: die alte mit ihrer letzten Stelle abschließen
                if (old.mediaItemIndex != new.mediaItemIndex) store(queue[old.mediaItemIndex], old.positionMs, reason == Player.DISCONTINUITY_REASON_AUTO_TRANSITION)
            }
            override fun onMediaItemTransition(m: MediaItem?, reason: Int) { index = p.currentMediaItemIndex; title.text = queue[index].title }
            override fun onIsPlayingChanged(playing: Boolean) { if (!playing) save(false) }
            override fun onEvents(p: Player, e: Player.Events) = tell()
            override fun onPlaybackStateChanged(s: Int) { if (s == Player.STATE_ENDED) { save(true); finish() } }
            override fun onPlayerError(e: PlaybackException) {
                error.text = "Dieser Titel lässt sich auf dem Gerät nicht abspielen.\n${e.errorCodeName}"
                error.visibility = View.VISIBLE
            }
        })
        val now = Db.get().find(queue[index]) ?: return finish()
        val start = if (now.played) 0 else now.position / 10000
        p.setMediaItems(queue.map(::media), index, start)
        p.prepare()
        p.playWhenReady = true
        title.text = queue[index].title
        view.postDelayed(tick, 5000)
    }

    override fun onStop() {
        super.onStop()
        if (mini.listening) return
        release()
        // Minifenster mit dem Kreuz geschlossen: der Titel ist beendet (die Stelle ist gespeichert)
        if (small && getSystemService(PowerManager::class.java).isInteractive) finish()
    }

    override fun onDestroy() {
        release()
        mini.destroy()
        if (current === this) current = null
        super.onDestroy()
    }

    private fun release() {
        if (player == null) return
        view.removeCallbacks(tick)
        save(false)
        player?.let { index = it.currentMediaItemIndex; it.release() }
        player = null
        view.player = null
        if (App.online()) SyncWorker.start(this)
    }

    private fun media(i: Item): MediaItem {
        val names = HashMap<Int, JSONObject>()
        i.info.optJSONArray("MediaSources")?.optJSONObject(0)?.optJSONArray("MediaStreams")?.let { a -> for (k in 0 until a.length()) a.getJSONObject(k).let { names[it.optInt("Index")] = it } }
        val subs = (i.dir.listFiles() ?: emptyArray<File>()).filter { it.name.startsWith("sub.") && it.length() > 0 }.map { f ->
            val s = names[f.name.split(".")[1].toInt()]
            MediaItem.SubtitleConfiguration.Builder(Uri.fromFile(f))
                .setMimeType(if (f.extension == "ass") MimeTypes.TEXT_SSA else MimeTypes.TEXT_VTT)
                .setLanguage(s?.optString("Language")?.ifEmpty { null }).setLabel(s?.optString("DisplayTitle")?.ifEmpty { null }).build()
        }
        return MediaItem.Builder().setMediaId(i.id).setUri(Uri.fromFile(i.file)).setSubtitleConfigurations(subs)
            .setMediaMetadata(MediaMetadata.Builder().setTitle(i.title).build()).build()
    }

    private fun save(ended: Boolean) {
        val p = player ?: return
        val i = queue.getOrNull(p.currentMediaItemIndex) ?: return
        if (p.currentPosition > 0) store(i, p.currentPosition, ended)
    }

    /** Gleiche Grenzen wie der Server: unter 5 % zählt als nicht angefangen, ab 90 % als gesehen. */
    private fun store(i: Item, ms: Long, ended: Boolean) {
        val old = Db.get().find(i) ?: return
        val total = if (i.runtime > 0) i.runtime / 10000 else player?.duration?.takeIf { it > 0 } ?: return
        val seen = ended || ms >= total * 0.9
        val pos = if (seen || ms < total * 0.05) 0 else ms * 10000
        if (!seen && pos == old.position) return
        if (seen && old.played && old.position == 0L) return
        Db.get().update(i, "position" to pos, "played" to (seen || old.played), "playedAt" to System.currentTimeMillis(), "dirty" to true)
        App.changed()
    }

    companion object {
        private var current: PlayerActivity? = null

        /** Läuft gerade nur der Ton eines geladenen Titels, kommt er wieder auf den Schirm. Nach dem Minifenster liegt er in einer eigenen Aufgabe. */
        fun showListening() {
            val c = current?.takeIf { it.mini.listening } ?: return
            c.startActivity(Intent(c, PlayerActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP))
        }
    }
}
