package dev.miao.locus

import android.location.Location
import android.location.LocationManager
import kotlin.math.roundToInt
import kotlin.math.roundToLong
import org.locus.bindings.Coordinates
import org.locus.bindings.Fix
import org.locus.bindings.Provider

private fun Float.milli(): UInt? =
    if (isFinite() && this >= 0 && this * 1000.0 <= UInt.MAX_VALUE.toDouble()) {
        (this * 1000.0).roundToLong().toUInt()
    } else null

internal fun Location.coordinates() =
    Coordinates((latitude * 1e7).roundToInt(), (longitude * 1e7).roundToInt())

internal fun Location.fix(): Fix =
    Fix(
        point = coordinates(),
        timeMs = time,
        provider =
            when (provider) {
                LocationManager.GPS_PROVIDER -> Provider.GPS
                LocationManager.FUSED_PROVIDER -> Provider.FUSED
                LocationManager.NETWORK_PROVIDER -> Provider.NETWORK
                else -> Provider.UNKNOWN
            },
        altitudeMm =
            if (hasAltitude() && altitude.isFinite()) (altitude * 1000).roundToInt() else null,
        speedMmS = if (hasSpeed()) speed.milli() else null,
        bearingMdeg = if (hasBearing()) bearing.milli()?.rem(360_000u) else null,
        horizontalMm = if (hasAccuracy()) accuracy.milli() else null,
        verticalMm = if (hasVerticalAccuracy()) verticalAccuracyMeters.milli() else null,
        speedAccuracyMmS = if (hasSpeedAccuracy()) speedAccuracyMetersPerSecond.milli() else null,
        bearingAccuracyMdeg = if (hasBearingAccuracy()) bearingAccuracyDegrees.milli() else null,
    )

internal class Sampling(
    private val thresholdMs: Long,
    private val stationaryMs: Long,
    private val eco: Boolean,
) {
    var lowBattery = false
    var stationary = false
        private set

    val intervalMs: Long
        get() =
            when {
                stationary -> stationaryMs
                lowBattery || eco -> 5_000L
                else -> 1_000L
            }

    private var moving = false
    private var anchor: Location? = null
    private var lastMs = 0L

    fun reset() {
        stationary = false
        anchor = null
    }

    // A motion transition can veto stillness, but even STILL needs good location evidence.
    fun activity(inMotion: Boolean) {
        moving = inMotion
        if (moving) reset()
    }

    fun observe(location: Location) {
        val ms = location.elapsedRealtimeNanos / 1_000_000
        if (ms - lastMs > maxOf(15_000L, 3 * intervalMs)) reset()
        lastMs = ms
        if (
            moving ||
                !location.hasAccuracy() ||
                location.accuracy !in 0f..20f ||
                (location.hasSpeed() && location.speed >= 0.8f)
        ) {
            reset()
            return
        }

        // Compare against the first fix, not just the previous one: slow drift can be a walk.
        val first = anchor
        if (
            first == null ||
                first.distanceTo(location) > maxOf(10f, first.accuracy + location.accuracy)
        ) {
            anchor = location
            stationary = false
        } else if (ms - first.elapsedRealtimeNanos / 1_000_000 >= thresholdMs) {
            stationary = true
        }
    }
}
