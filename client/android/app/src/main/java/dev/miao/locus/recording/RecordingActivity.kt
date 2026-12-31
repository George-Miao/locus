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
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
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
        val access = granted(Manifest.permission.ACCESS_FINE_LOCATION) && notifications.enabled()
        val enabled = locations.isLocationEnabled
        val permitted = recognitionAvailable && Motion.permitted(this)
        val reboot = prefs.getBoolean(Recorder.REBOOT, false)
        val status =
            when {
                active -> "Recording"
                !access -> "Precise location and notifications required"
                !enabled -> "Location is off"
                else -> prefs.getString(Recorder.REASON, null) ?: "Stopped"
            }
        screen =
            RecordingState(
                status = status,
                active = active,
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
            Box(
                Modifier.fillMaxSize().safeDrawingPadding(),
                contentAlignment = Alignment.TopCenter,
            ) {
                Column(
                    modifier =
                        Modifier.widthIn(max = 640.dp)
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
                            "Recording",
                            modifier = Modifier.weight(1f),
                            style = MaterialTheme.typography.headlineSmall,
                        )
                        IconAction(Glyph.Close, "Done", onClick = ::finish)
                    }
                    Section {
                        Text(
                            state.status,
                            modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Detail(
                            "Saves precise location on this device, even when closed. Stop from the notification."
                        )
                        Controls(state)
                    }
                    Section {
                        SectionTitle(Glyph.Tune, "Sampling")
                        Detail(
                            "Moving: every second, or every 5 seconds in Eco. Low battery activates Eco automatically."
                        )
                        Option("Always use Eco", state.eco) {
                            prefs.edit().putBoolean(Recorder.ECO, it).apply()
                        }
                        SamplingIntervals()
                    }
                    Section {
                        SectionTitle(Glyph.Shield, "Optional access")
                        OptionalAccess(state)
                    }
                }
            }
        }
    }

    @Composable
    private fun Detail(text: String) {
        Text(
            text,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }

    @Composable
    private fun SectionTitle(icon: Glyph, title: String) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(icon.vector, null, tint = MaterialTheme.colorScheme.primary)
            Text(title, style = MaterialTheme.typography.titleLarge)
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
        Button(
            onClick = { if (state.active) Recorder.stop(this) else requestStart() },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Symbol(if (state.active) Glyph.Stop else Glyph.Play, size = 18.dp)
            Spacer(Modifier.width(8.dp))
            Text(if (state.active) "Stop" else "Start")
        }
        if (state.showPermissions) {
            OutlinedButton(onClick = ::appSettings, modifier = Modifier.fillMaxWidth()) {
                Symbol(Glyph.Shield, size = 18.dp)
                Spacer(Modifier.width(8.dp))
                Text("Permissions")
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
            "Delay before slowing",
            threshold,
            thresholdFocus,
            ImeAction.Next,
            submitted && delay == null,
        ) {
            threshold = it
        }
        SecondsField(
            "Stationary interval",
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
            Text("Save intervals")
        }
    }

    @Composable
    private fun OptionalAccess(state: RecordingState) {
        var showDialog by rememberSaveable { mutableStateOf(false) }
        Option(
            "Detect movement sooner",
            state.recognition,
            enabled = recognitionAvailable,
        ) { checked ->
            if (checked && !Motion.permitted(this)) {
                recognitionPermission.launch(Manifest.permission.ACTIVITY_RECOGNITION)
            } else prefs.edit().putBoolean(Recorder.RECOGNITION, checked).apply()
        }
        Detail(
            if (recognitionAvailable)
                "Uses physical activity. Otherwise, Locus uses location and motion sensors."
            else "Play services unavailable. Using location and motion sensors."
        )
        Option("Record after reboot", state.reboot) { checked ->
            prefs.edit().putBoolean(Recorder.REBOOT, checked).apply()
            showDialog = checked && !backgroundLocation()
        }
        Detail("Active tracks only. Without background location, you’ll get a reminder instead.")
        if (state.needsBackground) {
            OutlinedButton(onClick = { showDialog = true }, modifier = Modifier.fillMaxWidth()) {
                Text("Allow background location")
            }
            if (showDialog) {
                AlertDialog(
                    onDismissRequest = { showDialog = false },
                    title = { Text("Record after reboot?") },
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
                    role = Role.Switch,
                    onValueChange = onCheckedChange,
                )
                .heightIn(min = 48.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            label,
            Modifier.weight(1f),
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = if (enabled) 1f else 0.38f),
        )
        Switch(checked = checked, enabled = enabled, onCheckedChange = null)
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
        label = { Text(label) },
        suffix = { Text("sec") },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = action),
        isError = error,
        supportingText = if (error) ({ Text("Enter 5 to 3600 seconds.") }) else null,
    )
}
