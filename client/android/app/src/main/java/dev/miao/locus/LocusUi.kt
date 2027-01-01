package dev.miao.locus

import android.view.Gravity
import android.view.WindowManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun Hint(label: String, content: @Composable () -> Unit) {
    TooltipBox(
        positionProvider =
            TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Above),
        tooltip = { PlainTooltip { Text(label) } },
        state = rememberTooltipState(),
        content = content,
    )
}

@Composable
internal fun IconAction(
    icon: Glyph,
    label: String,
    enabled: Boolean = true,
    activeState: String? = null,
    onClick: () -> Unit,
) {
    Hint(if (activeState == null) label else "$label · $activeState") {
        IconButton(
            onClick = onClick,
            enabled = enabled,
            modifier =
                Modifier.semantics { if (activeState != null) stateDescription = activeState },
            colors =
                if (activeState == null) IconButtonDefaults.iconButtonColors()
                else IconButtonDefaults.filledTonalIconButtonColors(),
        ) {
            Symbol(icon, label, 24.dp)
        }
    }
}

@Composable
private fun LocateButton(searching: Boolean, onClick: () -> Unit) {
    if (!searching) {
        IconAction(Glyph.Locate, "Locate", onClick = onClick)
        return
    }
    val label = "Cancel location search"
    Hint(label) {
        IconButton(onClick = onClick) {
            CircularProgressIndicator(
                Modifier.size(22.dp).semantics { contentDescription = label },
                strokeWidth = 2.dp,
            )
        }
    }
}

@Composable
private fun GpsStatus(bars: Int, country: String?) {
    val signal = if (bars == 0) "GPS signal unavailable" else "GPS signal: $bars of 4"
    val colors = MaterialTheme.colorScheme
    val active = if (bars <= 2) colors.tertiary else colors.primary
    val inactive = colors.onSurface.copy(alpha = 0.26f)
    Surface(shape = CircleShape, shadowElevation = 3.dp) {
        Row(
            Modifier.height(34.dp).padding(horizontal = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(9.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Canvas(Modifier.size(18.dp, 16.dp).semantics { contentDescription = signal }) {
                val step = size.width / 4
                val stroke = step * 0.68f
                val bottom = size.height - stroke / 2
                repeat(4) { index ->
                    val x = step * (index + 0.5f)
                    val height = (size.height - stroke) * (index + 1) / 4
                    drawLine(
                        if (index < bars) active else inactive,
                        Offset(x, bottom),
                        Offset(x, bottom - height),
                        strokeWidth = stroke,
                        cap = StrokeCap.Round,
                    )
                }
            }
            if (country == null) Symbol(Glyph.Globe, "Country unknown", 18.dp)
            else {
                val flag =
                    remember(country) {
                        buildString {
                            for (letter in country) appendCodePoint(0x1F1E6 + (letter - 'A'))
                        }
                    }
                Text(
                    flag,
                    Modifier.clearAndSetSemantics {
                        contentDescription =
                            Locale.Builder().setRegion(country).build().displayCountry
                    },
                    fontSize = with(LocalDensity.current) { 20.dp.toSp() },
                )
            }
        }
    }
}

// Use the current window, not the device type: folding and split screen can change both axes.
@Composable
private fun sideControls(): Boolean {
    val size = LocalWindowInfo.current.containerSize
    return with(LocalDensity.current) {
        size.width.toDp() >= 600.dp && size.height.toDp() >= 480.dp
    }
}

@Composable
internal fun BoxScope.MapControls(
    remote: Boolean,
    status: String?,
    raw: Boolean,
    filtered: Boolean,
    recording: Boolean,
    locating: Boolean,
    gpsBars: Int,
    country: String?,
    loading: Boolean,
    onInsets: (IntSize) -> Unit,
    onSource: () -> Unit,
    onFilter: () -> Unit,
    onLayers: () -> Unit,
    onRecord: () -> Unit,
    onLocate: () -> Unit,
    onEdit: () -> Unit,
    onMore: () -> Unit,
) {
    val rail = sideControls()
    val edge = if (rail) 20.dp else 16.dp
    val top = if (rail) 20.dp else 12.dp
    val sourceStatus: @Composable () -> Unit = {
        if (status != null) {
            Surface(shape = RoundedCornerShape(18.dp), shadowElevation = 3.dp) {
                Row(
                    Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Symbol(if (remote) Glyph.Cloud else Glyph.Info, size = 18.dp)
                    Text(status, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
    Column(
        Modifier.align(Alignment.TopStart).padding(start = edge, top = top),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        val source = if (remote) "Account snapshot" else "This device"
        Hint(source) {
            Surface(onClick = onSource, shape = CircleShape, shadowElevation = 4.dp) {
                Row(
                    Modifier.height(48.dp).padding(start = 17.dp, end = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    LocusLogo(18.dp)
                    VerticalDivider(Modifier.padding(horizontal = 11.dp).height(18.dp))
                    Symbol(if (remote) Glyph.Cloud else Glyph.System, source, 18.dp)
                    if (loading && rail)
                        CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                    else Symbol(Glyph.Down, size = 16.dp)
                }
            }
        }
        GpsStatus(gpsBars, country)
        if (rail) sourceStatus()
    }
    Surface(
        modifier =
            Modifier.align(Alignment.TopEnd)
                .padding(end = if (rail) edge + 10.dp else edge, top = top),
        shape = CircleShape,
        shadowElevation = 4.dp,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            IconAction(
                Glyph.Layers,
                "Layers",
                activeState = if (raw) "Raw fixes" else null,
                onClick = onLayers,
            )
            HorizontalDivider(Modifier.width(24.dp))
            IconAction(
                Glyph.Filter,
                "Filter",
                activeState = if (filtered) "Date range" else null,
                onClick = onFilter,
            )
        }
    }
    val actions: @Composable () -> Unit = {
        IconAction(Glyph.Edit, "Edit coverage", onClick = onEdit)
        RecordingButton(
            recording,
            if (rail) RecordingLayout.Rail else RecordingLayout.Bar,
            onRecord,
        )
        LocateButton(locating, onLocate)
        IconAction(Glyph.More, "More", onClick = onMore)
    }
    if (rail) {
        Surface(
            modifier =
                Modifier.align(Alignment.BottomEnd)
                    .onSizeChanged { onInsets(IntSize(it.width, 0)) }
                    .padding(end = edge, bottom = edge),
            shape = CircleShape,
            shadowElevation = 6.dp,
        ) {
            Column(
                Modifier.padding(7.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                actions()
            }
        }
    } else {
        Column(
            Modifier.align(Alignment.BottomCenter)
                .widthIn(max = 352.dp)
                .fillMaxWidth()
                .onSizeChanged { onInsets(IntSize(0, it.height)) }
                .padding(start = edge, end = edge, bottom = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            sourceStatus()
            Surface(shape = CircleShape, shadowElevation = 6.dp) {
                Box {
                    Row(
                        Modifier.fillMaxWidth().padding(7.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceEvenly,
                    ) {
                        actions()
                    }
                    if (loading)
                        LinearProgressIndicator(
                            Modifier.align(Alignment.BottomCenter).fillMaxWidth()
                        )
                }
            }
        }
    }
}

internal class MenuItem(
    val icon: Glyph,
    val label: String,
    val detail: String? = null,
    val selected: Boolean = false,
    val action: () -> Unit,
) {
    val destructive
        get() = icon == Glyph.Trash
}

@Composable
internal fun MenuSheet(entries: List<MenuItem>, dismiss: () -> Unit) {
    Sheet(
        dismiss,
        title = {
            Row(
                Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                LocusLogo(23.dp)
                AppearancePicker()
            }
        },
    ) {
        items(entries.chunked(3)) { row ->
            Row(
                Modifier.fillMaxWidth()
                    .padding(horizontal = 18.dp, vertical = 5.dp)
                    .height(IntrinsicSize.Min),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                for (item in row) {
                    val colors = MaterialTheme.colorScheme
                    Surface(
                        onClick = {
                            dismiss()
                            item.action()
                        },
                        modifier = Modifier.weight(1f).fillMaxHeight(),
                        color = colors.surfaceContainerLow,
                        contentColor = if (item.destructive) colors.error else colors.primary,
                        shape = RoundedCornerShape(20.dp),
                    ) {
                        Column(
                            Modifier.padding(horizontal = 4.dp, vertical = 16.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(9.dp),
                        ) {
                            Symbol(item.icon, size = 25.dp)
                            Text(
                                item.label,
                                style = MaterialTheme.typography.labelLarge,
                                color = if (item.destructive) colors.error else colors.onSurface,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun ActionSheet(
    title: String,
    items: List<MenuItem>,
    onDismiss: () -> Unit,
    subtitle: @Composable (() -> Unit)? = null,
) {
    Sheet(
        onDismiss,
        title = {
            Text(
                title,
                Modifier.semantics { heading() },
                style = MaterialTheme.typography.headlineSmall,
            )
        },
    ) {
        if (subtitle != null)
            item {
                Column(
                    Modifier.padding(horizontal = 24.dp, vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    subtitle()
                }
            }
        items(items) { item ->
            SheetRow(item) {
                onDismiss()
                item.action()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Sheet(
    dismiss: () -> Unit,
    title: @Composable () -> Unit,
    body: LazyListScope.() -> Unit,
) {
    val side = sideControls()
    val entries: @Composable () -> Unit = {
        LazyColumn(
            contentPadding = PaddingValues(top = if (side) 22.dp else 0.dp, bottom = 18.dp)
        ) {
            item { Box(Modifier.padding(start = 24.dp, end = 24.dp, bottom = 10.dp)) { title() } }
            body()
        }
    }
    if (side) {
        val width =
            with(LocalDensity.current) {
                (LocalWindowInfo.current.containerSize.width / 2).coerceIn(
                    340.dp.roundToPx(),
                    424.dp.roundToPx(),
                )
            }
        Dialog(
            onDismissRequest = dismiss,
            properties = DialogProperties(usePlatformDefaultWidth = false),
        ) {
            val window = (LocalView.current.parent as DialogWindowProvider).window
            LaunchedEffect(window, width) {
                window.setGravity(Gravity.END or Gravity.CENTER_VERTICAL)
                window.setLayout(width, WindowManager.LayoutParams.WRAP_CONTENT)
                window.setDimAmount(0.32f)
            }
            Surface(
                modifier = Modifier.padding(16.dp).fillMaxWidth(),
                shape = MaterialTheme.shapes.extraLarge,
                content = entries,
            )
        }
    } else {
        ModalBottomSheet(
            onDismissRequest = dismiss,
            containerColor = MaterialTheme.colorScheme.surface,
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        ) {
            entries()
        }
    }
}

@Composable
private fun SheetRow(item: MenuItem, action: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.fillMaxWidth()
            .clickable(onClick = action)
            .heightIn(min = 56.dp)
            .padding(horizontal = 22.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Surface(
            shape = RoundedCornerShape(13.dp),
            color =
                when {
                    item.destructive -> colors.errorContainer
                    item.selected -> colors.primary
                    else -> colors.surfaceContainerLow
                },
            contentColor =
                when {
                    item.destructive -> colors.onErrorContainer
                    item.selected -> colors.onPrimary
                    else -> colors.primary
                },
        ) {
            Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { Symbol(item.icon) }
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
            Text(
                item.label,
                style = MaterialTheme.typography.titleMedium,
                color = if (item.destructive) colors.error else colors.onSurface,
                fontWeight = if (item.selected) FontWeight.Bold else FontWeight.Medium,
            )
            item.detail?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.onSurfaceVariant,
                )
            }
        }
        if (item.selected)
            Icon(Glyph.Check.vector, "Selected", Modifier.size(20.dp), tint = colors.primary)
    }
}
