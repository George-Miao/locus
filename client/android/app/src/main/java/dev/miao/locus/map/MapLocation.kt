package dev.miao.locus

import android.Manifest.permission.ACCESS_COARSE_LOCATION
import android.Manifest.permission.ACCESS_FINE_LOCATION
import android.content.pm.PackageManager
import android.location.GnssStatus
import android.location.Location
import android.location.LocationManager
import android.location.LocationManager.FUSED_PROVIDER
import android.location.LocationManager.GPS_PROVIDER
import android.location.LocationManager.NETWORK_PROVIDER
import android.location.LocationManager.PASSIVE_PROVIDER
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.telephony.TelephonyManager
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.location.LocationListenerCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.locus.bindings.Coordinates

private const val FRESH_NS = 10_000_000_000L
private const val MAX_CACHE_AGE_NS = 120_000_000_000L

// Prefer accuracy for near-simultaneous readings, but not an old GPS fix over a new estimate.
private fun Location.betterThan(other: Location?): Boolean {
    if (other == null) return true
    val delta = elapsedRealtimeNanos - other.elapsedRealtimeNanos
    if (delta !in -FRESH_NS..FRESH_NS) return delta > 0
    if (hasAccuracy() != other.hasAccuracy()) return hasAccuracy()
    return if (accuracy == other.accuracy) delta > 0 else accuracy < other.accuracy
}

internal class LocationFocus(
    private val canvas: AtlasCanvas,
    private val center: (Coordinates) -> Unit,
) {
    private var fix: Location? = null
    private var refine = false
    var searching by mutableStateOf(false)
        private set

    fun locate(cached: Location?) {
        if (cached != null && cached.betterThan(fix)) show(cached)
        // A recorded marker is a camera target, never a new device fix.
        val point = canvas.marker
        searching = point == null
        refine = true
        if (point != null) center(point)
    }

    fun update(location: Location) {
        val previous = fix
        if (!location.betterThan(previous)) return
        val point = show(location)
        if (!refine) return
        // Center on the first live estimate, then correct once if a better fix arrives.
        val approximate = !location.hasAccuracy() || location.accuracy > 50f
        if (
            previous == null ||
                location.elapsedRealtimeNanos - previous.elapsedRealtimeNanos > FRESH_NS ||
                (!approximate && (!previous.hasAccuracy() || previous.accuracy > 50f))
        ) {
            center(point)
        }
        searching = false
        refine = approximate
    }

    private fun show(location: Location): Coordinates {
        fix = location
        val point = location.coordinates()
        canvas.current = point
        canvas.invalidate()
        return point
    }

    fun gesture() {
        refine = false
        searching = false
    }

    fun clear() {
        gesture()
        fix = null
        canvas.current = null
        canvas.invalidate()
    }
}

internal class GpsSignal : GnssStatus.Callback() {
    var bars by mutableIntStateOf(0)
        private set

    override fun onStopped() {
        bars = 0
    }

    override fun onSatelliteStatusChanged(status: GnssStatus) {
        // Carrier-to-noise density in dB-Hz, independent of network accuracy and fix lock.
        // A single loud satellite shouldn't light up the whole meter.
        var heard = false
        var fair = 0
        var good = 0
        var strong = 0
        for (i in 0 until status.satelliteCount) {
            val power = status.getCn0DbHz(i)
            if (power > 0) heard = true
            if (power >= 20) fair++
            if (power >= 30) good++
            if (power >= 40) strong++
        }
        bars =
            when {
                strong >= 4 -> 4
                good >= 3 -> 3
                fair >= 2 -> 2
                heard -> 1
                else -> 0
            }
    }
}

internal class MapLocation(
    private val canvas: AtlasCanvas,
    private val scope: CoroutineScope,
    center: (Coordinates) -> Unit,
    private val message: (String) -> Unit,
) {
    private val manager = canvas.context.getSystemService(LocationManager::class.java)!!
    private val main = Handler(Looper.getMainLooper())
    private val focus = LocationFocus(canvas, center)
    private val listener = LocationListenerCompat(focus::update)
    private val countries = Countries(canvas.context.assets)
    private val passive = LocationListenerCompat(::identifyCountry)
    private var countryFix: Location? = null
    private var lookup: Job? = null
    var country by mutableStateOf<String?>(null)
        private set

    val signal = GpsSignal()
    val searching
        get() = focus.searching

    private val expire = Runnable {
        if (searching) message("No location available. Try again outdoors.")
        cancel()
    }

    fun showLatest(point: Coordinates?) {
        canvas.latest = point
        if (searching && point != null) focus.locate(null)
    }

    private fun identifyCountry(fix: Location) {
        if (!fix.betterThan(countryFix)) return
        countryFix = fix
        lookup?.cancel()
        lookup = scope.launch {
            country = withContext(Dispatchers.IO) { countries.at(fix.latitude, fix.longitude) }
        }
    }

    private fun networkCountry(): String? {
        val context = canvas.context
        if (!context.packageManager.hasSystemFeature(PackageManager.FEATURE_TELEPHONY)) return null
        return context
            .getSystemService(TelephonyManager::class.java)
            ?.networkCountryIso
            ?.takeIf { it.length == 2 && it.all { c -> c in 'a'..'z' } }
            ?.uppercase()
    }

    fun resume() {
        val context = canvas.context
        // Neither passive fixes nor GNSS status callbacks start the receiver.
        if (context.granted(ACCESS_COARSE_LOCATION)) {
            try {
                if (context.granted(ACCESS_FINE_LOCATION))
                    manager.registerGnssStatusCallback(signal, main)
                manager.requestLocationUpdates(PASSIVE_PROVIDER, 0L, 100f, passive, main.looper)
                val last = manager.getLastKnownLocation(PASSIVE_PROVIDER)
                if (last != null) {
                    identifyCountry(last)
                    return
                }
            } catch (_: SecurityException) {
                signal.onStopped()
            }
        }
        country = networkCountry()
    }

    fun pause() {
        manager.removeUpdates(passive)
        lookup?.cancel()
        countryFix = null
        manager.unregisterGnssStatusCallback(signal)
        signal.onStopped()
        cancel()
    }

    fun gesture() {
        if (searching) cancel() else focus.gesture()
    }

    fun cancel() {
        main.removeCallbacks(expire)
        manager.removeUpdates(listener)
        focus.clear()
    }

    fun locate() {
        if (searching) return cancel()
        try {
            val providers = buildList {
                if (
                    canvas.context.granted(ACCESS_FINE_LOCATION) &&
                        manager.isProviderEnabled(GPS_PROVIDER)
                )
                    add(GPS_PROVIDER)
                if (Build.VERSION.SDK_INT >= 31 && manager.isProviderEnabled(FUSED_PROVIDER))
                    add(FUSED_PROVIDER)
                if (manager.isProviderEnabled(NETWORK_PROVIDER)) add(NETWORK_PROVIDER)
            }
            val cutoff = SystemClock.elapsedRealtimeNanos() - MAX_CACHE_AGE_NS
            var best: Location? = null
            for (provider in providers) {
                val cached = manager.getLastKnownLocation(provider) ?: continue
                if (cached.elapsedRealtimeNanos >= cutoff && cached.betterThan(best)) best = cached
            }
            best?.let(::identifyCountry)
            focus.locate(best)
            val source = providers.firstOrNull()
            if (source == null) {
                if (searching) message("Turn on location to use Locate.")
                focus.gesture()
                return
            }
            // Bound receiver use to the lifetime of the temporary blue dot, not the activity.
            main.removeCallbacks(expire)
            manager.removeUpdates(listener)
            main.postDelayed(expire, 30_000L)
            manager.requestLocationUpdates(source, 1_000L, 0f, listener, main.looper)
            if (source == GPS_PROVIDER && best == null && NETWORK_PROVIDER in providers) {
                manager.requestLocationUpdates(NETWORK_PROVIDER, 1_000L, 0f, listener, main.looper)
            }
        } catch (_: SecurityException) {
            cancel()
            message("Allow location access to use Locate.")
        }
    }
}
