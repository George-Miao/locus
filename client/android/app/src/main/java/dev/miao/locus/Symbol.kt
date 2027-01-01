package dev.miao.locus

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

internal enum class Glyph(path: String, strokeWidth: Float = 1.9f) {
    Down("M6 9L12 15L18 9"),
    Check("M4 12L9 17L20 6", 2.4f),
    Close("M5 5L19 19 M5 19L19 5"),
    Info("M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M12 11V17 M12 7V7.2"),
    Cloud("M7 19H17A5 5 0 1 0 17 9A7 7 0 0 0 3.5 10.5A4.7 4.7 0 0 0 7 19Z"),
    Sync("M20 4V10H14 M4 20V14H10 M20 10A8.3 8.3 0 0 0 5 7 M4 14A8.3 8.3 0 0 0 19 17"),
    SignIn("M14 3H20V21H14 M3 12H15 M10 7L15 12L10 17"),
    SignOut("M10 3H4V21H10 M9 12H21 M16 7L21 12L16 17"),
    Import("M12 3V15 M7 10L12 15L17 10 M3 15V19Q3 21 5 21H19Q21 21 21 19V15"),
    Export("M12 15V3 M7 8L12 3L17 8 M3 15V19Q3 21 5 21H19Q21 21 21 19V15"),
    Backup("M3 4H21V9H3Z M5 9V20H19V9 M10 13H14"),
    Restore("M3 4V10H9 M3 10A9 9 0 1 1 5 18 M12 7V12L16 14"),
    Terrain("M2 19L8 7L11 12L15 4L22 19Z M5.5 12L8 13L10 11 M12.5 9L15 10L17 8"),
    Road("M8 3L3 21 M16 3L21 21 M12 3V6 M12 10V13 M12 18V21"),
    Map("M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21Z M9 3V18 M15 6V21"),
    Path(
        "M8 5H16A3.5 3.5 0 0 1 16 12H8A3.5 3.5 0 0 0 8 19H16 M8 5A2.5 2.5 0 1 1 3 5A2.5 2.5 0 1 1 8 5 M21 19A2.5 2.5 0 1 1 16 19A2.5 2.5 0 1 1 21 19"
    ),
    Density(
        "M10 7A3 3 0 1 1 4 7A3 3 0 1 1 10 7 M21 14A5 5 0 1 1 11 14A5 5 0 1 1 21 14 M7 18A2 2 0 1 1 3 18A2 2 0 1 1 7 18"
    ),
    Brush("M9 12L18 3Q20 1 22 4L13 15 M9 12Q5 12 5 16Q5 19 2 20Q12 23 13 15Z"),
    Erase("M10 20H7L2 15L14 3L22 11L13 20H10 M6 11L14 19 M13 20H22"),
    Line("M7 17L17 7 M8 19A3 3 0 1 1 2 19A3 3 0 1 1 8 19 M22 5A3 3 0 1 1 16 5A3 3 0 1 1 22 5"),
    Lasso(
        "M6 16C-1 12 2 4 12 4C25 4 25 17 12 17H10 M10 17A2.5 2.5 0 1 1 5 17A2.5 2.5 0 1 1 10 17 M8 19Q9 22 13 21"
    ),
    Move("M12 2V22 M8 6L12 2L16 6 M8 18L12 22L16 18 M2 12H22 M6 8L2 12L6 16 M18 8L22 12L18 16"),
    Shield("M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6Z M8 12L11 15L16 9"),
    Layers("M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17"),
    Filter("M3 4H21L14 12V18L10 20V12Z"),
    Globe(
        "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M2 12H22 M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z"
    ),
    Settings(
        "M10 2H14L14.6 4.6L17 6L19.6 5.2L21.6 8.7L19.6 10.6V13.4L21.6 15.3L19.6 18.8L17 18L14.6 19.4L14 22H10L9.4 19.4L7 18L4.4 18.8L2.4 15.3L4.4 13.4V10.6L2.4 8.7L4.4 5.2L7 6L9.4 4.6Z M15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12"
    ),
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

    val vector by lazy {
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
}

@Composable
internal fun Symbol(icon: Glyph, description: String? = null, size: Dp = 22.dp) {
    Icon(icon.vector, contentDescription = description, modifier = Modifier.size(size))
}

@Composable
internal fun LocusLogo(height: Dp) {
    Icon(
        painterResource(R.drawable.locus_wordmark),
        contentDescription = "Locus",
        modifier = Modifier.size(width = height * (182f / 46f), height = height),
        tint = MaterialTheme.colorScheme.primary,
    )
}
