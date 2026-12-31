package dev.miao.locus

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

internal enum class Glyph(path: String, strokeWidth: Float = 1.9f) {
    Down("M6 9L12 15L18 9"),
    Next("M9 6L15 12L9 18"),
    Layers("M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17"),
    Calendar(
        "M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5Z M8 3V7 M16 3V7 M3 10H21 M8 14H9 M13 14H16 M8 17H9"
    ),
    Locate(
        "M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z M12 1V4 M12 20V23 M1 12H4 M20 12H23 M14.5 12A2.5 2.5 0 1 1 9.5 12A2.5 2.5 0 1 1 14.5 12Z"
    ),
    Edit("M4 15L16 3Q17 2 18 3L21 6Q22 7 21 8L9 20L3 21Z M14 5L19 10 M14 21H21"),
    More("M4 12H4.3 M11.8 12H12.1 M19.6 12H19.9", 3.8f),
    System("M7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20V4Q5 2 7 2Z M10 18.5H14"),
    Sun(
        "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12Z M12 1V3 M12 21V23 M1 12H3 M21 12H23 M4 4L5.5 5.5 M18.5 18.5L20 20 M4 20L5.5 18.5 M18.5 5.5L20 4"
    ),
    Moon("M21 14A9.3 9.3 0 0 1 10 3A9.3 9.3 0 1 0 21 14Z"),
    Tune(
        "M3 7H6 M12 7H21 M12 7A3 3 0 1 1 6 7A3 3 0 1 1 12 7Z M3 17H12 M18 17H21 M18 17A3 3 0 1 1 12 17A3 3 0 1 1 18 17Z"
    ),
    Undo("M9 5L3 11L9 17 M3 11H14Q21 11 21 19"),
    Files("M3 7V5Q3 3 5 3H10L13 6H19Q21 6 21 8V18Q21 20 19 20H5Q3 20 3 18Z M3 10H21"),
    Account("M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7Z M4 21V19Q4 14 12 14Q20 14 20 19V21"),
    Trash("M3 6H21 M9 6V3H15V6 M5 6L6 20Q6 21 8 21H16Q18 21 18 20L19 6 M10 10V17 M14 10V17");

    val vector =
        ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f)
            .addPath(
                pathData = addPathNodes(path),
                stroke = SolidColor(Color.Black),
                strokeLineWidth = strokeWidth,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
            .build()
}

@Composable
internal fun Symbol(icon: Glyph, description: String? = null, size: Dp = 22.dp) {
    Icon(icon.vector, contentDescription = description, modifier = Modifier.size(size))
}

@Composable
internal fun TrailMark() {
    val ink = MaterialTheme.colorScheme.primary
    Canvas(Modifier.size(28.dp)) {
        val u = size.width / 28f
        drawCircle(ink, 3.7f * u, Offset(4 * u, 21 * u))
        drawCircle(ink, 2.8f * u, Offset(9 * u, 12 * u))
        drawCircle(ink, 2.8f * u, Offset(17 * u, 16 * u))
        drawCircle(Color(0xFFFF9754), 4 * u, Offset(23 * u, 6 * u))
    }
}
