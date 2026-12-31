package dev.miao.locus

import android.Manifest
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.database.sqlite.SQLiteException
import android.os.Build
import android.os.SystemClock
import java.util.concurrent.Executors
import org.locus.bindings.Fix
import org.locus.bindings.HistoryException
import org.locus.bindings.JournalException

internal fun Context.granted(permission: String) =
    checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

internal fun Context.backgroundLocation() =
    Build.VERSION.SDK_INT < 29 || granted(Manifest.permission.ACCESS_BACKGROUND_LOCATION)

internal fun Context.recording(): SharedPreferences =
    getSharedPreferences("recording", Context.MODE_PRIVATE)

object Recorder {
    internal const val START = "dev.miao.locus.START"
    internal const val SETTINGS = "dev.miao.locus.SETTINGS"
    internal const val PAUSE = "dev.miao.locus.PAUSE"
    internal const val STOP = "dev.miao.locus.STOP"
    internal const val ACTIVE = "activeProfile"
    internal const val PAUSED = "paused"
    internal const val REASON = "reason"
    internal const val REBOOT = "reboot"
    internal const val RECOGNITION = "recognition"
    internal const val ECO = "eco"
    internal const val THRESHOLD = "thresholdSeconds"
    internal const val INTERVAL = "stationarySeconds"
    internal const val DEFAULT_THRESHOLD = 120
    internal const val DEFAULT_INTERVAL = 60

    fun start(activity: Activity) =
        activity.startActivity(Intent(activity, RecordingActivity::class.java).setAction(START))

    fun settings(activity: Activity) =
        activity.startActivity(Intent(activity, RecordingActivity::class.java).setAction(SETTINGS))

    fun running(context: Context): Boolean = context.recording().contains(ACTIVE)

    fun stop(context: Context) = end(context.applicationContext)

    fun pause(context: Context) = end(context.applicationContext, pause = true)

    // Each run pins the profile selected at start. Stop queues a seal *after* accepted
    // samples, even if the UI immediately switches accounts or starts another run.
    private val writer = Executors.newSingleThreadExecutor()

    internal class Session(val profile: String) {
        var nextSpaceCheck = 0L
        var lowSpace = false
        var failed = false
    }

    @Volatile private var current: Session? = null

    @Synchronized
    internal fun session(context: Context): Session? {
        val profile = context.recording().getString(ACTIVE, null) ?: return null
        return current ?: Session(profile).also { current = it }
    }

    @Synchronized
    internal fun begin(context: Context) {
        val app = context.applicationContext
        val prefs = app.recording()
        if (!running(app)) {
            val profile = Profiles.current(app)
            val run = Session(profile)
            current = run
            prefs.edit().putString(ACTIVE, profile).remove(PAUSED).remove(REASON).apply()
            writer.execute {
                // A process exit or full disk can interrupt the seal queued on stop.
                // Don't join a new track to those already durable samples.
                if (prefs.getBoolean("unfinished:$profile", false)) finish(app, run)
            }
        }
        RecordingNotifications(app).clear()
        try {
            app.startForegroundService(Intent(app, RecordingService::class.java))
        } catch (_: IllegalStateException) {
            end(app, reason = "Android blocked background recording. Open Locus to resume.")
        } catch (_: SecurityException) {
            end(app, reason = "Check location permissions and resume from Locus.")
        }
    }

    @Synchronized
    internal fun end(
        context: Context,
        pause: Boolean = false,
        reason: String? = null,
        completed: (() -> Unit)? = null,
    ) {
        val app = context.applicationContext
        val session = session(app)
        current = null
        app.recording()
            .edit()
            .remove(ACTIVE)
            .putBoolean(PAUSED, pause)
            .putString(REASON, reason)
            .apply {
                if (session != null) putBoolean("unfinished:${session.profile}", true)
            }
            .apply()
        app.stopService(Intent(app, RecordingService::class.java))
        val notifications = RecordingNotifications(app)
        notifications.clear()
        if (reason != null) notifications.alert(reason) else if (pause) notifications.paused()
        writer.execute {
            try {
                if (session != null && !session.failed) finish(app, session)
            } finally {
                completed?.invoke()
            }
        }
    }

    @Synchronized
    internal fun record(context: Context, session: Session, fix: Fix) {
        if (current !== session) return
        writer.execute {
            if (session.failed) return@execute
            persist(context, session) { History.record(context, fix, session.profile) }
            val now = SystemClock.elapsedRealtime()
            if (now < session.nextSpaceCheck || current !== session) return@execute
            session.nextSpaceCheck = now + 60_000
            val low = context.filesDir.usableSpace < 256L * 1024 * 1024
            if (session.lowSpace != low) {
                session.lowSpace = low
                if (low) {
                    try {
                        History.evictCaches(context)
                    } catch (_: android.database.sqlite.SQLiteFullException) {
                        // A WAL write can itself need space. The next save reports a hard stop.
                    }
                }
                RecordingNotifications(context).storage(low)
            }
        }
    }

    private fun finish(context: Context, session: Session) {
        persist(context, session) {
            History.finishTrack(context, session.profile)
            context.recording().edit().remove("unfinished:${session.profile}").apply()
        }
    }

    private inline fun persist(context: Context, session: Session, write: () -> Unit) {
        val error =
            try {
                write()
                return
            } catch (_: SQLiteException) {
                "Cannot save location history. Check free storage before resuming."
            } catch (_: HistoryException) {
                "Cannot encode location history. Check the recording before resuming."
            } catch (_: JournalException) {
                "Cannot finalize location history. Check the recording before resuming."
            }
        session.failed = true
        synchronized(this) {
            if (current === session) end(context, reason = error)
            else RecordingNotifications(context).alert(error)
        }
    }
}

class RecordingReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED -> {
                if (!Recorder.running(context)) return
                if (
                    context.recording().getBoolean(Recorder.REBOOT, false) &&
                        context.backgroundLocation() &&
                        context.granted(Manifest.permission.ACCESS_FINE_LOCATION) &&
                        RecordingNotifications(context).enabled()
                ) {
                    Recorder.begin(context)
                } else {
                    val result = goAsync()
                    Recorder.end(
                        context,
                        reason = "Phone restarted. Tap Resume to continue recording.",
                        completed = result::finish,
                    )
                }
            }
            Recorder.PAUSE,
            Recorder.STOP -> {
                val result = goAsync()
                Recorder.end(
                    context,
                    pause = intent.action == Recorder.PAUSE,
                    completed = result::finish,
                )
            }
            Motion.TRANSITION -> Motion.receive(intent)
        }
    }
}
