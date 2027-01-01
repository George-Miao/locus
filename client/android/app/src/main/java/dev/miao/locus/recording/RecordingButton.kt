package dev.miao.locus

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import kotlinx.coroutines.delay

internal enum class RecordingLayout {
    Bar,
    Rail,
    Settings,
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun RecordingButton(active: Boolean, layout: RecordingLayout, onHold: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val background = if (active) colors.tertiary else colors.primary
    val ink = contentColorFor(background)
    val action = if (active) "Stop recording" else "Start recording"
    val labeled = layout == RecordingLayout.Settings
    val interactions = remember { MutableInteractionSource() }
    val pressed by interactions.collectIsPressedAsState()
    var missed by remember { mutableIntStateOf(0) }
    var completed by remember(pressed) { mutableStateOf(false) }
    val holding = pressed && !completed
    val lifted = holding || missed != 0

    // Follow the system hold duration, independently of the animator speed setting.
    val timeout = LocalViewConfiguration.current.longPressTimeoutMillis
    if (holding) {
        val view = LocalView.current
        LaunchedEffect(view, timeout) { view.vibrateForHold(timeout) }
    }
    val progress =
        produceState(0f, holding, lifted, timeout) {
            if (!holding && lifted) return@produceState // Keep the partial ring during the shake.
            value = 0f
            if (!holding) return@produceState
            missed = 0
            val start = withFrameMillis { it }
            while (value < 1f) {
                withFrameMillis { value = ((it - start) / timeout.toFloat()).coerceAtMost(1f) }
            }
        }
    val shake = remember { Animatable(0f) }
    LaunchedEffect(missed, holding) {
        shake.snapTo(0f)
        if (missed == 0 || holding) return@LaunchedEffect
        if (!labeled && progress.value < 0.15f) delay(180) // Let a tap reveal the prompt first.
        shake.animateTo(
            0f,
            keyframes {
                durationMillis = 250
                -8f at 35
                8f at 95
                -6f at 150
                4f at 205
            },
        )
        missed = 0
    }
    val scale by
        animateFloatAsState(
            targetValue = if (!lifted) 1f else if (labeled) 1.035f else 1.15f,
            animationSpec = spring(dampingRatio = 0.56f, stiffness = 600f),
            label = "Recording button lift",
        )
    Box {
        Row(
            modifier =
                Modifier.then(
                        if (labeled) Modifier.fillMaxWidth().heightIn(min = 52.dp)
                        else Modifier.size(54.dp)
                    )
                    .semantics { contentDescription = action }
                    .graphicsLayer {
                        scaleX = scale
                        scaleY = scale
                        if (labeled) translationX = shake.value.dp.toPx()
                    }
                    .clip(CircleShape)
                    .background(background)
                    .drawBehind {
                        if (labeled && progress.value > 0f) {
                            drawRect(
                                ink.copy(alpha = 0.22f),
                                size = Size(size.width * progress.value, size.height),
                            )
                        }
                    }
                    .combinedClickable(
                        interactionSource = interactions,
                        indication = ripple(),
                        hapticFeedbackEnabled = false,
                        role = Role.Button,
                        onClickLabel = "Show hint",
                        onClick = { missed++ },
                        onLongClickLabel = action,
                        onLongClick = {
                            missed = 0
                            completed = true
                            onHold()
                        },
                    ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RecordingIcon(active, ink, background, labeled)
            if (labeled) {
                Spacer(Modifier.width(6.dp))
                Text(
                    "Hold",
                    color = ink,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
        if (labeled) return@Box

        // The next press lands outside the balloon. Only the gesture should dismiss it.
        val visible = remember { MutableTransitionState(false) }
        visible.targetState = lifted
        if (visible.currentState || !visible.isIdle) {
            val anchor =
                if (layout == RecordingLayout.Rail) TooltipAnchorPosition.Start
                else TooltipAnchorPosition.Above
            Popup(
                popupPositionProvider =
                    TooltipDefaults.rememberTooltipPositionProvider(anchor, 18.dp),
                properties = PopupProperties(dismissOnClickOutside = false),
            ) {
                AnimatedVisibility(
                    visibleState = visible,
                    enter = fadeIn(tween(90)) + scaleIn(tween(130), initialScale = 0.72f),
                    exit = fadeOut(tween(90)) + scaleOut(tween(90), targetScale = 0.8f),
                ) {
                    HoldPrompt(background, ink, progress, shake.asState())
                }
            }
        }
    }
}

@Composable
private fun HoldPrompt(background: Color, ink: Color, progress: State<Float>, shake: State<Float>) {
    val style = MaterialTheme.typography.titleLarge
    val diameter = with(LocalDensity.current) { maxOf(88.dp, style.fontSize.toDp() * 4) }
    Surface(
        modifier =
            Modifier.padding(horizontal = 18.dp, vertical = 10.dp).size(diameter).graphicsLayer {
                translationX = shake.value.dp.toPx()
                rotationZ = shake.value * 0.55f
            },
        color = background,
        contentColor = ink,
        shape = CircleShape,
        shadowElevation = 8.dp,
    ) {
        Box(contentAlignment = Alignment.Center) {
            CircularProgressIndicator(
                progress = { progress.value },
                modifier = Modifier.matchParentSize().padding(5.dp),
                color = ink,
                trackColor = ink.copy(alpha = 0.23f),
                strokeWidth = 5.dp,
            )
            Text("Hold", style = style, fontWeight = FontWeight.ExtraBold)
        }
    }
}

@Composable
private fun RecordingIcon(active: Boolean, ink: Color, background: Color, labeled: Boolean) {
    Canvas(Modifier.size(if (labeled) 24.dp else 32.dp)) {
        val radius = size.minDimension * 0.36f
        val stroke = radius * 0.19f
        drawCircle(ink, radius, style = Stroke(stroke))
        drawCircle(ink, radius * 0.56f)
        if (active) {
            val slash = Offset(radius * 0.83f, radius * 0.83f)
            drawLine(background, center - slash, center + slash, stroke * 2.6f, StrokeCap.Round)
            drawLine(ink, center - slash, center + slash, stroke, StrokeCap.Round)
        }
    }
}
