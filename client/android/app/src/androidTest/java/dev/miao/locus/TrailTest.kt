package dev.miao.locus

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import androidx.test.platform.app.InstrumentationRegistry
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TrailTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    private fun render(
        points: List<Dot>,
        latitude: Double = 0.0,
        longitude: Double = 0.0,
        night: Boolean = false,
        zoom: Double = 18.0,
    ): Bitmap {
        val image = Bitmap.createBitmap(160, 96, Bitmap.Config.ARGB_8888)
        image.eraseColor(if (night) Color.rgb(32, 61, 61) else Color.WHITE)
        instrumentation.runOnMainSync {
            val camera = AtlasCamera(1f)
            camera.width = image.width
            camera.height = image.height
            camera.move(latitude, longitude, zoom)
            val overlay = AtlasCanvas(instrumentation.targetContext, camera)
            overlay.layout(0, 0, image.width, image.height)
            overlay.night = night
            overlay.trail = Trail(points, camera.viewport().zoom)
            overlay.draw(Canvas(image))
        }
        return image
    }

    @Test
    fun diagonalNeighborsJoinButShuffledAndMissingCellsStaySeparate() {
        // At zoom 18 the equatorial centers lie 16 pixels apart on each axis.
        val points = listOf(Dot(429, -429, 1), Dot(-429, 3004, 100), Dot(-429, 429, 1))
        for (night in listOf(false, true)) {
            val map = render(points, night = night)
            val fog = map.getPixel(20, 20)
            assertTrue(Color.green(fog) < if (night) 61 else 160)
            for (x in 72..88) assertTrue(Color.green(map.getPixel(x, x - 32)) > 200)
            assertEquals(fog, map.getPixel(112, 56))
            val frequent = map.getPixel(136, 56)
            assertTrue(Color.red(frequent) > Color.green(frequent))
        }
    }

    @Test
    fun aDateLineJoinNeverSpansTheMiddleOfTheWorld() {
        val points = listOf(Dot(429, 1_799_999_571, 0), Dot(-429, -1_799_999_571, 0))
        val crossing = render(points, longitude = 180.0)
        assertTrue(Color.blue(crossing.getPixel(80, 48)) > 210)
        val opposite = render(points)
        assertEquals(opposite.getPixel(0, 0), opposite.getPixel(80, 48))
    }

    @Test
    fun regionalCellsRemainConnectedAtHighLatitude() {
        val cell = 360.0 / (1 shl 19)
        val row = (78.0 / cell).toInt()
        val route = (-3..3).map { Dot(((row + it + 0.5) * cell * E7).roundToInt(), 0, 1) }
        val image = render(route, latitude = row * cell, zoom = 11.0)
        for (y in 38..58) assertTrue(Color.green(image.getPixel(80, y)) > 200)
    }
}
