package de.jellydrax.mobile

import android.app.Activity
import android.app.Notification
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.app.RemoteAction
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.graphics.Rect
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.PowerManager
import android.os.SystemClock
import android.util.Rational
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import kotlin.math.roundToInt

/** Was gerade läuft. [at]: Zeitpunkt, zu dem [pos] galt. */
data class Now(val title: String = "", val playing: Boolean = false, val pos: Long = 0, val dur: Long = 0, val w: Int = 16, val h: Int = 9, val at: Long = SystemClock.elapsedRealtime())

/**
 * Verlässt man die App, läuft das Video im Minifenster (Bild im Bild) weiter. Dort bietet Android das Vergrößern an, dazu kommen
 * Pause und „Nur hören“: Das Fenster schließt sich, der Ton läuft weiter und steht in der Medienanzeige ([ListenService]).
 * Beide Player benutzen diese Klasse; [toggle], [seek] und [pause] steuern den jeweiligen Player.
 */
class Mini(private val a: Activity, val toggle: () -> Unit, val seek: (Long) -> Unit, val pause: () -> Unit) {
    var now: Now? = null; private set
    /** Nur der Ton läuft, das Fenster ist zu. */
    var listening = false; private set
    private val action = "${a.packageName}.mini.${System.identityHashCode(this)}"
    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { if (i.getStringExtra("do") == "listen") listen() else toggle() }
    }

    init { ContextCompat.registerReceiver(a, receiver, IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED) }

    /** null: kein Video offen. */
    fun update(n: Now?) {
        now = n
        if (n == null) stopListening() else if (listening) ListenService.refresh()
        if (possible(a)) try { a.setPictureInPictureParams(params()) } catch (e: IllegalStateException) { /* Gerät erlaubt es gerade nicht */ }
    }

    /** Vor Android 12 öffnet die App das Fenster selbst, danach Android (setAutoEnterEnabled). */
    fun leave() {
        if (Build.VERSION.SDK_INT < 31 && wanted()) try { a.enterPictureInPictureMode(params()) } catch (e: IllegalStateException) { }
    }

    private fun wanted() = Store.pip && possible(a) && now?.playing == true

    private fun params(): PictureInPictureParams {
        val n = now ?: Now()
        val ratio = (n.w.toFloat() / n.h).coerceIn(0.42f, 2.38f)
        val b = PictureInPictureParams.Builder().setAspectRatio(Rational((ratio * 1000).roundToInt(), 1000)).setActions(listOf(
            if (n.playing) button(R.drawable.ic_pause, "Pause", "toggle") else button(R.drawable.ic_play, "Abspielen", "toggle"),
            button(R.drawable.ic_headphones, "Nur hören", "listen")))
        // Ausschnitt mit dem Bild ohne schwarze Ränder, daraus wächst und schrumpft das Fenster
        val v = a.window.decorView
        if (v.width > v.height && !a.isInPictureInPictureMode) {
            val w = minOf(v.width, (v.height * ratio).roundToInt()); val h = minOf(v.height, (v.width / ratio).roundToInt())
            b.setSourceRectHint(Rect((v.width - w) / 2, (v.height - h) / 2, (v.width + w) / 2, (v.height + h) / 2))
        }
        if (Build.VERSION.SDK_INT >= 31) b.setAutoEnterEnabled(wanted())
        return b.build()
    }

    private fun button(icon: Int, label: String, what: String) = RemoteAction(Icon.createWithResource(a, icon), label, label,
        PendingIntent.getBroadcast(a, what.hashCode(), Intent(action).setPackage(a.packageName).putExtra("do", what), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))

    private fun listen() {
        if (now == null) return
        listening = true
        ListenService.start(a, this)
        if (now?.playing == false) toggle()
        onListen(true)
        a.moveTaskToBack(true)
    }

    /** Wird gerufen, wenn „Nur hören“ beginnt oder endet. */
    var onListen: (Boolean) -> Unit = {}

    /** Zurück in der App oder Video zu Ende. */
    fun stopListening() {
        if (!listening) return
        listening = false
        ListenService.stop(this)
        onListen(false)
    }

    /** Aus der Medienanzeige beendet. */
    fun end() { pause(); stopListening() }

    fun open(): PendingIntent = PendingIntent.getActivity(a, 1, Intent(a, a.javaClass).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)

    fun destroy() { stopListening(); a.unregisterReceiver(receiver) }

    companion object { fun possible(c: Context) = c.packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE) }
}

/** Hält den Ton am Laufen, solange die App nicht zu sehen ist, und zeigt ihn in der Medienanzeige und auf dem Sperrbildschirm. */
class ListenService : Service() {
    private lateinit var session: MediaSession
    private var cpu: PowerManager.WakeLock? = null
    private var wifi: WifiManager.WifiLock? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        self = this
        session = MediaSession(this, "JellyDrax").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() { mini?.let { if (it.now?.playing == false) it.toggle() } }
                override fun onPause() { mini?.pause?.invoke() }
                override fun onSeekTo(pos: Long) { mini?.seek?.invoke(pos) }
                override fun onStop() { mini?.end() }
                override fun onCustomAction(action: String, extras: Bundle?) { if (action == "stop") mini?.end() }
            })
            isActive = true
        }
        cpu = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jellydrax:listen").apply { setReferenceCounted(false) }
        @Suppress("DEPRECATION")
        wifi = applicationContext.getSystemService(WifiManager::class.java).createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "jellydrax:listen").apply { setReferenceCounted(false) }
    }

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        when (i?.action) { "toggle" -> mini?.toggle?.invoke(); "end" -> mini?.end() }
        show()
        if (mini == null) stopSelf()
        return START_NOT_STICKY
    }

    /** App aus der Übersicht gewischt: Das Fenster mit dem Player ist weg, also endet auch der Ton. */
    override fun onTaskRemoved(i: Intent?) { mini?.end(); stopSelf() }

    override fun onDestroy() {
        self = null
        cpu?.release(); wifi?.release()
        session.release()
        super.onDestroy()
    }

    private fun show() {
        val n = mini?.now ?: Now()
        if (n.playing) { cpu?.acquire(4 * 60 * 60 * 1000L); wifi?.acquire() } else { cpu?.release(); wifi?.release() }
        session.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, n.title).putString(MediaMetadata.METADATA_KEY_ARTIST, "Nur Ton")
            .putLong(MediaMetadata.METADATA_KEY_DURATION, if (n.dur > 0) n.dur else -1).build())
        session.setPlaybackState(PlaybackState.Builder()
            .setState(if (n.playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, n.pos, 1f, n.at)
            .setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_STOP or PlaybackState.ACTION_SEEK_TO)
            .addCustomAction("stop", "Beenden", R.drawable.ic_close).build())
        val b = Notification.Builder(this, App.PLAYING).setSmallIcon(R.drawable.ic_headphones).setContentTitle(n.title.ifEmpty { "JellyDrax" }).setContentText("Nur Ton")
            .setOngoing(n.playing).setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(act(if (n.playing) R.drawable.ic_pause else R.drawable.ic_play, if (n.playing) "Pause" else "Abspielen", "toggle"))
            .addAction(act(R.drawable.ic_close, "Beenden", "end"))
            .setStyle(Notification.MediaStyle().setMediaSession(session.sessionToken).setShowActionsInCompactView(0, 1))
        mini?.let { b.setContentIntent(it.open()); session.setSessionActivity(it.open()) }
        ServiceCompat.startForeground(this, 7, b.build(), if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
    }

    private fun act(icon: Int, label: String, what: String) = Notification.Action.Builder(Icon.createWithResource(this, icon), label,
        PendingIntent.getService(this, what.hashCode(), Intent(this, ListenService::class.java).setAction(what), PendingIntent.FLAG_IMMUTABLE)).build()

    companion object {
        private var self: ListenService? = null
        private var mini: Mini? = null

        fun start(c: Context, m: Mini) {
            if (mini !== m) mini?.end()
            mini = m
            ContextCompat.startForegroundService(c, Intent(c, ListenService::class.java))
        }
        fun refresh() { self?.show() }
        fun stop(m: Mini) {
            if (mini !== m) return
            mini = null
            self?.stopSelf()   // läuft er gerade erst an, beendet er sich in onStartCommand selbst
        }
    }
}
