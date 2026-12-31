package dev.miao.locus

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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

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
internal fun IconAction(icon: Glyph, label: String, enabled: Boolean = true, onClick: () -> Unit) {
    Hint(label) {
        IconButton(onClick = onClick, enabled = enabled) { Symbol(icon, label, 24.dp) }
    }
}

@Composable
internal fun BoxScope.MapControls(
    remote: Boolean,
    status: String?,
    recording: Boolean,
    locating: Boolean,
    loading: Boolean,
    onHeight: (Int) -> Unit,
    onSource: () -> Unit,
    onFilter: () -> Unit,
    onLayers: () -> Unit,
    onRecord: () -> Unit,
    onLocate: () -> Unit,
    onEdit: () -> Unit,
    onMore: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val span = Modifier.widthIn(max = 440.dp).fillMaxWidth().padding(horizontal = 16.dp)
    Row(
        span.align(Alignment.TopCenter).padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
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
                    Symbol(Glyph.Down, size = 16.dp)
                }
            }
        }
        Surface(shape = CircleShape, shadowElevation = 4.dp) {
            IconAction(Glyph.Layers, "Layers", onClick = onLayers)
        }
    }
    Column(
        span
            .align(Alignment.BottomCenter)
            .onSizeChanged { onHeight(it.height) }
            .padding(bottom = 14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        if (status != null) {
            Surface(onClick = onFilter, shape = RoundedCornerShape(18.dp), shadowElevation = 3.dp) {
                Row(
                    Modifier.heightIn(min = 48.dp).padding(horizontal = 14.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Symbol(Glyph.Calendar, size = 18.dp)
                    Text(status, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
        Surface(shape = CircleShape, shadowElevation = 6.dp) {
            Box {
                Row(
                    Modifier.fillMaxWidth().padding(7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceEvenly,
                ) {
                    IconAction(Glyph.Calendar, "History filters", onClick = onFilter)
                    IconAction(Glyph.Edit, "Edit coverage", onClick = onEdit)
                    val label = if (recording) "Stop recording" else "Start recording"
                    Hint(label) {
                        FilledIconButton(
                            onClick = onRecord,
                            modifier = Modifier.size(54.dp),
                            colors =
                                IconButtonDefaults.filledIconButtonColors(
                                    containerColor =
                                        if (recording) colors.tertiary else colors.primary
                                ),
                        ) {
                            if (recording) Symbol(Glyph.Stop, label, 26.dp)
                            else {
                                val ink = LocalContentColor.current
                                Canvas(
                                    Modifier.size(26.dp).semantics { contentDescription = label }
                                ) {
                                    drawCircle(
                                        ink,
                                        radius = size.width * 0.45f,
                                        style = Stroke(2.dp.toPx()),
                                    )
                                    drawCircle(ink, radius = size.width * 0.25f)
                                }
                            }
                        }
                    }
                    if (locating) {
                        val cancel = "Cancel GPS search"
                        Hint(cancel) {
                            IconButton(onClick = onLocate) {
                                CircularProgressIndicator(
                                    Modifier.size(22.dp).semantics { contentDescription = cancel },
                                    strokeWidth = 2.dp,
                                )
                            }
                        }
                    } else IconAction(Glyph.Locate, "Locate", onClick = onLocate)
                    IconAction(Glyph.More, "More", onClick = onMore)
                }
                if (loading)
                    LinearProgressIndicator(Modifier.align(Alignment.BottomCenter).fillMaxWidth())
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
    ModalBottomSheet(
        onDismissRequest = dismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    ) {
        LazyColumn(contentPadding = PaddingValues(bottom = 18.dp)) {
            item { Box(Modifier.padding(start = 24.dp, end = 24.dp, bottom = 10.dp)) { title() } }
            body()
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
