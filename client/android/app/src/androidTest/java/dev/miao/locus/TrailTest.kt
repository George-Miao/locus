package dev.miao.locus

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import androidx.test.platform.app.InstrumentationRegistry
import java.util.UUID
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
            overlay.trail = Trail(points, TrailWindow(camera, night))
            overlay.draw(Canvas(image))
        }
        return image
    }

    @Test
    fun offscreenFixIsAlreadyVisibleDuringAPanAcrossTheDateLine() {
        val context = instrumentation.targetContext
        val profile = UUID.randomUUID().toString()
        val camera = AtlasCamera(1f)
        camera.width = 320
        camera.height = 192
        camera.move(35.65, 179.999, 15.0)
        val frame = TrailWindow(camera, false)
        val point = camera.point(400f, 120f)
        assertTrue(point.lonE7 < 0)
        val path =
            try {
                val db = History.db(context, profile)
                History.apply(db, edit("paint", listOf(Shape(listOf(point), 0.0, false))))
                val query = frame.area.query(null, false).toString()
                Trail(dots(History.local(db, query)), frame)
            } finally {
                History.remove(context, profile)
            }

        // Move before another query can return. The next window should already be
        // requested, but the first one must still cover both the point and its hit target.
        val next = camera.point(280f, 120f)
        camera.move(next.latE7 / E7, next.lonE7 / E7, camera.zoom)
        assertTrue(frame.covers(camera))
        assertTrue(!frame.reusable(camera, false, false))
        val map = Bitmap.createBitmap(320, 192, Bitmap.Config.ARGB_8888)
        map.eraseColor(Color.WHITE)
        instrumentation.runOnMainSync {
            val overlay = AtlasCanvas(context, camera)
            overlay.layout(0, 0, 320, 192)
            overlay.trail = path
            overlay.draw(Canvas(map))
        }
        assertTrue(Color.green(map.getPixel(280, 96)) > 200)
        assertEquals(1L, path.nearest(camera, point.latE7 / E7, point.lonE7 / E7)?.count)
    }

    @Test
    fun zoomingOutUsesSurroundingHistoryUntilNewDetailArrives() {
        val camera = AtlasCamera(1f)
        camera.width = 320
        camera.height = 192
        camera.move(0.0, 0.0, 16.0)
        val frame = TrailWindow(camera, false)
        val overview = frame.wider()
        val center = Dot(0, 0, 1)
        val outside = camera.point(640f, 96f)
        val distant = Dot(outside.latE7, outside.lonE7, 1)
        val detail = Trail(listOf(center), frame)
        val regional = Trail(listOf(center, distant), overview)
        val map = Bitmap.createBitmap(320, 192, Bitmap.Config.ARGB_8888)
        instrumentation.runOnMainSync {
            val overlay = AtlasCanvas(instrumentation.targetContext, camera)
            overlay.layout(0, 0, 320, 192)
            overlay.trail = detail
            overlay.overview = regional
            val pan = camera.point(550f, 96f)
            camera.move(0.0, pan.lonE7 / E7, 16.0)
            map.eraseColor(Color.WHITE)
            overlay.draw(Canvas(map))
            assertTrue(Color.green(map.getPixel(250, 96)) > 200)
            camera.move(0.0, 0.0, 14.0)
            map.eraseColor(Color.WHITE)
            overlay.draw(Canvas(map))
            assertTrue(Color.green(map.getPixel(280, 96)) > 200)
            assertEquals(map.getPixel(20, 96), map.getPixel(200, 96))

            // A pinch reversal must immediately reuse the fine layer, not stretch the overview.
            camera.move(0.0, 0.0, 16.0)
            map.eraseColor(Color.WHITE)
            overlay.draw(Canvas(map))
            assertTrue(Color.green(map.getPixel(160, 96)) > 200)
            assertEquals(map.getPixel(20, 96), map.getPixel(164, 96))
        }
    }

    @Test
    fun worldLayerWrapsOnBothSidesAfterAFullTurn() {
        val camera = AtlasCamera(1f)
        camera.width = 800
        camera.height = 192
        camera.move(0.0, 0.0, 0.0)
        val frame = TrailWindow(camera, false)
        val trail = Trail(listOf(Dot(0, 0, 1)), frame)
        val image = Bitmap.createBitmap(800, 192, Bitmap.Config.ARGB_8888)
        image.eraseColor(Color.WHITE)
        camera.move(0.0, 360.0, 0.0)
        instrumentation.runOnMainSync {
            val overlay = AtlasCanvas(instrumentation.targetContext, camera)
            overlay.layout(0, 0, 800, 192)
            overlay.trail = trail
            overlay.draw(Canvas(image))
        }
        for (x in listOf(144, 400, 656)) {
            assertTrue(Color.green(image.getPixel(x, 96)) > 200)
            assertEquals(image.getPixel(50, 96), image.getPixel(x + 10, 96))
        }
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
