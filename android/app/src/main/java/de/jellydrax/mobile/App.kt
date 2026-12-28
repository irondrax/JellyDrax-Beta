package de.jellydrax.mobile

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.net.ConnectivityManager
import android.net.Network
import android.os.Handler
import android.os.Looper
import android.webkit.WebView

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        instance = this
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "Downloads", NotificationManager.IMPORTANCE_LOW).apply { description = "Fortschritt der Downloads" })
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(PLAYING, "Nur hören", NotificationManager.IMPORTANCE_LOW).apply { description = "Ton des Videos, während die App geschlossen ist"; setShowBadge(false) })
        // Netz wieder da: offene Fortschritte melden, wartende Downloads fortsetzen
        getSystemService(ConnectivityManager::class.java).registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = networkChanged(true)
            override fun onLost(network: Network) = networkChanged(false)
        })
    }

    private fun networkChanged(up: Boolean) {
        if (up) {
            if (Db.get(this).count("dirty=1") > 0) SyncWorker.start(this)
            Downloads.wake()
        }
        changed()
    }

    companion object {
        const val CHANNEL = "downloads"
        const val PLAYING = "playing"
        lateinit var instance: App
        val main = Handler(Looper.getMainLooper())

        /** Wird im Haupt-Thread gerufen, wenn sich Downloads, Fortschritt oder Netz geändert haben. false: nur ein Fortschritt, die Liste der Titel ist gleich. */
        val listeners = java.util.concurrent.CopyOnWriteArrayList<(Boolean) -> Unit>()
        fun changed(titles: Boolean = true) { main.post { listeners.forEach { it(titles) } } }

        fun online(): Boolean {
            val cm = instance.getSystemService(ConnectivityManager::class.java)
            return cm.activeNetwork != null
        }
    }
}
