package de.jellydrax.mobile

import android.annotation.SuppressLint
import android.app.Activity
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.AudioManager
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Wischen im Video: links hoch und runter ändert die Helligkeit (nur in diesem Fenster), rechts die Medienlautstärke.
 * Der Player des Servers meldet die Gesten über mobile.js, der Player für geladene Titel hängt [touch] an seine Ansicht.
 */
class PlayerGestures(private val a: Activity) {
    private val audio = a.getSystemService(AudioManager::class.java)
    private var left = true
    private var from = 0f
    private val dp = a.resources.displayMetrics.density
    private val image = ImageView(a)
    private val bar = ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal).apply {
        max = 100; progressTintList = ColorStateList.valueOf(Color.WHITE); progressBackgroundTintList = ColorStateList.valueOf(0x66FFFFFF)
    }
    private val text = TextView(a).apply { setTextColor(Color.WHITE); textSize = 14f; gravity = Gravity.END }
    private val box = LinearLayout(a).apply {
        gravity = Gravity.CENTER_VERTICAL
        background = GradientDrawable().apply { cornerRadius = 24 * dp; setColor(0xB3101218.toInt()) }
        setPadding(px(16), 0, px(16), 0)
        addView(image, LinearLayout.LayoutParams(px(22), px(22)))
        addView(bar, LinearLayout.LayoutParams(px(140), px(16)).apply { marginStart = px(12); marginEnd = px(8) })
        addView(text, LinearLayout.LayoutParams(px(46), -2))
        visibility = View.GONE
    }
    private val hide = Runnable { box.visibility = View.GONE }

    private fun px(n: Int) = (n * dp).roundToInt()

    fun start(left: Boolean) {
        this.left = left
        from = if (left) brightness() else audio.getStreamVolume(AudioManager.STREAM_MUSIC).toFloat() / audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        open()
        move(0f)
    }

    /** [by]: Weg seit Beginn, 1 = ganzer Bereich, nach oben positiv. */
    fun move(by: Float) {
        val v = (from + by).coerceIn(0f, 1f)
        if (left) a.window.attributes = a.window.attributes.apply { screenBrightness = v.coerceAtLeast(0.01f) }
        else {
            val step = (v * audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)).roundToInt()
            if (step != audio.getStreamVolume(AudioManager.STREAM_MUSIC)) audio.setStreamVolume(AudioManager.STREAM_MUSIC, step, 0)
        }
        show(v)
    }

    fun end() { box.removeCallbacks(hide); box.postDelayed(hide, 700) }

    /** Video geschlossen: Es gilt wieder die Helligkeit des Systems. */
    fun reset() {
        box.removeCallbacks(hide); hide.run()
        a.window.attributes = a.window.attributes.apply { screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE }
    }

    private fun brightness(): Float {
        val now = a.window.attributes.screenBrightness
        return if (now >= 0) now else Settings.System.getInt(a.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128) / 255f
    }

    private fun open() {
        if (box.parent == null) (a.window.decorView as ViewGroup).addView(box, FrameLayout.LayoutParams(-2, px(48), Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { topMargin = px(28) })
        box.bringToFront()
        box.removeCallbacks(hide)
        box.visibility = View.VISIBLE
        image.setImageResource(if (left) R.drawable.ic_bright else R.drawable.ic_volume)
    }

    private fun show(v: Float) {
        val n = (v * 100).roundToInt()
        bar.progress = n
        text.text = "$n %"
        box.contentDescription = (if (left) "Helligkeit " else "Lautstärke ") + "$n %"
    }

    /** Für den eigenen Player: Wischen wie oben, Antippen ruft [tap]. */
    @SuppressLint("ClickableViewAccessibility")
    fun touch(v: View, tap: () -> Unit) {
        val slop = ViewConfiguration.get(a).scaledTouchSlop
        var x = 0f; var y = 0f; var state = 0   // 0 offen, 1 wischt, 2 zählt nicht
        v.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { x = e.x; y = e.y; state = 0 }
                MotionEvent.ACTION_POINTER_DOWN -> { if (state == 1) end(); state = 2 }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.x - x; val dy = e.y - y
                    if (state == 0 && maxOf(abs(dx), abs(dy)) > slop) {
                        // vom Rand herein holt Android seine Leisten hervor
                        val edge = 24 * dp
                        state = if (abs(dy) > abs(dx) && y > edge && y < v.height - edge) 1 else 2
                        if (state == 1) { start(x < v.width / 2f); y = e.y }
                    }
                    if (state == 1) move((y - e.y) / (v.height * 0.8f))
                }
                MotionEvent.ACTION_UP -> if (state == 0) tap() else if (state == 1) end()
                MotionEvent.ACTION_CANCEL -> if (state == 1) end()
            }
            true
        }
    }
}
