package dev.miao.locus

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

internal sealed interface Panel {
    class Menu(val entries: List<MenuItem>) : Panel

    class Actions(
        val title: String,
        val items: List<MenuItem>,
        val detail: String? = null,
        val error: String? = null,
    ) : Panel

    class Confirmation(
        val title: String,
        val message: String,
        val positive: String,
        val action: () -> Unit,
    ) : Panel

    class Server(val address: String, val connect: (String) -> Unit) : Panel

    class SyncSettings(
        val wifi: Boolean,
        val charging: Boolean,
        val minutes: Long,
        val save: (Boolean, Boolean, Long) -> Unit,
    ) : Panel

    class Dates(val select: (Period) -> Unit) : Panel
}

@Composable
internal fun PanelContent(panel: Panel, dismiss: () -> Unit) {
    key(panel) {
        when (panel) {
            is Panel.Menu -> MenuSheet(panel.entries, dismiss)
            is Panel.Actions ->
                ActionSheet(
                    panel.title,
                    panel.items,
                    dismiss,
                    subtitle =
                        if (panel.detail == null && panel.error == null) null
                        else {
                            {
                                panel.detail?.let {
                                    Text(
                                        it,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                panel.error?.let {
                                    Text(
                                        it,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.error,
                                    )
                                }
                            }
                        },
                )
            is Panel.Confirmation ->
                AlertDialog(
                    onDismissRequest = dismiss,
                    title = { Text(panel.title) },
                    text = {
                        Text(
                            panel.message,
                            Modifier.verticalScroll(rememberScrollState()),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    },
                    dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
                    confirmButton = {
                        TextButton(
                            onClick = {
                                dismiss()
                                panel.action()
                            }
                        ) {
                            Text(panel.positive)
                        }
                    },
                )
            is Panel.Server -> ServerDialog(panel, dismiss)
            is Panel.SyncSettings -> SyncDialog(panel, dismiss)
            is Panel.Dates ->
                HistoryDates(dismiss) {
                    dismiss()
                    panel.select(it)
                }
        }
    }
}

@Composable
internal fun TransferDialog(task: FileTransfers.Task) {
    ProgressDialog(task.action.title, task.action.icon, task.fraction)
}

@Composable
internal fun ProgressDialog(
    title: String,
    icon: Glyph,
    fraction: Float? = null,
    detail: String? = null,
    cancel: (() -> Unit)? = null,
) {
    val colors = MaterialTheme.colorScheme
    Dialog(
        onDismissRequest = { cancel?.invoke() },
        properties =
            DialogProperties(dismissOnBackPress = cancel != null, dismissOnClickOutside = false),
    ) {
        Surface(shape = MaterialTheme.shapes.extraLarge) {
            Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Row(
                    Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Icon(icon.vector, null, tint = colors.primary)
                    Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleMedium)
                    if (fraction != null)
                        Text(
                            "${(fraction * 100).toInt()}%",
                            style = MaterialTheme.typography.labelLarge,
                            color = colors.primary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                        )
                }
                if (fraction == null) LinearProgressIndicator(Modifier.fillMaxWidth())
                else
                    LinearProgressIndicator(
                        progress = { fraction },
                        modifier = Modifier.fillMaxWidth(),
                    )
                if (detail != null || cancel != null) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        if (detail != null)
                            Text(
                                detail,
                                Modifier.weight(1f),
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.onSurfaceVariant,
                            )
                        else Spacer(Modifier.weight(1f))
                        if (cancel != null) TextButton(onClick = cancel) { Text("Cancel") }
                    }
                }
            }
        }
    }
}

@Composable
private fun ServerDialog(panel: Panel.Server, dismiss: () -> Unit) {
    var address by remember {
        mutableStateOf(TextFieldValue(panel.address, TextRange(panel.address.length)))
    }
    AlertDialog(
        onDismissRequest = dismiss,
        title = { Text("Server address") },
        text = {
            Column(
                Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Text(
                    "First sign-in uploads this device's local history.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                OutlinedTextField(
                    value = address,
                    onValueChange = { address = it },
                    label = { Text("HTTPS server URL") },
                    placeholder = { Text("https://locus.example.org") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                )
            }
        },
        dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
        confirmButton = {
            TextButton(
                onClick = {
                    dismiss()
                    panel.connect(address.text.trim())
                }
            ) {
                Text("Sign in")
            }
        },
    )
}

@Composable
private fun SyncDialog(panel: Panel.SyncSettings, dismiss: () -> Unit) {
    var wifi by remember { mutableStateOf(panel.wifi) }
    var charging by remember { mutableStateOf(panel.charging) }
    var minutes by remember { mutableLongStateOf(panel.minutes) }
    var expanded by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = dismiss,
        title = { Text("Background sync") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                SyncOption("Unmetered only", wifi) { wifi = it }
                SyncOption("While charging", charging) { charging = it }
                Box {
                    TextButton(onClick = { expanded = true }) { Text("Every $minutes minutes") }
                    DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                        for (interval in listOf(15L, 30L, 60L, 180L, 360L, 720L, 1440L)) {
                            DropdownMenuItem(
                                text = { Text("$interval minutes") },
                                onClick = {
                                    minutes = interval
                                    expanded = false
                                },
                            )
                        }
                    }
                }
            }
        },
        dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
        confirmButton = {
            TextButton(
                onClick = {
                    dismiss()
                    panel.save(wifi, charging, minutes)
                }
            ) {
                Text("Save")
            }
        },
    )
}

@Composable
private fun SyncOption(label: String, checked: Boolean, change: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth()
            .toggleable(checked, role = Role.Checkbox, onValueChange = change)
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Checkbox(checked, onCheckedChange = null)
        Text(label)
    }
}
