package dev.miao.locus

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.locus.bindings.Coordinates

private enum class Tool(val label: String, val icon: Glyph) {
    BRUSH("Brush", Glyph.Brush),
    SEGMENT("Line", Glyph.Line),
    LASSO("Fill", Glyph.Lasso),
    MOVE("Move", Glyph.Move),
}

internal class MapEditor(
    context: Context,
    private val camera: AtlasCamera,
    private val scope: CoroutineScope,
    private val kind: String,
    private val preview: (List<Shape>) -> List<Coordinates>,
    private val finish: (List<Shape>?) -> Unit,
) : View(context) {
    private val shapes = mutableStateListOf<Shape>()
    private var cells: List<Coordinates> = emptyList()
    private var task: Job? = null
    private val worker = Dispatchers.Default.limitedParallelism(1)
    private var tool by mutableStateOf(Tool.BRUSH)
    private val title =
        when (kind) {
            "paint" -> "Paint"
            "erase" -> "Erase"
            else -> "Delete"
        }
    private val minMeters = if (kind == "delete") 1 else 0
    private var meters by mutableIntStateOf(15)
    private var ready by mutableStateOf(false)
    private var summary by mutableStateOf("")
    private var pending by mutableStateOf(false)
    private var invalidFill by mutableStateOf(false)
    private val points = ArrayList<Coordinates>()
    private val paint =
        Paint(Paint.ANTI_ALIAS_FLAG).also {
            it.strokeCap = Paint.Cap.ROUND
            it.strokeJoin = Paint.Join.ROUND
        }
    private val path = Path()
    private var abandoned = false

    @Composable
    fun Toolbar() {
        val message =
            when {
                invalidFill -> "Trace at least three points"
                tool == Tool.SEGMENT && pending -> "Tap the endpoint"
                summary.isNotBlank() -> summary
                tool == Tool.SEGMENT -> "Tap two points"
                tool == Tool.BRUSH -> "Tap or drag"
                tool == Tool.LASSO -> "Trace an area"
                else -> "Pan or zoom"
            }
        val colors = MaterialTheme.colorScheme
        val color =
            when (kind) {
                "paint" -> colors.primary
                "erase" -> colors.tertiary
                else -> colors.error
            }
        SideEffect {
            if (paint.color != color.toArgb()) {
                paint.color = color.toArgb()
                invalidate()
            }
        }
        Surface {
            BoxWithConstraints(
                Modifier.fillMaxWidth()
                    .windowInsetsPadding(
                        WindowInsets.safeDrawing.only(
                            WindowInsetsSides.Horizontal + WindowInsetsSides.Bottom
                        )
                    )
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                contentAlignment = Alignment.Center,
            ) {
                val columns = if (maxWidth >= 624.dp) 2 else 1
                Column(Modifier.widthIn(max = 864.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(title, style = MaterialTheme.typography.titleLarge, color = color)
                        Spacer(Modifier.width(12.dp))
                        Text(
                            message,
                            Modifier.weight(1f),
                            style = MaterialTheme.typography.bodySmall,
                            color = if (invalidFill) colors.error else colors.onSurfaceVariant,
                        )
                        IconAction(Glyph.Undo, "Undo", enabled = shapes.isNotEmpty() || pending) {
                            if (pending) reset()
                            else {
                                shapes.removeAt(shapes.lastIndex)
                                compute()
                            }
                        }
                    }
                    val adjustable = tool == Tool.BRUSH || tool == Tool.SEGMENT
                    FlowRow(
                        Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(24.dp),
                        maxItemsInEachRow = columns,
                    ) {
                        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                if (adjustable) "$meters m" else "",
                                modifier = Modifier.width(64.dp),
                                fontFamily = FontFamily.Monospace,
                                style = MaterialTheme.typography.labelLarge,
                            )
                            Slider(
                                value = meters.toFloat(),
                                onValueChange = {
                                    meters = it.roundToInt()
                                    invalidate()
                                },
                                modifier =
                                    Modifier.weight(1f).semantics {
                                        contentDescription = "Width in meters"
                                    },
                                enabled = adjustable,
                                valueRange = minMeters.toFloat()..200f,
                                steps = 199 - minMeters,
                                colors =
                                    SliderDefaults.colors(
                                        activeTrackColor = color,
                                        thumbColor = color,
                                        activeTickColor = Color.Transparent,
                                        inactiveTickColor = Color.Transparent,
                                        disabledActiveTickColor = Color.Transparent,
                                        disabledInactiveTickColor = Color.Transparent,
                                    ),
                            )
                        }
                        Row(
                            Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            IconAction(Glyph.Close, "Cancel") { finish(null) }
                            for (mode in Tool.entries) {
                                Hint(mode.label) {
                                    IconToggleButton(
                                        checked = tool == mode,
                                        onCheckedChange = {
                                            reset()
                                            tool = mode
                                        },
                                        colors =
                                            IconButtonDefaults.filledIconToggleButtonColors(
                                                containerColor = Color.Transparent,
                                                contentColor = colors.onSurfaceVariant,
                                                checkedContainerColor = color,
                                                checkedContentColor = contentColorFor(color),
                                            ),
                                    ) {
                                        Symbol(mode.icon, mode.label)
                                    }
                                }
                            }
                            val label = if (kind == "delete") "Review deletion" else "Save"
                            Hint(label) {
                                FilledIconButton(
                                    onClick = { finish(shapes.toList()) },
                                    enabled = ready && !pending,
                                    colors =
                                        IconButtonDefaults.filledIconButtonColors(
                                            containerColor = color,
                                            contentColor = contentColorFor(color),
                                        ),
                                ) {
                                    Symbol(Glyph.Check, label)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun compute() {
        task?.cancel()
        cells = emptyList()
        ready = false
        invalidFill = false
        summary = if (shapes.isEmpty()) "" else "Preparing preview…"
        invalidate()
        if (shapes.isEmpty()) return
        val snapshot = shapes.toList()
        task = scope.launch {
            try {
                cells = withContext(worker) { preview(snapshot) }
                ready = cells.isNotEmpty()
                summary =
                    when {
                        !ready -> "No cells selected. Undo and try a wider stroke."
                        kind == "delete" -> "${snapshot.size} shapes · exact area, not cells"
                        else -> "${snapshot.size} strokes · ${cells.size} cells"
                    }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                summary = "${e.message ?: "Preview unavailable"} · Undo to adjust"
            }
            invalidate()
        }
    }

    fun close() {
        task?.cancel()
    }

    private fun reset() {
        points.clear()
        pending = false
        invalidFill = false
        invalidate()
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (tool == Tool.MOVE) return false
        when (event.actionMasked) {
            MotionEvent.ACTION_CANCEL,
            MotionEvent.ACTION_POINTER_DOWN -> {
                abandoned = true
                reset()
            }
            MotionEvent.ACTION_DOWN -> {
                abandoned = false
                if (tool != Tool.SEGMENT) append(event.x, event.y)
            }
            MotionEvent.ACTION_MOVE ->
                if (!abandoned && tool != Tool.SEGMENT) {
                    for (i in 0 until event.historySize) append(
                        event.getHistoricalX(i),
                        event.getHistoricalY(i),
                    )
                    append(event.x, event.y)
                }
            MotionEvent.ACTION_UP ->
                if (!abandoned) {
                    append(event.x, event.y)
                    if (tool == Tool.SEGMENT && points.size < 2) return true
                    if (tool == Tool.LASSO && points.size < 3) {
                        reset()
                        invalidFill = true
                    } else {
                        val fill = tool == Tool.LASSO
                        shapes.add(
                            Shape(points.toList(), if (fill) 0.0 else meters.toDouble(), fill)
                        )
                        reset()
                        compute()
                    }
                }
        }
        return true
    }

    private fun append(x: Float, y: Float) {
        val point = camera.point(x, y)
        if (point != points.lastOrNull()) points.add(point)
        if (points.size == 1) pending = true
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        if (kind == "delete") {
            for (shape in shapes) drawShape(canvas, shape.points, shape.fill, shape.widthM)
        } else {
            paint.style = Paint.Style.FILL
            paint.alpha = 150
            val half = maxOf(0.65f, (camera.world / (2 * (1 shl 22))).toFloat())
            val delta = 180.0 / (1 shl 22)
            for (point in cells) {
                val x = camera.x(point.lonE7 / E7)
                if (x < -half || x > width + half) continue
                val lat = point.latE7 / E7
                val top = camera.y(lat + delta)
                val bottom = maxOf(camera.y(lat - delta), top + 1.3f)
                if (bottom >= 0 && top < height)
                    canvas.drawRect(x - half, top, x + half, bottom, paint)
            }
            if (!ready)
                for (shape in shapes) drawShape(canvas, shape.points, shape.fill, shape.widthM)
        }
        if (pending) drawShape(canvas, points, tool == Tool.LASSO, meters.toDouble())
    }

    private fun drawShape(
        canvas: Canvas,
        vertices: List<Coordinates>,
        fill: Boolean,
        meters: Double,
    ) {
        paint.style = if (fill) Paint.Style.FILL_AND_STROKE else Paint.Style.STROKE
        paint.strokeWidth = if (fill) camera.density else maxOf(1f, camera.pixels(meters))
        paint.alpha = if (fill) 100 else 165
        path.rewind()
        var previous = 0f
        val world = camera.world.toFloat()
        for ((index, vertex) in vertices.withIndex()) {
            var x = camera.x(vertex.lonE7 / E7)
            val y = camera.y(vertex.latE7 / E7)
            if (index == 0) {
                path.moveTo(x, y)
                if (vertices.size == 1) {
                    paint.style = Paint.Style.FILL
                    canvas.drawCircle(
                        x,
                        y,
                        maxOf(paint.strokeWidth / 2, 3 * camera.density),
                        paint,
                    )
                    return
                }
            } else {
                if (abs(x - previous) > world / 2) x += if (x < previous) world else -world
                path.lineTo(x, y)
            }
            previous = x
        }
        if (fill) path.close()
        canvas.drawPath(path, paint)
    }
}
