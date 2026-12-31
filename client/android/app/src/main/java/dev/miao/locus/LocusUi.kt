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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
internal fun BoxScope.MapControls(
    remote: Boolean,
    status: String,
    recording: Boolean,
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
    val span = Modifier.widthIn(max = 540.dp).fillMaxWidth().padding(horizontal = 16.dp)
    Row(
        span.align(Alignment.TopCenter).padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Surface(onClick = onSource, shape = RoundedCornerShape(20.dp), shadowElevation = 4.dp) {
            Row(
                Modifier.padding(horizontal = 14.dp, vertical = 9.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(9.dp),
            ) {
                TrailMark()
                Column {
                    Text(
                        "Locus",
                        fontSize = 18.sp,
                        lineHeight = 21.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.5).sp,
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp),
                    ) {
                        Text(
                            if (remote) "Account" else "Device",
                            style = MaterialTheme.typography.labelMedium,
                            color = colors.onSurfaceVariant,
                        )
                        Symbol(Glyph.Down, size = 14.dp)
                    }
                }
            }
        }
        Spacer(Modifier.weight(1f))
        Surface(onClick = onLayers, shape = CircleShape, shadowElevation = 4.dp) {
            Box(Modifier.size(52.dp), contentAlignment = Alignment.Center) {
                Symbol(Glyph.Layers, "Layers", 24.dp)
            }
        }
    }
    Column(
        span
            .align(Alignment.BottomCenter)
            .onSizeChanged { onHeight(it.height) }
            .padding(bottom = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Surface(
                onClick = onFilter,
                modifier = Modifier.weight(1f, fill = false),
                shape = RoundedCornerShape(18.dp),
                shadowElevation = 3.dp,
            ) {
                Row(
                    Modifier.heightIn(min = 48.dp).padding(horizontal = 15.dp, vertical = 5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(9.dp),
                ) {
                    Symbol(Glyph.Calendar, size = 19.dp)
                    Text(
                        status,
                        modifier = Modifier.weight(1f, fill = false),
                        style = MaterialTheme.typography.labelLarge,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Symbol(Glyph.Down, size = 16.dp)
                }
            }
            Spacer(Modifier.width(10.dp))
            Surface(onClick = onLocate, shape = CircleShape, shadowElevation = 4.dp) {
                Box(Modifier.size(52.dp), contentAlignment = Alignment.Center) {
                    Symbol(Glyph.Locate, "Locate", 24.dp)
                }
            }
        }
        Surface(shape = RoundedCornerShape(28.dp), shadowElevation = 7.dp) {
            Row(
                Modifier.fillMaxWidth().padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Button(
                    onClick = onRecord,
                    modifier = Modifier.weight(1.55f).heightIn(min = 54.dp),
                    shape = RoundedCornerShape(21.dp),
                    contentPadding = PaddingValues(horizontal = 8.dp),
                    colors =
                        if (recording)
                            ButtonDefaults.buttonColors(
                                containerColor = colors.tertiary,
                                contentColor = colors.onTertiary,
                            )
                        else ButtonDefaults.buttonColors(),
                ) {
                    val ink = LocalContentColor.current
                    Canvas(Modifier.size(21.dp)) {
                        drawCircle(ink, radius = size.width * 0.44f, style = Stroke(2.dp.toPx()))
                        drawCircle(ink, radius = size.width * 0.24f)
                    }
                    Spacer(Modifier.width(8.dp))
                    Text(if (recording) "Recording" else "Record", fontWeight = FontWeight.SemiBold)
                }
                DockAction(Glyph.Edit, "Edit", onEdit)
                VerticalDivider(Modifier.height(24.dp))
                DockAction(Glyph.More, "More", onMore)
            }
        }
    }
}

@Composable
private fun RowScope.DockAction(icon: Glyph, label: String, onClick: () -> Unit) {
    TextButton(
        onClick = onClick,
        modifier = Modifier.weight(1f),
        contentPadding = PaddingValues(4.dp),
        colors =
            ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.onSurface),
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Symbol(icon)
            Text(label, style = MaterialTheme.typography.labelMedium)
        }
    }
}

internal class MenuItem(val icon: Glyph, val label: String, val action: () -> Unit)

@Composable
internal fun MenuSheet(entries: List<MenuItem>, dismiss: () -> Unit) {
    Sheet("Locus", dismiss) {
        item { AppearancePicker() }
        items(entries) { item ->
            val destructive = item.icon == Glyph.Trash
            if (destructive)
                HorizontalDivider(Modifier.padding(horizontal = 24.dp, vertical = 6.dp))
            SheetRow(item.label, item.icon, destructive) {
                dismiss()
                item.action()
            }
        }
    }
}

@Composable
internal fun ActionSheet(
    title: String,
    items: List<Pair<String, () -> Unit>>,
    onDismiss: () -> Unit,
    subtitle: @Composable (() -> Unit)? = null,
) {
    Sheet(title, onDismiss) {
        if (subtitle != null)
            item { Box(Modifier.padding(horizontal = 24.dp, vertical = 12.dp)) { subtitle() } }
        items(items) { (label, action) ->
            SheetRow(label) {
                onDismiss()
                action()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Sheet(title: String, dismiss: () -> Unit, body: LazyListScope.() -> Unit) {
    ModalBottomSheet(
        onDismissRequest = dismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    ) {
        LazyColumn(contentPadding = PaddingValues(bottom = 18.dp)) {
            item {
                Text(
                    title,
                    modifier = Modifier.padding(start = 24.dp, end = 24.dp, bottom = 8.dp),
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = (-0.5).sp,
                )
            }
            body()
        }
    }
}

@Composable
private fun SheetRow(
    label: String,
    icon: Glyph? = null,
    destructive: Boolean = false,
    action: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.fillMaxWidth()
            .clickable(onClick = action)
            .heightIn(min = 56.dp)
            .padding(horizontal = 22.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (icon != null)
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = if (destructive) colors.errorContainer else colors.surfaceContainerLow,
                contentColor = if (destructive) colors.onErrorContainer else colors.primary,
            ) {
                Box(Modifier.size(38.dp), contentAlignment = Alignment.Center) {
                    Symbol(icon, size = 20.dp)
                }
            }
        Text(
            label,
            modifier = Modifier.weight(1f),
            style = MaterialTheme.typography.bodyLarge,
            fontWeight = FontWeight.Medium,
            color = if (destructive) colors.error else colors.onSurface,
        )
        Icon(Glyph.Next.vector, null, Modifier.size(17.dp), tint = colors.outline)
    }
}
