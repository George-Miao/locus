package dev.miao.locus

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.view.View
import android.widget.Toast
import androidx.collection.MutableIntList
import androidx.collection.MutableLongIntMap
import androidx.core.graphics.ColorUtils
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan
import kotlin.math.atanh
import kotlin.math.cos
import kotlin.math.log10
import kotlin.math.pow
import kotlin.math.round
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sinh
import kotlin.math.sqrt
import org.locus.bindings.Coordinates

internal const val E7 = 1e7
private const val LIMIT = 85.0511287798066
private const val FINEST = 22
private const val TURN = 3_600_000_000L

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

    var centerY = mercator(lat)
        private set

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
        // Query half a screen ahead on each side, plus the neighbors needed at the seams.
        val grid = (zoom.roundToInt() + 8).coerceAtMost(FINEST)
        val margin = maxOf(4 * density, (world / (1 shl grid) * 2).toFloat())
        if (width + margin >= world / 4) return Viewport(emptyList(), grid)
        val x = width * 0.5f + margin
        val y = height * 0.5f + margin
        val nw = point(-x, -y)
        val se = point(width + x, height + y)
        val row = (TURN shr grid).toInt()
        val north =
            if (centerY * world <= height + margin) 900_000_000
            else (nw.latE7 + row).coerceAtMost(900_000_000)
        val south =
            if ((1 - centerY) * world <= height + margin) -900_000_000
            else (se.latE7 - row).coerceAtLeast(-900_000_000)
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

// Freeze the projection before handing work to the renderer. A world query has a
// canonical origin so it can be repeated at any longitude without another load.
internal class TrailWindow(camera: AtlasCamera, val night: Boolean, val overview: Boolean = false) {
    val area = camera.viewport()
    val global = area.vertices.isEmpty()
    val world = camera.world
    val density = camera.density
    val width = if (global) world else 2.0 * camera.width
    val height = if (global) world else 2.0 * camera.height
    val lon = if (global) 0.0 else camera.lon
    val centerY = if (global) 0.5 else camera.centerY
    private val lat = camera.lat
    private val zoom = camera.zoom

    fun wider(): TrailWindow {
        val region = AtlasCamera(density)
        region.width = (width / 2).toInt()
        region.height = (height / 2).toInt()
        region.move(lat, lon, zoom - 2)
        return TrailWindow(region, night, overview = true)
    }

    private fun contains(camera: AtlasCamera, fraction: Double): Boolean {
        if (global) return true
        val scale = world / camera.world
        return abs(wrap((camera.lon - lon) / 360)) * world + camera.width * scale / 2 <=
            width * fraction &&
            abs(camera.centerY - centerY) * world + camera.height * scale / 2 <= height * fraction
    }

    fun covers(camera: AtlasCamera) = contains(camera, 0.5)

    fun nearbyOverview(camera: AtlasCamera, dark: Boolean) =
        night == dark && camera.world / world in 2.0..6.0 && contains(camera, 0.3)

    // Start the next load halfway through the margin. During a pinch keep scaling
    // the current raster, then request the exact scale when the gesture settles.
    fun reusable(camera: AtlasCamera, dark: Boolean, settled: Boolean) =
        night == dark &&
            (zoom == camera.zoom || (!settled && abs(zoom - camera.zoom) < 0.75)) &&
            contains(camera, 0.375)

    fun bounds(camera: AtlasCamera, out: RectF) {
        val x = camera.x(lon)
        val y = camera.projectedY(centerY)
        val halfWidth = (width * camera.world / world / 2).toFloat()
        val halfHeight = (height * camera.world / world / 2).toFloat()
        out.set(x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight)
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
    IntArray(101) { color(it, 0xff69ffd0.toInt(), 0xffffcd48.toInt(), 0xffff685f.toInt()) }
        .apply { this[0] = 0xffbceaff.toInt() }
private val nighttime =
    IntArray(101) { color(it, 0xff73ffcf.toInt(), 0xffffd864.toInt(), 0xffff837e.toInt()) }
        .apply { this[0] = 0xffa3dfff.toInt() }

internal fun visitColors(night: Boolean) = if (night) nighttime else daytime

private fun Dot.tone() = count.coerceIn(0L, 100L).toInt()

// Density is an unordered set, not a track. Join only touching cells, never successive
// entries in the response. Raw fixes retain their exact positions and finest resolution.
internal class Trail(private val dots: List<Dot>, val window: TrailWindow) {
    private val xs = DoubleArray(dots.size)
    private val ys = DoubleArray(dots.size)
    private val raw = dots.firstOrNull()?.count == 0L
    private val image = if (dots.isEmpty()) null else raster()
    val empty
        get() = image == null

    private fun width(density: Float, world: Double) =
        if (raw) 2.7f * density
        else maxOf(2.4f * density, (1.06 * world / (1 shl FINEST)).toFloat())

    // Geometry and its spatial index are scratch space for the worker, never per-frame work.
    private fun raster(): Bitmap {
        val colors = visitColors(window.night)
        val offsets = IntArray(colors.size + 1)
        val positions = FloatArray(2 * dots.size)
        val slots = IntArray(dots.size)
        val links = arrayOfNulls<MutableIntList>(colors.size)
        for (dot in dots) offsets[dot.tone() + 1] += 2
        for (i in colors.indices) offsets[i + 1] += offsets[i]
        val cursor = offsets.copyOf()
        val columns = 1L shl if (raw) FINEST else window.area.zoom
        val cells = MutableLongIntMap(dots.size)
        val degree = if (raw) null else ByteArray(dots.size)

        fun join(a: Int, b: Int) {
            if (b < 0) return
            val tone = minOf(dots[a].tone(), dots[b].tone())
            val batch = links[tone] ?: MutableIntList().also { links[tone] = it }
            batch.add(slots[a])
            batch.add(slots[b])
            if (degree == null) return
            val dx = wrap((dots[b].lonE7.toDouble() - dots[a].lonE7) / TURN) * 360
            val dy = dots[b].latE7 - dots[a].latE7
            xs[a] += dx
            xs[b] -= dx
            ys[a] += dy
            ys[b] -= dy
            degree[a]++
            degree[b]++
        }

        for (i in dots.indices) {
            val dot = dots[i]
            val tone = dot.tone()
            slots[i] = cursor[tone]
            cursor[tone] += 2
            val x = ((dot.lonE7 + TURN / 2) * columns / TURN) % columns
            val y = (TURN / 4 - dot.latE7).coerceAtMost(TURN / 2 - 1) * columns / TURN
            val prior = cells.put(y * columns + x, i, -1)
            if (prior >= 0) join(prior, i)
        }
        // Visit each shared edge once. Diagonals are only needed across an empty corner.
        cells.forEach { cell, i ->
            val x = cell % columns
            val east = if (x == columns - 1) cell + 1 - columns else cell + 1
            val west = if (x == 0L) cell - 1 + columns else cell - 1
            val right = cells.getOrDefault(east, -1)
            val below = cells.getOrDefault(cell + columns, -1)
            if (right >= 0) join(i, right)
            if (below >= 0) join(i, below)
            else {
                if (right < 0) join(i, cells.getOrDefault(east + columns, -1))
                if (west !in cells) join(i, cells.getOrDefault(west + columns, -1))
            }
        }
        // A single 1:2:1 pass softens grid stairs. Pin endpoints, junctions and raw fixes.
        for (i in dots.indices) {
            val weight = if (degree != null && degree[i].toInt() == 2) 0.25 else 0.0
            xs[i] = dots[i].lonE7 / E7 + xs[i] * weight
            ys[i] = mercator((dots[i].latE7 + ys[i] * weight) / E7)
            val start = slots[i]
            positions[start] =
                (window.width / 2 + wrap((xs[i] - window.lon) / 360) * window.world).toFloat()
            positions[start + 1] =
                (window.height / 2 + (ys[i] - window.centerY) * window.world).toFloat()
        }

        // Bound texture size even on high-density foldables. Keep all projection math
        // in display pixels; the backing image may have fewer pixels than its footprint.
        val budget = if (window.overview) 1_572_864.0 else 4_194_304.0
        val scale =
            minOf(
                1.0,
                sqrt(budget / (window.width * window.height)),
                4096.0 / maxOf(window.width, window.height),
            )
        val bitmap =
            Bitmap.createBitmap(
                (window.width * scale).roundToInt().coerceAtLeast(1),
                (window.height * scale).roundToInt().coerceAtLeast(1),
                Bitmap.Config.ARGB_8888,
            )
        val canvas = Canvas(bitmap)
        canvas.scale(
            (bitmap.width / window.width).toFloat(),
            (bitmap.height / window.height).toFloat(),
        )
        val paint =
            Paint(Paint.ANTI_ALIAS_FLAG).apply {
                strokeCap = Paint.Cap.ROUND
                strokeWidth = width(window.density, window.world)
            }
        val segments = FloatArray(minOf(8192, 2 * links.maxOf { it?.size ?: 0 }))
        val world = window.world.toFloat()
        val copies = if (window.global) 1 else 0
        for (copy in -copies..copies) {
            canvas.save()
            canvas.translate(copy * world, 0f)
            for (tone in colors.indices) {
                val size = offsets[tone + 1] - offsets[tone]
                if (size == 0) continue
                paint.color = colors[tone]
                val batch = links[tone]
                if (batch != null) {
                    var used = 0
                    for (index in 0 until batch.size step 2) {
                        val a = batch[index]
                        val b = batch[index + 1]
                        val x = positions[a]
                        var end = positions[b]
                        if (abs(end - x) > world / 2) end += if (end < x) world else -world
                        segments[used++] = x
                        segments[used++] = positions[a + 1]
                        segments[used++] = end
                        segments[used++] = positions[b + 1]
                        if (used == segments.size) {
                            canvas.drawLines(segments, paint)
                            used = 0
                        }
                    }
                    if (used != 0) canvas.drawLines(segments, 0, used, paint)
                }
                // Keep isolated fixes and the higher-count end of a color transition visible.
                canvas.drawPoints(positions, offsets[tone], size, paint)
            }
            canvas.restore()
        }
        bitmap.prepareToDraw()
        return bitmap
    }

    fun draw(canvas: Canvas, camera: AtlasCamera, paint: Paint, bounds: RectF) {
        val bitmap = image ?: return
        window.bounds(camera, bounds)
        canvas.drawBitmap(bitmap, null, bounds, paint)
        if (!window.global) return
        val step = camera.world.toFloat()
        val left = bounds.left
        while (bounds.right < camera.width) {
            bounds.offset(step, 0f)
            canvas.drawBitmap(bitmap, null, bounds, paint)
        }
        bounds.offsetTo(left, bounds.top)
        while (bounds.left > 0) {
            bounds.offset(-step, 0f)
            canvas.drawBitmap(bitmap, null, bounds, paint)
        }
    }

    fun nearest(camera: AtlasCamera, lat: Double, lon: Double): Dot? {
        val y = mercator(lat)
        var best =
            (maxOf(16 * camera.density, width(camera.density, camera.world) / 2) / camera.world)
                .pow(2)
        var found: Dot? = null
        for (i in dots.indices) {
            val dx = wrap((xs[i] - lon) / 360)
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
    val marker: Coordinates?
        get() = current ?: latest

    var trail: Trail? = null
    var overview: Trail? = null
    private val ink = Paint(Paint.FILTER_BITMAP_FLAG)
    private val bounds = RectF()
    private val markerPaint = Paint(Paint.ANTI_ALIAS_FLAG)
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
        var path = visibleTrail() ?: return
        if (!path.window.global && overview != null) {
            path.window.bounds(camera, bounds)
            if (!bounds.contains(camera.x(lon), camera.y(lat))) path = overview ?: return
        }
        val dot = path.nearest(camera, lat, lon) ?: return
        val label =
            when (dot.count) {
                0L -> "Recorded position"
                1L -> "1 visit"
                else -> "${dot.count} visits"
            }
        countToast?.cancel()
        countToast = Toast.makeText(context, label, Toast.LENGTH_SHORT).also { it.show() }
    }

    private fun visibleTrail(): Trail? {
        val detail = trail ?: return null
        val region = overview ?: return detail
        return if (camera.world <= detail.window.world / 2 && region.window.covers(camera)) region
        else detail
    }

    override fun onDraw(canvas: Canvas) {
        // Google can supply daylight tiles even with the dark scheme requested.
        val fog =
            when {
                !night -> 0xe7071523.toInt()
                google -> 0xec010f20.toInt()
                else -> 0x61041525
            }
        val opacity =
            when {
                !night -> 148
                google -> 176
                else -> 214
            }
        val path = visibleTrail()
        val region = overview
        if (path == null || (path.empty && region?.empty != false)) {
            canvas.drawColor(ColorUtils.setAlphaComponent(fog, Color.alpha(fog) * opacity / 255))
        } else {
            // Composite once so overlaps don't darken and roads show through the cleared area.
            canvas.saveLayerAlpha(0f, 0f, width.toFloat(), height.toFloat(), opacity)
            canvas.drawColor(fog)
            if (region != null && path !== region && !path.window.covers(camera)) {
                // Fill only the newly exposed strip. A coarse visit must never bleed
                // through a gap in the fine coverage.
                path.window.bounds(camera, bounds)
                canvas.save()
                canvas.clipOutRect(bounds)
                region.draw(canvas, camera, ink, bounds)
                canvas.restore()
            }
            path.draw(canvas, camera, ink, bounds)
            canvas.restore()
        }
        marker?.let { point ->
            canvas.save()
            canvas.translate(camera.x(point.lonE7 / E7), camera.y(point.latE7 / E7))
            markerPaint.color = Color.WHITE
            markerPaint.shader = if (google) halo else atlasHalo
            canvas.drawCircle(0f, 0f, 9 * camera.density, markerPaint)
            markerPaint.shader = null
            canvas.drawCircle(0f, 0f, 7.5f * camera.density, markerPaint)
            markerPaint.color = 0xff217aff.toInt()
            canvas.drawCircle(0f, 0f, 6 * camera.density, markerPaint)
            canvas.restore()
        }
    }
}
