package dev.miao.locus

import android.content.Context
import android.graphics.Color.TRANSPARENT
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.DialogWindowProvider
import androidx.core.view.WindowCompat

private val bright =
    lightColorScheme(
        primary = Color(0xFF006C58),
        onPrimary = Color.White,
        primaryContainer = Color(0xFFB6F4DD),
        onPrimaryContainer = Color(0xFF003E31),
        secondary = Color(0xFF46645C),
        onSecondary = Color.White,
        secondaryContainer = Color(0xFFDCEEE7),
        onSecondaryContainer = Color(0xFF183D34),
        tertiary = Color(0xFFA9461F),
        onTertiary = Color.White,
        background = Color(0xFFF2F6F4),
        onBackground = Color(0xFF132922),
        surface = Color(0xFFFCFFFD),
        onSurface = Color(0xFF132922),
        onSurfaceVariant = Color(0xFF4D635D),
        surfaceVariant = Color(0xFFE2EDE8),
        surfaceContainerLowest = Color.White,
        surfaceContainerLow = Color(0xFFF1F6F3),
        surfaceContainer = Color(0xFFEAF2EE),
        surfaceContainerHigh = Color(0xFFE5EFEB),
        surfaceContainerHighest = Color(0xFFDAE8E2),
        outline = Color(0xFF71837C),
        outlineVariant = Color(0xFFC8D9D2),
        surfaceTint = Color(0xFF006C58),
    )

private val dark =
    darkColorScheme(
        primary = Color(0xFF84E5C1),
        onPrimary = Color(0xFF053A30),
        primaryContainer = Color(0xFF174D40),
        onPrimaryContainer = Color(0xFFC9FBE6),
        secondary = Color(0xFFAED0C4),
        onSecondary = Color(0xFF153D33),
        secondaryContainer = Color(0xFF2A443F),
        onSecondaryContainer = Color(0xFFE0F7EB),
        tertiary = Color(0xFFFFB599),
        onTertiary = Color(0xFF562006),
        background = Color(0xFF0C1517),
        onBackground = Color(0xFFE7F2EF),
        surface = Color(0xFF162325),
        onSurface = Color(0xFFF0F6F3),
        onSurfaceVariant = Color(0xFFAABEB9),
        surfaceVariant = Color(0xFF324240),
        surfaceContainerLowest = Color(0xFF091212),
        surfaceContainerLow = Color(0xFF1F3031),
        surfaceContainer = Color(0xFF233536),
        surfaceContainerHigh = Color(0xFF2A3C3C),
        surfaceContainerHighest = Color(0xFF344745),
        outline = Color(0xFF89A39A),
        outlineVariant = Color(0xFF374E4C),
        surfaceTint = Color(0xFF84E5C1),
    )

private val type =
    Typography(
        headlineSmall =
            TextStyle(
                fontSize = 25.sp,
                lineHeight = 32.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = (-0.6).sp,
            ),
        titleLarge =
            TextStyle(
                fontSize = 20.sp,
                lineHeight = 26.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.3).sp,
            ),
        titleMedium =
            TextStyle(fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.SemiBold),
        labelLarge =
            TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
        bodySmall = TextStyle(fontSize = 13.sp, lineHeight = 18.sp),
    )

private enum class Mode(val label: String, val icon: Glyph) {
    System("System", Glyph.System),
    Bright("Bright", Glyph.Sun),
    Dark("Dark", Glyph.Moon),
}

private class Appearance(context: Context) {
    private val prefs = context.getSharedPreferences("appearance", Context.MODE_PRIVATE)
    var mode by mutableStateOf(Mode.valueOf(prefs.getString("mode", null) ?: Mode.System.name))
        private set

    fun select(value: Mode) {
        mode = value
        prefs.edit().putString("mode", value.name).apply()
    }
}

private val LocalAppearance = staticCompositionLocalOf<Appearance> { error("Missing LocusTheme") }
internal val LocalDark = compositionLocalOf { false }

@Composable
internal fun ComponentActivity.LocusTheme(
    darkBackdrop: Boolean = false,
    content: @Composable () -> Unit,
) {
    val appearance = remember { Appearance(applicationContext) }
    val night =
        when (appearance.mode) {
            Mode.System -> isSystemInDarkTheme()
            Mode.Dark -> true
            Mode.Bright -> false
        }
    LaunchedEffect(night, darkBackdrop) {
        val bars =
            if (night || darkBackdrop) SystemBarStyle.dark(TRANSPARENT)
            else SystemBarStyle.light(TRANSPARENT, TRANSPARENT)
        enableEdgeToEdge(statusBarStyle = bars, navigationBarStyle = bars)
    }
    CompositionLocalProvider(LocalAppearance provides appearance, LocalDark provides night) {
        MaterialTheme(
            colorScheme = if (night) dark else bright,
            typography = type,
            content = content,
        )
    }
}

@Composable
internal fun AppearancePicker() {
    // Material initializes the sheet's separate window only when the sheet opens.
    val window = (LocalView.current.parent as DialogWindowProvider).window
    val night = LocalDark.current
    LaunchedEffect(window, night) {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !night
            isAppearanceLightNavigationBars = !night
        }
    }
    val appearance = LocalAppearance.current
    val colors = MaterialTheme.colorScheme
    Surface(color = colors.surfaceContainer, shape = RoundedCornerShape(24.dp)) {
        Row(Modifier.selectableGroup()) {
            for (mode in Mode.entries) {
                val selected = appearance.mode == mode
                Hint(mode.label) {
                    Surface(
                        color = if (selected) colors.primary else Color.Transparent,
                        contentColor = if (selected) colors.onPrimary else colors.onSurfaceVariant,
                        shape = RoundedCornerShape(24.dp),
                        modifier =
                            Modifier.clip(RoundedCornerShape(24.dp)).selectable(
                                selected,
                                role = Role.RadioButton,
                            ) {
                                appearance.select(mode)
                            },
                    ) {
                        Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
                            Symbol(mode.icon, mode.label, 20.dp)
                        }
                    }
                }
            }
        }
    }
}
