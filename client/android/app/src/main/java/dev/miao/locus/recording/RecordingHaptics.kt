package dev.miao.locus

import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.view.View
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.delay

// The caller scopes this coroutine to the unfinished press, not the recording session.
internal suspend fun View.vibrateForHold(timeout: Long) {
    if (!isHapticFeedbackEnabled) return
    val quiet = minOf(60L, timeout / 5)
    delay(quiet) // A quick tap only shows the hint.
    val vibrator = context.getSystemService(Vibrator::class.java) ?: return
    if (!vibrator.hasVibrator()) return
    val duration = timeout - quiet
    val effect = if (vibrator.hasAmplitudeControl()) crescendo(duration) else pulses(duration)
    if (Build.VERSION.SDK_INT >= 33) {
        vibrator.vibrate(
            effect,
            VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH),
        )
    } else {
        if (
            Settings.System.getInt(
                context.contentResolver,
                Settings.System.HAPTIC_FEEDBACK_ENABLED,
                1,
            ) == 0
        )
            return
        val touch =
            AudioAttributes.Builder()
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                .build()
        vibrator.vibrate(effect, touch)
    }
    try {
        awaitCancellation()
    } finally {
        vibrator.cancel()
    }
}

private fun crescendo(duration: Long): VibrationEffect {
    val levels = intArrayOf(32, 44, 58, 75, 95, 119, 147, 179, 215, 255)
    val timings = LongArray(levels.size) { duration / levels.size }
    timings[timings.lastIndex] += duration % levels.size
    return VibrationEffect.createWaveform(timings, levels, -1)
}

// On fixed-strength motors, increase the duty cycle instead of buzzing at full power.
private fun pulses(duration: Long): VibrationEffect {
    val beats = (duration / 75).toInt().coerceAtLeast(2)
    val timings = LongArray(beats * 2)
    for (i in 0 until beats) {
        val period = duration * (i + 1) / beats - duration * i / beats
        val on = period * (beats + 4 * i) / (5 * beats)
        timings[2 * i] = period - on
        timings[2 * i + 1] = on
    }
    return VibrationEffect.createWaveform(timings, -1)
}
