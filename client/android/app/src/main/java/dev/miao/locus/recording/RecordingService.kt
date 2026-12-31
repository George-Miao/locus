package dev.miao.locus

import android.Manifest
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.location.LocationProvider
import android.location.LocationRequest
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.core.content.ContextCompat

class RecordingService :
    Service(), LocationListener, SharedPreferences.OnSharedPreferenceChangeListener {
    private val locations by lazy { getSystemService(LocationManager::class.java)!! }
    private val notifications by lazy { RecordingNotifications(this) }
    private val main = Handler(Looper.getMainLooper())
    private lateinit var session: Recorder.Session
    private lateinit var sampling: Sampling
    private val motion by lazy {
        Motion(this) { moving ->
            sampling.activity(moving)
            if (!sampling.stationary) update()
        }
    }
    private var provider: String? = null
    private var interval = 0L
    private var lastFixNs = 0L
    private var lowBattery = false
    private var detail = "Looking for a location fix"

    private val missingFix = Runnable {
        // No fix is not evidence of stillness. Acquire at the moving rate again.
        sampling.reset()
        update()
    }

    private val systemChanges =
        object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                when (intent.action) {
                    Intent.ACTION_BATTERY_LOW -> lowBattery = true
                    Intent.ACTION_BATTERY_OKAY -> lowBattery = false
                }
                if (::sampling.isInitialized) update()
            }
        }

    override fun onCreate() {
        super.onCreate()
        val battery = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        lowBattery = battery?.getBooleanExtra(BatteryManager.EXTRA_BATTERY_LOW, false) == true
        ContextCompat.registerReceiver(
            this,
            systemChanges,
            IntentFilter().apply {
                addAction(Intent.ACTION_BATTERY_LOW)
                addAction(Intent.ACTION_BATTERY_OKAY)
                addAction(LocationManager.PROVIDERS_CHANGED_ACTION)
                addAction(LocationManager.MODE_CHANGED_ACTION)
            },
            ContextCompat.RECEIVER_NOT_EXPORTED,
        )
        recording().registerOnSharedPreferenceChangeListener(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val run = Recorder.session(this)
        if (run == null) {
            stopSelf(startId)
            return START_NOT_STICKY
        }
        if (!granted(Manifest.permission.ACCESS_FINE_LOCATION) || !notifications.enabled()) {
            Recorder.end(
                this,
                reason = "Allow precise location and recording notifications to resume.",
            )
            return START_NOT_STICKY
        }
        try {
            startForeground(RecordingNotifications.FOREGROUND, notifications.ongoing(detail))
        } catch (_: SecurityException) {
            Recorder.end(this, reason = "Open Locus to grant location access and resume.")
            return START_NOT_STICKY
        } catch (_: IllegalStateException) {
            Recorder.end(this, reason = "Android blocked recording. Open Locus to resume.")
            return START_NOT_STICKY
        }
        if (!::session.isInitialized || session !== run) {
            session = run
            lastFixNs = SystemClock.elapsedRealtimeNanos()
            configure()
        }
        return START_STICKY
    }

    override fun onSharedPreferenceChanged(prefs: SharedPreferences, key: String?) {
        if (!::sampling.isInitialized) return
        when (key) {
            Recorder.THRESHOLD,
            Recorder.INTERVAL,
            Recorder.ECO,
            Recorder.RECOGNITION -> {
                main.removeCallbacks(configureSettings)
                main.post(configureSettings)
            }
        }
    }

    private val configureSettings = Runnable { configure() }

    private fun configure() {
        val prefs = recording()
        sampling =
            Sampling(
                prefs.getInt(Recorder.THRESHOLD, Recorder.DEFAULT_THRESHOLD) * 1000L,
                prefs.getInt(Recorder.INTERVAL, Recorder.DEFAULT_INTERVAL) * 1000L,
                prefs.getBoolean(Recorder.ECO, false),
            )
        motion.close()
        if (prefs.getBoolean(Recorder.RECOGNITION, false)) motion.enableRecognition()
        update()
    }

    private fun bestProvider(): String? =
        when {
            Build.VERSION.SDK_INT >= 31 &&
                locations.isProviderEnabled(LocationManager.FUSED_PROVIDER) ->
                LocationManager.FUSED_PROVIDER
            locations.isProviderEnabled(LocationManager.GPS_PROVIDER) ->
                LocationManager.GPS_PROVIDER
            locations.isProviderEnabled(LocationManager.NETWORK_PROVIDER) ->
                LocationManager.NETWORK_PROVIDER
            else -> null
        }

    private fun update() {
        if (Recorder.session(this) !== session) return
        if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) {
            Recorder.end(
                this,
                reason = "Precise location access was removed. Grant access to resume.",
            )
            return
        }
        sampling.lowBattery = lowBattery
        val source = bestProvider()
        if (source == null) {
            Recorder.end(
                this,
                reason = "No location provider is enabled. Turn on location to resume.",
            )
            return
        }
        if (source != provider) sampling.reset()
        if (source != provider || interval != sampling.intervalMs) {
            provider = source
            interval = sampling.intervalMs
            try {
                locations.removeUpdates(this)
                if (Build.VERSION.SDK_INT >= 31) {
                    val request =
                        LocationRequest.Builder(interval)
                            .setQuality(LocationRequest.QUALITY_HIGH_ACCURACY)
                            .setMinUpdateIntervalMillis(interval)
                            .build()
                    locations.requestLocationUpdates(source, request, mainExecutor, this)
                } else {
                    locations.requestLocationUpdates(source, interval, 0f, this, mainLooper)
                }
            } catch (_: SecurityException) {
                Recorder.end(
                    this,
                    reason = "Android denied precise location access. Check permissions to resume.",
                )
                return
            } catch (_: IllegalArgumentException) {
                Recorder.end(
                    this,
                    reason = "Location provider unavailable. Check location settings to resume.",
                )
                return
            }
        }
        motion.watch(sampling.stationary)
        main.removeCallbacks(missingFix)
        if (sampling.stationary) {
            val elapsed = (SystemClock.elapsedRealtimeNanos() - lastFixNs) / 1_000_000
            main.postDelayed(missingFix, interval + 15_000L - elapsed)
        }
        val mode =
            when {
                sampling.stationary -> "Stationary"
                lowBattery -> "Eco · low battery"
                interval == 5_000L -> "Eco"
                else -> "Normal"
            }
        val status = "$mode · ${interval / 1000} s · $source"
        if (detail != status) {
            detail = status
            getSystemService(NotificationManager::class.java)!!.notify(
                RecordingNotifications.FOREGROUND,
                notifications.ongoing(detail),
            )
        }
    }

    override fun onLocationChanged(location: Location) {
        if (location.elapsedRealtimeNanos <= lastFixNs) return
        lastFixNs = location.elapsedRealtimeNanos
        Recorder.record(applicationContext, session, location.fix())
        val wasStationary = sampling.stationary
        sampling.observe(location)
        if (wasStationary || sampling.stationary) update()
    }

    override fun onProviderDisabled(provider: String) = update()

    override fun onProviderEnabled(provider: String) = update()

    @Deprecated("Unused by Android 10 and later")
    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {
        if (status != LocationProvider.AVAILABLE) {
            sampling.reset()
            update()
        }
    }

    override fun onBind(intent: Intent?) = null

    override fun onDestroy() {
        recording().unregisterOnSharedPreferenceChangeListener(this)
        unregisterReceiver(systemChanges)
        main.removeCallbacksAndMessages(null)
        locations.removeUpdates(this)
        motion.close()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
