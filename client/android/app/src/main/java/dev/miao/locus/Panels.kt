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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp

internal sealed interface Panel {
    class Menu(val entries: List<MenuItem>) : Panel

    class Actions(val title: String, val items: List<Pair<String, () -> Unit>>) : Panel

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
            is Panel.Actions -> ActionSheet(panel.title, panel.items, dismiss)
            is Panel.Confirmation ->
                AlertDialog(
                    onDismissRequest = dismiss,
                    title = { Text(panel.title) },
                    text = { Text(panel.message, Modifier.verticalScroll(rememberScrollState())) },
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
                Text("First sign-in queues this device's standalone history for automatic upload.")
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
                SyncOption("Unmetered network only", wifi) { wifi = it }
                SyncOption("Charging only", charging) { charging = it }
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
