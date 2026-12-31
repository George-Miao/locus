package dev.miao.locus

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.widget.Toast

internal class RecordingNotifications(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)!!

    init {
        manager.createNotificationChannels(
            listOf(
                NotificationChannel(
                    TRACKING,
                    "Recording controls",
                    NotificationManager.IMPORTANCE_LOW,
                ),
                NotificationChannel(
                    ALERTS,
                    "Recording alerts",
                    NotificationManager.IMPORTANCE_DEFAULT,
                ),
            )
        )
    }

    fun enabled(channel: String = TRACKING): Boolean =
        (Build.VERSION.SDK_INT < 33 || context.granted(Manifest.permission.POST_NOTIFICATIONS)) &&
            manager.areNotificationsEnabled() &&
            manager.getNotificationChannel(channel)?.importance !=
                NotificationManager.IMPORTANCE_NONE

    private fun open(action: String): PendingIntent =
        PendingIntent.getActivity(
            context,
            0,
            Intent(context, RecordingActivity::class.java).setAction(action),
            PendingIntent.FLAG_IMMUTABLE,
        )

    private fun control(action: String, label: String): Notification.Action {
        val command = Intent(context, RecordingReceiver::class.java).setAction(action)
        return Notification.Action.Builder(
                null,
                label,
                PendingIntent.getBroadcast(context, 0, command, PendingIntent.FLAG_IMMUTABLE),
            )
            .build()
    }

    private fun message(channel: String, title: String, text: String) =
        Notification.Builder(context, channel)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(open(Recorder.SETTINGS))
            .setOnlyAlertOnce(true)
            .setShowWhen(false)

    fun ongoing(detail: String): Notification =
        message(TRACKING, "Recording location", detail)
            .setOngoing(true)
            .setCategory(Notification.CATEGORY_SERVICE)
            .addAction(control(Recorder.PAUSE, "Pause"))
            .addAction(control(Recorder.STOP, "Stop"))
            .apply {
                if (Build.VERSION.SDK_INT >= 31)
                    setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            }
            .build()

    fun paused() {
        val message =
            message(TRACKING, "Recording paused", "Resume to start a new track.")
                .addAction(
                    Notification.Action.Builder(null, "Resume", open(Recorder.START)).build()
                )
                .addAction(control(Recorder.STOP, "Stop"))
        manager.notify(STATUS, message.build())
    }

    fun alert(text: String) {
        if (!enabled(ALERTS)) {
            Handler(Looper.getMainLooper()).post {
                Toast.makeText(context, text, Toast.LENGTH_LONG).show()
            }
        } else {
            val message =
                message(ALERTS, "Location recording stopped", text)
                    .addAction(
                        Notification.Action.Builder(null, "Resume", open(Recorder.START)).build()
                    )
                    .setAutoCancel(true)
            manager.notify(STATUS, message.build())
        }
    }

    fun storage(low: Boolean) {
        if (!low) manager.cancel(STORAGE)
        else
            manager.notify(
                STORAGE,
                message(
                        ALERTS,
                        "Storage running low",
                        "Free up space to keep recording. Locus never removes saved history automatically.",
                    )
                    .build(),
            )
    }

    fun clear() {
        manager.cancel(STATUS)
        manager.cancel(STORAGE)
    }

    companion object {
        const val FOREGROUND = 7100
        private const val STATUS = 7101
        private const val STORAGE = 7102
        private const val TRACKING = "recording"
        private const val ALERTS = "recording-alerts"
    }
}
