package dev.miao.locus

import kotlin.math.abs
import org.locus.bindings.Coordinates
import org.locus.bindings.Fix

private const val TURN = 3_600_000_000L
private const val POINTS = 4096
private const val CELLS = 65_536

internal class ImportSink(
    private val track: (List<Fix>, Boolean) -> Unit,
    private val coverage: (List<Shape>) -> Unit,
) {
    private var emitted = false
    private var startsTrack = true
    private var fixes = ArrayList<Fix>()
    private var path = ArrayList<Coordinates>()
    private var shapes = ArrayList<Shape>()
    private var points = 0
    private var cells = 0

    fun dated(fix: Fix) {
        endPath()
        fixes.add(fix)
        if (fixes.size == POINTS) flushTrack()
    }

    fun undated(point: Coordinates) {
        flushTrack()
        startsTrack = true
        val previous = path.lastOrNull()
        if (previous == null) {
            append(point, 1)
            return
        }
        if (previous == point) return

        // A sparse LineString can cross more cells in a single edge than an
        // entire edit may contain. Count grid crossings conservatively (one
        // finest cell spans 858.3 E7 units) and split along the short arc.
        val dx = wrap(point.lonE7.toLong() - previous.lonE7)
        val dy = point.latE7.toLong() - previous.latE7
        val cost = ((abs(dx) + abs(dy)) / 858).toInt() + 3
        val parts = cost / (CELLS / 2) + 1
        for (i in 1 until parts) {
            append(
                Coordinates(
                    (previous.latE7 + dy * i / parts).toInt(),
                    wrap(previous.lonE7 + dx * i / parts).toInt(),
                ),
                cost / parts + 4,
            )
        }
        append(point, if (parts == 1) cost else cost / parts + 4)
    }

    private fun wrap(delta: Long) = Math.floorMod(delta + TURN / 2, TURN) - TURN / 2

    private fun append(point: Coordinates, cost: Int) {
        if (points == POINTS || cells + cost > CELLS) {
            val join = path.lastOrNull()
            endPath()
            flushCoverage()
            // Repeating a vertex only for a split stroke preserves the edge;
            // never duplicate raw fixes across batches.
            if (join != null) {
                path.add(join)
                points++
                cells++
            }
        }
        path.add(point)
        points++
        cells += cost
    }

    fun bitmapRun(first: Coordinates, last: Coordinates, length: Int) {
        if (points + 2 > POINTS || cells + length > CELLS) flushCoverage()
        val run = if (length == 1) listOf(first) else listOf(first, last)
        shapes.add(Shape(run, 0.0, false))
        points += run.size
        cells += length
    }

    fun boundary() {
        flushTrack()
        startsTrack = true
        endPath()
    }

    private fun endPath() {
        if (path.isEmpty()) return
        shapes.add(Shape(path, 0.0, false))
        path = ArrayList()
    }

    private fun flushTrack() {
        if (fixes.isEmpty()) return
        track(fixes, startsTrack)
        emitted = true
        startsTrack = false
        fixes = ArrayList()
    }

    private fun flushCoverage() {
        if (shapes.isEmpty()) return
        coverage(shapes)
        emitted = true
        shapes = ArrayList()
        points = 0
        cells = 0
    }

    fun finish() {
        boundary()
        flushCoverage()
        require(emitted) { "No GPX, KML or Fog of World locations found" }
    }
}
