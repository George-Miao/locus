package dev.miao.locus

import android.Manifest
import android.content.Intent
import android.content.SharedPreferences
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

private data class RecordingState(
    val status: String,
    val active: Boolean,
    val paused: Boolean,
    val showPermissions: Boolean,
    val locationEnabled: Boolean,
    val eco: Boolean,
    val recognition: Boolean,
    val reboot: Boolean,
    val needsBackground: Boolean,
)

class RecordingActivity : ComponentActivity(), SharedPreferences.OnSharedPreferenceChangeListener {
    private val prefs by lazy { recording() }
    private val notifications by lazy { RecordingNotifications(this) }
    private val locations by lazy { getSystemService(LocationManager::class.java)!! }
    private val recognitionAvailable by lazy { Motion.available(this) }
    private var screen by mutableStateOf<RecordingState?>(null)
    private var startRequested = false

    private val recordPermissions =
        registerForActivityResult(RequestMultiplePermissions()) { results ->
            if (
                results.isNotEmpty() &&
                    granted(Manifest.permission.ACCESS_FINE_LOCATION) &&
                    notifications.enabled()
            ) {
                requestStart()
            } else refresh()
        }
    private val recognitionPermission =
        registerForActivityResult(RequestPermission()) {
            prefs.edit().putBoolean(Recorder.RECOGNITION, Motion.permitted(this)).apply()
            refresh()
        }
    private val backgroundPermission = registerForActivityResult(RequestPermission()) { refresh() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        startRequested = savedInstanceState == null && intent.action == Recorder.START
        setContent { LocusTheme { screen?.let { RecordingScreen(it) } } }
    }

    override fun onResume() {
        super.onResume()
        prefs.registerOnSharedPreferenceChangeListener(this)
        refresh()
        if (startRequested) {
            startRequested = false
            requestStart()
        }
    }

    override fun onPause() {
        prefs.unregisterOnSharedPreferenceChangeListener(this)
        super.onPause()
    }

    override fun onSharedPreferenceChanged(prefs: SharedPreferences, key: String?) = refresh()

    private fun refresh() {
        val active = Recorder.running(this)
        val paused = prefs.getBoolean(Recorder.PAUSED, false)
        val access = granted(Manifest.permission.ACCESS_FINE_LOCATION) && notifications.enabled()
        val enabled = locations.isLocationEnabled
        val permitted = recognitionAvailable && Motion.permitted(this)
        val reboot = prefs.getBoolean(Recorder.REBOOT, false)
        val status =
            when {
                active -> "Recording"
                !access -> "Allow precise location and notifications to record."
                !enabled -> "Location is turned off."
                paused -> "Paused"
                else -> prefs.getString(Recorder.REASON, null) ?: "Stopped"
            }
        screen =
            RecordingState(
                status = status,
                active = active,
                paused = paused,
                showPermissions = !access || (recognitionAvailable && !permitted),
                locationEnabled = enabled,
                eco = prefs.getBoolean(Recorder.ECO, false),
                recognition = permitted && prefs.getBoolean(Recorder.RECOGNITION, false),
                reboot = reboot,
                needsBackground = reboot && !backgroundLocation(),
            )
    }

    private fun requestStart() {
        val missing = buildList {
            if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) {
                add(Manifest.permission.ACCESS_COARSE_LOCATION)
                add(Manifest.permission.ACCESS_FINE_LOCATION)
            }
            if (Build.VERSION.SDK_INT >= 33 && !granted(Manifest.permission.POST_NOTIFICATIONS)) {
                add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
        if (missing.isNotEmpty()) recordPermissions.launch(missing.toTypedArray())
        else if (notifications.enabled() && locations.isLocationEnabled) {
            Recorder.begin(this)
            if (Recorder.running(this)) finish()
        } else refresh()
    }

    private fun appSettings() =
        startActivity(
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
        )

    @Composable
    private fun RecordingScreen(state: RecordingState) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(
                modifier =
                    Modifier.safeDrawingPadding()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Row(
                    Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        "Location recording",
                        modifier = Modifier.weight(1f),
                        style = MaterialTheme.typography.headlineSmall,
                    )
                    TextButton(onClick = ::finish) { Text("Done") }
                }
                Section {
                    Text(
                        state.status,
                        modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Text(
                        "Precise location is saved on this device, even when Locus is closed. Use the notification to pause or stop."
                    )
                    Controls(state)
                }
                Section {
                    Text("Sampling", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "Moving: every second. Low battery temporarily turns on Eco. Motion or a change in position restores the moving rate."
                    )
                    Option("Always use Eco (every 5 seconds while moving)", state.eco) {
                        prefs.edit().putBoolean(Recorder.ECO, it).apply()
                    }
                    SamplingIntervals()
                }
                Section {
                    Text("Optional access", style = MaterialTheme.typography.titleLarge)
                    OptionalAccess(state)
                }
            }
        }
    }

    @Composable
    private fun Section(content: @Composable () -> Unit) {
        Surface(shape = MaterialTheme.shapes.extraLarge) {
            Column(
                Modifier.fillMaxWidth().padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                content()
            }
        }
    }

    @Composable
    private fun Controls(state: RecordingState) {
        if (state.active) {
            Button(onClick = { Recorder.pause(this) }, modifier = Modifier.fillMaxWidth()) {
                Text("Pause")
            }
        } else {
            Button(onClick = ::requestStart, modifier = Modifier.fillMaxWidth()) {
                Text(if (state.paused) "Resume recording" else "Start recording")
            }
        }
        if (state.active || state.paused) {
            OutlinedButton(onClick = { Recorder.stop(this) }, modifier = Modifier.fillMaxWidth()) {
                Text("Stop")
            }
        }
        if (state.showPermissions) {
            OutlinedButton(onClick = ::appSettings, modifier = Modifier.fillMaxWidth()) {
                Text("Open app permissions and notifications")
            }
        }
        if (!state.locationEnabled) {
            OutlinedButton(
                onClick = { startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)) },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Turn on location")
            }
        }
    }

    @Composable
    private fun SamplingIntervals() {
        var threshold by rememberSaveable {
            mutableStateOf(prefs.getInt(Recorder.THRESHOLD, Recorder.DEFAULT_THRESHOLD).toString())
        }
        var interval by rememberSaveable {
            mutableStateOf(prefs.getInt(Recorder.INTERVAL, Recorder.DEFAULT_INTERVAL).toString())
        }
        var submitted by rememberSaveable { mutableStateOf(false) }
        val thresholdFocus = remember { FocusRequester() }
        val intervalFocus = remember { FocusRequester() }
        val delay = threshold.toIntOrNull()?.takeIf { it in 5..3600 }
        val every = interval.toIntOrNull()?.takeIf { it in 5..3600 }
        SecondsField(
            "Time still before slowing down",
            threshold,
            thresholdFocus,
            ImeAction.Next,
            submitted && delay == null,
        ) {
            threshold = it
        }
        SecondsField(
            "Interval while stationary",
            interval,
            intervalFocus,
            ImeAction.Done,
            submitted && every == null,
        ) {
            interval = it
        }
        FilledTonalButton(
            modifier = Modifier.fillMaxWidth(),
            onClick = {
                submitted = true
                when {
                    delay == null -> thresholdFocus.requestFocus()
                    every == null -> intervalFocus.requestFocus()
                    else -> {
                        prefs
                            .edit()
                            .putInt(Recorder.THRESHOLD, delay)
                            .putInt(Recorder.INTERVAL, every)
                            .apply()
                        finish()
                    }
                }
            },
        ) {
            Text("Save sampling intervals")
        }
    }

    @Composable
    private fun OptionalAccess(state: RecordingState) {
        var showDialog by rememberSaveable { mutableStateOf(false) }
        Option(
            "Use physical activity to detect movement sooner",
            state.recognition,
            enabled = recognitionAvailable,
        ) { checked ->
            if (checked && !Motion.permitted(this)) {
                recognitionPermission.launch(Manifest.permission.ACTIVITY_RECOGNITION)
            } else prefs.edit().putBoolean(Recorder.RECOGNITION, checked).apply()
        }
        Text(
            if (recognitionAvailable)
                "Without this permission Locus uses location fixes and the device’s motion sensor when available."
            else
                "Play services unavailable. Locus will use location and any available motion sensor."
        )
        Option("Resume active recording after reboot", state.reboot) { checked ->
            prefs.edit().putBoolean(Recorder.REBOOT, checked).apply()
            showDialog = checked && !backgroundLocation()
        }
        Text(
            "This only resumes a running track. Paused or stopped tracks stay off. Without background access you’ll get a reminder instead."
        )
        if (state.needsBackground) {
            OutlinedButton(onClick = { showDialog = true }, modifier = Modifier.fillMaxWidth()) {
                Text("Allow background location for reboot")
            }
            if (showDialog) {
                AlertDialog(
                    onDismissRequest = { showDialog = false },
                    title = { Text("Resume after restart?") },
                    text = {
                        Text(
                            "To restart location recording without opening Locus, allow precise location, then select “Allow all the time” in Android location permissions. This is optional."
                        )
                    },
                    dismissButton = {
                        TextButton(onClick = { showDialog = false }) { Text("Not now") }
                    },
                    confirmButton = {
                        TextButton(
                            onClick = {
                                showDialog = false
                                if (
                                    Build.VERSION.SDK_INT == 29 &&
                                        granted(Manifest.permission.ACCESS_FINE_LOCATION)
                                ) {
                                    backgroundPermission.launch(
                                        Manifest.permission.ACCESS_BACKGROUND_LOCATION
                                    )
                                } else appSettings()
                            }
                        ) {
                            Text("Continue")
                        }
                    },
                )
            }
        }
    }
}

@Composable
private fun Option(
    label: String,
    checked: Boolean,
    enabled: Boolean = true,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        modifier =
            Modifier.fillMaxWidth()
                .toggleable(
                    checked,
                    enabled = enabled,
                    role = Role.Checkbox,
                    onValueChange = onCheckedChange,
                )
                .heightIn(min = 48.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Checkbox(checked = checked, enabled = enabled, onCheckedChange = null)
        Text(
            label,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = if (enabled) 1f else 0.38f),
        )
    }
}

@Composable
private fun SecondsField(
    label: String,
    value: String,
    focus: FocusRequester,
    action: ImeAction,
    error: Boolean,
    onValueChange: (String) -> Unit,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = Modifier.fillMaxWidth().focusRequester(focus),
        label = { Text("$label (seconds)") },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = action),
        isError = error,
        supportingText = if (error) ({ Text("Enter 5 to 3600 seconds.") }) else null,
    )
}
