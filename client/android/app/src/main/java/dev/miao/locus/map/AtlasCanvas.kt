package dev.miao.locus

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.view.View
import android.widget.Toast
import kotlin.math.PI
import kotlin.math.atan
import kotlin.math.atanh
import kotlin.math.cos
import kotlin.math.log10
import kotlin.math.pow
import kotlin.math.round
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sinh
import org.locus.bindings.Coordinates

internal const val E7 = 1e7
private const val LIMIT = 85.0511287798066

private fun mercator(lat: Double) =
    0.5 - atanh(sin(Math.toRadians(lat.coerceIn(-LIMIT, LIMIT)))) / (2 * PI)

private fun wrap(turns: Double) = turns - round(turns)

// North-up, no tilt. Both SDKs share this camera in Google (256 dp) zoom units.
internal class AtlasCamera(val density: Float) {
    var lat = 25.0
        private set

    var lon = 12.0
        private set

    var zoom = 2.1
        private set

    var width = 0
    var height = 0
    var world = 256 * density * 2.0.pow(zoom)
        private set

    private var centerY = mercator(lat)

    fun move(latitude: Double, longitude: Double, level: Double) {
        lat = latitude
        lon = longitude
        zoom = level
        centerY = mercator(lat)
        world = 256 * density * 2.0.pow(zoom)
    }

    fun x(longitude: Double) = (width * 0.5 + wrap((longitude - lon) / 360) * world).toFloat()

    fun y(latitude: Double) = projectedY(mercator(latitude))

    fun projectedY(value: Double) = (height * 0.5 + (value - centerY) * world).toFloat()

    fun pixels(meters: Double) =
        (meters * world / (40_075_016.686 * cos(Math.toRadians(lat)))).toFloat()

    fun point(x: Float, y: Float): Coordinates {
        val longitude = wrap(lon / 360 + (x - width * 0.5) / world) * 360
        val v = (centerY + (y - height * 0.5) / world).coerceIn(0.0, 1.0)
        val latitude = Math.toDegrees(atan(sinh(PI * (1 - 2 * v))))
        return Coordinates((latitude * E7).roundToInt(), (longitude * E7).roundToInt())
    }

    fun viewport(): Viewport {
        // A grid cell covers roughly 2 dp until we switch to actual positions at street level.
        val grid = (zoom.roundToInt() + 7).coerceIn(0, 22)
        val margin = 4 * density
        if (width + 2 * margin >= world / 2) return Viewport(emptyList(), grid)
        val nw = point(-margin, -margin)
        val se = point(width + margin, height + margin)
        val north = if (centerY * world <= height / 2 + margin) 900_000_000 else nw.latE7
        val south = if ((1 - centerY) * world <= height / 2 + margin) -900_000_000 else se.latE7
        return Viewport(
            listOf(
                Coordinates(north, nw.lonE7),
                Coordinates(north, se.lonE7),
                Coordinates(south, se.lonE7),
                Coordinates(south, nw.lonE7),
            ),
            grid,
        )
    }
}

private fun color(count: Int, mint: Int, gold: Int, coral: Int): Int {
    val t = log10(count.coerceAtLeast(1).toDouble())
    val from = if (t < 1) mint else gold
    val to = if (t < 1) gold else coral
    val fraction = if (t < 1) t else t - 1
    fun channel(shift: Int): Int {
        val a = (from shr shift) and 255
        val b = (to shr shift) and 255
        return (a + (b - a) * fraction).roundToInt()
    }
    return Color.rgb(channel(16), channel(8), channel(0))
}

private val daytime =
    IntArray(101) { color(it, 0xff00775e.toInt(), 0xffa35c00.toInt(), 0xffc33046.toInt()) }
private val nighttime =
    IntArray(101) { color(it, 0xff94f5ce.toInt(), 0xffffcc66.toInt(), 0xffff8187.toInt()) }

internal fun visitColors(night: Boolean) = if (night) nighttime else daytime

private fun Dot.tone() = count.coerceIn(0L, 100L).toInt()

// Project latitude once off the UI thread. Batch round points of the same color into
// one draw call; higher counts win overlaps. Never clamp the count used for hit testing.
internal class Trail(private val dots: List<Dot>) {
    private val ys = DoubleArray(dots.size) { mercator(dots[it].latE7 / E7) }
    private val offsets = IntArray(daytime.size + 1)
    private val positions = FloatArray(2 * dots.size)
    private val cursor = IntArray(daytime.size)

    init {
        for (dot in dots) offsets[dot.tone() + 1] += 2
        for (i in cursor.indices) offsets[i + 1] += offsets[i]
    }

    fun project(camera: AtlasCamera) {
        offsets.copyInto(cursor, endIndex = cursor.size)
        for (i in dots.indices) {
            val dot = dots[i]
            val tone = dot.tone()
            val start = cursor[tone]
            positions[start] = camera.x(dot.lonE7 / E7)
            positions[start + 1] = camera.projectedY(ys[i])
            cursor[tone] += 2
        }
    }

    fun draw(canvas: Canvas, paint: Paint, colors: IntArray) {
        for (tone in colors.indices) {
            val size = offsets[tone + 1] - offsets[tone]
            if (size == 0) continue
            paint.color = colors[tone]
            canvas.drawPoints(positions, offsets[tone], size, paint)
        }
    }

    fun nearest(camera: AtlasCamera, lat: Double, lon: Double): Dot? {
        val y = mercator(lat)
        var best = (16 * camera.density / camera.world).pow(2)
        var found: Dot? = null
        for (i in dots.indices) {
            val dx = wrap((dots[i].lonE7 / E7 - lon) / 360)
            val dy = ys[i] - y
            val distance = dx * dx + dy * dy
            if (distance < best || (distance == best && dots[i].count > (found?.count ?: -1))) {
                best = distance
                found = dots[i]
            }
        }
        return found
    }
}

internal class AtlasCanvas(context: Context, val camera: AtlasCamera) : View(context) {
    var google = false
    var night = false
    var latest: Coordinates? = null
    var current: Coordinates? = null
    var trail: Trail? = null
    private val dots = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeCap = Paint.Cap.ROUND }
    private val marker = Paint(Paint.ANTI_ALIAS_FLAG)
    private val halo =
        RadialGradient(
            0f,
            0f,
            9 * camera.density,
            intArrayOf(0xbe9cceff.toInt(), 0x009cceff),
            floatArrayOf(2f / 3f, 1f),
            Shader.TileMode.CLAMP,
        )
    private val atlasHalo =
        RadialGradient(
            0f,
            0f,
            9 * camera.density,
            intArrayOf(0xb3395d72.toInt(), 0x00395d72),
            floatArrayOf(0.66f, 1f),
            Shader.TileMode.CLAMP,
        )
    private var countToast: Toast? = null

    fun tap(lat: Double, lon: Double) {
        val dot = trail?.nearest(camera, lat, lon) ?: return
        val label =
            when (dot.count) {
                0L -> "Recorded position"
                1L -> "1 visit"
                else -> "${dot.count} visits"
            }
        countToast?.cancel()
        countToast = Toast.makeText(context, label, Toast.LENGTH_SHORT).also { it.show() }
    }

    private fun radius(): Float {
        if (google) {
            val z = camera.zoom.roundToInt().coerceIn(2, 21)
            return (0.75f + 0.15f * (z - 9).coerceIn(0, 8)) * 2.0.pow(camera.zoom - z).toFloat()
        }
        val z = (camera.zoom - 1).toFloat().coerceIn(1f, 19f)
        return when {
            z < 8 -> 0.7f + (z - 1) * 0.1f / 7
            z < 14 -> 0.8f + (z - 8) * 0.35f / 6
            else -> 1.15f + (z - 14) * 0.45f / 5
        }
    }

    override fun onDraw(canvas: Canvas) {
        if (google) canvas.drawColor(if (night) 0x54102227 else 0x42f1f8f3)
        dots.strokeWidth = 2 * camera.density * radius()
        trail?.project(camera)
        val copies = ((width + 18 * camera.density) / camera.world / 2).roundToInt()
        for (copy in -copies..copies) {
            canvas.save()
            canvas.translate((copy * camera.world).toFloat(), 0f)
            trail?.draw(canvas, dots, visitColors(night))
            canvas.restore()
        }
        (current ?: latest)?.let { point ->
            canvas.save()
            canvas.translate(camera.x(point.lonE7 / E7), camera.y(point.latE7 / E7))
            marker.color = Color.WHITE
            marker.shader = if (google) halo else atlasHalo
            canvas.drawCircle(0f, 0f, 9 * camera.density, marker)
            marker.shader = null
            marker.color = if (google) 0xff4291ff.toInt() else 0xff366c91.toInt()
            canvas.drawCircle(0f, 0f, 6 * camera.density, marker)
            canvas.restore()
        }
    }
}
