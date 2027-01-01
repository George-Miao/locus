package dev.miao.locus

import android.location.GnssStatus
import android.location.Location
import android.location.LocationManager
import androidx.test.filters.SdkSuppress
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.locus.bindings.Coordinates

class LocationTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    private fun fix(seconds: Long, meters: Float, longitude: Double) =
        Location(LocationManager.GPS_PROVIDER).apply {
            elapsedRealtimeNanos = seconds * 1_000_000_000L
            latitude = 35.65
            this.longitude = longitude
            accuracy = meters
        }

    @Test
    fun countryFollowsTheFixAcrossBordersIslandsAndEnclaves() {
        val countries = Countries(instrumentation.targetContext.assets)
        assertEquals("US", countries.at(37.422, -122.084))
        assertEquals("JP", countries.at(35.681, 139.767))
        assertEquals("ZA", countries.at(-29.12, 26.22))
        assertEquals("LS", countries.at(-29.5, 28.2))
        assertNull(countries.at(0.0, -140.0))
    }

    @Test
    fun locateReusesTheDisplayedPointWhenProvidersGoQuiet() {
        instrumentation.runOnMainSync {
            val canvas = AtlasCanvas(instrumentation.targetContext, AtlasCamera(1f))
            val centers = mutableListOf<Coordinates>()
            val focus = LocationFocus(canvas) { centers.add(it) }
            val recorded = Coordinates(356500000, 1400000000)
            canvas.latest = recorded
            focus.locate(null)
            assertEquals(recorded, centers.single())
            assertFalse(focus.searching)

            val fuzzy = fix(10, 450f, 140.035)
            focus.update(fuzzy)
            centers.clear()
            focus.locate(null)
            assertEquals(fuzzy.coordinates(), centers.single())
            assertFalse(focus.searching)
        }
    }

    @Test
    fun approximateEstimateCentersImmediatelyAndAPanStopsLateRecentering() {
        instrumentation.runOnMainSync {
            val canvas = AtlasCanvas(instrumentation.targetContext, AtlasCamera(1f))
            val centers = mutableListOf<Coordinates>()
            val focus = LocationFocus(canvas) { centers.add(it) }
            val fuzzy = fix(60, 600f, 140.035).apply { provider = LocationManager.NETWORK_PROVIDER }
            val old = fix(10, 3f, 138.0)
            focus.locate(fuzzy)
            assertFalse(focus.searching)
            assertEquals(fuzzy.coordinates(), centers.single())
            focus.update(old)
            assertEquals(fuzzy.coordinates(), canvas.current)
            focus.gesture()
            val precise = fix(62, 5f, 140.038)
            focus.update(precise)
            assertEquals(precise.coordinates(), canvas.current)
            assertEquals(fuzzy.coordinates(), centers.single())
        }
    }

    @Test
    fun onlyAnEmptyMapWaitsAndACoarseFirstFixEndsTheWait() {
        instrumentation.runOnMainSync {
            val canvas = AtlasCanvas(instrumentation.targetContext, AtlasCamera(1f))
            val centers = mutableListOf<Coordinates>()
            val focus = LocationFocus(canvas) { centers.add(it) }
            focus.locate(null)
            assertTrue(focus.searching)
            val fuzzy = fix(10, 750f, 140.04)
            focus.update(fuzzy)
            assertFalse(focus.searching)
            assertEquals(fuzzy.coordinates(), centers.single())
            val better = fix(12, 6f, 140.038)
            focus.update(better)
            assertEquals(better.coordinates(), centers.last())
            focus.update(fix(13, 800f, 140.05))
            assertEquals(better.coordinates(), canvas.current)
        }
    }

    @Test
    @SdkSuppress(minSdkVersion = 30)
    fun barsRequireUsableSatelliteSignalsAndDropWhenReceptionIsLost() {
        fun satellites(vararg levels: Float): GnssStatus {
            val builder = GnssStatus.Builder()
            levels.forEachIndexed { i, cn0 ->
                builder.addSatellite(
                    GnssStatus.CONSTELLATION_GPS,
                    i + 1,
                    cn0,
                    40f,
                    90f,
                    true,
                    true,
                    false,
                    false,
                    0f,
                    false,
                    0f,
                )
            }
            return builder.build()
        }
        val signal = GpsSignal()
        signal.onSatelliteStatusChanged(satellites(41f, 44f, 14f, 40f, 46f))
        assertEquals(4, signal.bars)
        signal.onSatelliteStatusChanged(satellites(43f, 37f, 30f, 19f))
        assertEquals(3, signal.bars)
        signal.onSatelliteStatusChanged(satellites(23f, 27f, 15f))
        assertEquals(2, signal.bars)
        signal.onSatelliteStatusChanged(satellites())
        assertEquals(0, signal.bars)
        signal.onSatelliteStatusChanged(satellites(16f, 8f))
        assertEquals(1, signal.bars)
        signal.onStopped()
        assertEquals(0, signal.bars)
    }
}
