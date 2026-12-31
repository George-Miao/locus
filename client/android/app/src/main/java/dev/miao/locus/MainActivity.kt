package dev.miao.locus

import android.Manifest.permission.ACCESS_COARSE_LOCATION
import android.Manifest.permission.ACCESS_FINE_LOCATION
import android.content.Intent
import android.content.SharedPreferences
import android.location.LocationManager
import android.os.Bundle
import android.os.CancellationSignal
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.IntSize
import androidx.core.location.LocationManagerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import dev.miao.locus.FileAction.*
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.collectLatest
import org.json.JSONObject
import org.locus.bindings.previewShapes

class MainActivity : ComponentActivity() {
    private lateinit var map: LocusMap
    private var status by mutableStateOf<String?>(null)
    private var loading by mutableStateOf(false)
    private var busy by mutableStateOf<String?>(null)
    private val transfers by viewModels<FileTransfers>()
    private var recordingActive by mutableStateOf(false)
    private val recordingListener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
        if (key == Recorder.ACTIVE) recordingActive = Recorder.running(this)
    }
    private var editing by mutableStateOf(false)
    private var panel by mutableStateOf<Panel?>(null)
    private var profile = ""
    private var remote by mutableStateOf(false)
    private var raw = false
    private var period: Period? = null
    private var viewport: TrailWindow? = null
    private var rendering: Job? = null
    private val renderWorker = Dispatchers.IO.limitedParallelism(1)
    private var locating by mutableStateOf<CancellationSignal?>(null)
    private val locationPermission =
        registerForActivityResult(RequestMultiplePermissions()) { permissions ->
            if (permissions[ACCESS_FINE_LOCATION] == true) locate()
            else message("Allow precise location to use GPS.")
        }
    private var pickerProfile: String? = null
    private val db
        get() = History.db(this, profile)

    private val localDate =
        DateTimeFormatter.ofPattern("MMM d, yyyy HH:mm").withZone(ZoneId.systemDefault())

    private fun timestamp(millis: Long) = localDate.format(Instant.ofEpochMilli(millis))

    private fun message(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    private fun cancelLocate() {
        locating?.cancel()
        locating = null
    }

    private fun locate() {
        if (locating != null) return cancelLocate()
        if (!granted(ACCESS_FINE_LOCATION)) {
            locationPermission.launch(arrayOf(ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION))
            return
        }
        val locations = getSystemService(LocationManager::class.java)!!
        if (!locations.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            message("Turn on location to use GPS.")
            return
        }
        val request = CancellationSignal()
        locating = request
        try {
            LocationManagerCompat.getCurrentLocation(
                locations,
                LocationManager.GPS_PROVIDER,
                request,
                mainExecutor,
            ) { location ->
                if (request.isCanceled) return@getCurrentLocation
                locating = null
                if (location == null) message("No GPS fix. Try again outdoors.")
                else map.locate(location.coordinates())
            }
        } catch (_: SecurityException) {
            cancelLocate()
            message("Allow precise location to use GPS.")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        pickerProfile = savedInstanceState?.getString("picker")
        map = LocusMap(this)
        profile = Profiles.current(this)
        map.onEditing = {
            if (it) cancelLocate()
            editing = it
        }
        map.onViewport = {
            // Keep one load in flight and one latest destination, not a queue of camera frames.
            viewport = it
            if (rendering?.isActive != true) refresh(panning = true)
        }
        map.preview = { previewShapes(it.shapes().toString()) }
        map.onSave = { kind, shapes ->
            if (kind == "delete") deletion(shapes) else change(listOf(edit(kind, shapes)))
        }
        setContent {
            LocusTheme(darkBackdrop = true) {
                BackHandler(enabled = editing) { map.cancelEdit() }
                var insets by remember { mutableStateOf(IntSize.Zero) }
                map.Content(Modifier.fillMaxSize(), insets)
                if (!editing) {
                    Box(Modifier.fillMaxSize().safeDrawingPadding()) {
                        MapControls(
                            remote = remote,
                            status = status,
                            recording = recordingActive,
                            locating = locating != null,
                            loading = loading && transfers.current == null && busy == null,
                            onInsets = { insets = it },
                            onSource = ::selectSource,
                            onFilter = ::filters,
                            onLayers = map::layers,
                            onRecord = ::toggleRecording,
                            onLocate = ::locate,
                            onEdit = map::edit,
                            onMore = ::menu,
                        )
                    }
                }
                panel?.let { PanelContent(it) { panel = null } }
                val task = transfers.current
                if (task != null) {
                    LaunchedEffect(task) { receive(task) }
                    TransferDialog(task)
                } else busy?.let { ProgressDialog(it, Glyph.Sync) }
            }
        }
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                launch {
                    History.updated.collectLatest { id ->
                        if (id == profile) {
                            delay(120)
                            if (!remote) refresh()
                        }
                    }
                }
                Sync.completed.collect { id ->
                    if (id == profile) refresh()
                }
            }
        }
    }

    private fun refresh(panning: Boolean = false) {
        if (viewport == null) return
        val id = profile
        val account = remote
        val showLatest = !account && period == null
        rendering?.cancel()
        if (!panning) map.overview = null
        val label =
            when {
                raw && period != null -> "Raw fixes · Date range"
                raw -> "Raw fixes"
                period != null -> "Date range"
                else -> null
            }
        status = label
        rendering = lifecycleScope.launch {
            val indicator = launch {
                delay(300)
                loading = true
            }
            try {
                do {
                    val frame = checkNotNull(viewport)
                    val query = frame.area.query(period, raw)
                    val (time, trail, latest) =
                        withContext(renderWorker) {
                            val local = History.db(this@MainActivity, id)
                            val result =
                                if (account) Sync.map(this@MainActivity, id, query)
                                else 0L to History.local(local, query.toString())
                            ensureActive()
                            val latest = if (showLatest) History.latest(local) else null
                            val points = dots(result.second)
                            ensureActive()
                            Triple(result.first, Trail(points, frame), latest)
                        }
                    map.show(trail, latest)
                    if (account) status = listOfNotNull(label, timestamp(time)).joinToString("\n")
                    if (frame !== viewport) continue
                    indicator.cancel()
                    loading = false
                    if (!account) prefetchOverview(id, frame)
                } while (frame !== viewport)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (account && e is java.io.IOException && e !is Rejected) {
                    remote = false
                    message("No account snapshot for this area. Showing this device.")
                    refresh()
                    return@launch
                }
                map.show(null, null)
                status = if (account) "Account unavailable" else "History unavailable"
                message(e.message ?: "Unable to draw history")
            } finally {
                indicator.cancel()
                loading = false
            }
        }
    }

    // A failed local prefetch must not clear the detail that's already on screen.
    private suspend fun prefetchOverview(id: String, frame: TrailWindow) {
        val region = map.widerView() ?: return
        try {
            val key = region.area.query(period, raw).toString()
            val points =
                withContext(renderWorker) {
                    val snapshot = History.local(History.db(this@MainActivity, id), key)
                    ensureActive()
                    dots(snapshot)
                }
            if (frame !== viewport) return
            val overview = withContext(renderWorker) { Trail(points, region) }
            if (frame === viewport) map.overview = overview
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            android.util.Log.w("Locus", "Map overview unavailable: ${e.javaClass.simpleName}")
        }
    }

    private fun toggleRecording() {
        if (recordingActive) Recorder.stop(this) else Recorder.start(this)
    }

    private fun sheet(title: String, items: List<MenuItem>) {
        panel = Panel.Actions(title, items)
    }

    private fun confirm(title: String, explanation: String, positive: String, action: () -> Unit) {
        panel = Panel.Confirmation(title, explanation, positive, action)
    }

    private fun <T> background(title: String, work: () -> T, done: (T) -> Unit) {
        lifecycleScope.launch {
            busy = title
            try {
                done(withContext(Dispatchers.IO) { work() })
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                message(e.message ?: "Operation failed")
            } finally {
                busy = null
            }
        }
    }

    private fun menu() {
        panel =
            Panel.Menu(
                listOf(
                    MenuItem(Glyph.Files, "Files", action = ::files),
                    MenuItem(Glyph.Undo, "Undo", action = ::undo),
                    MenuItem(Glyph.Calendar, "History", action = ::filters),
                    MenuItem(Glyph.Tune, "Recording") { Recorder.settings(this) },
                    MenuItem(Glyph.Account, "Accounts", action = ::accounts),
                    MenuItem(Glyph.Trash, "Delete") {
                        chooseDates { confirmDelete(emptyList(), it) }
                    },
                )
            )
    }

    private fun selectSource() {
        if (!Login.signedIn(this, profile)) {
            accounts()
            return
        }
        sheet(
            "Source",
            listOf(
                MenuItem(Glyph.System, "This device", selected = !remote) {
                    remote = false
                    refresh()
                },
                MenuItem(Glyph.Cloud, "Account snapshot", selected = remote) {
                    remote = true
                    refresh()
                },
                MenuItem(Glyph.Sync, "Sync now", action = ::synchronize),
            ),
        )
    }

    private fun filters() =
        sheet(
            "History",
            listOf(
                MenuItem(Glyph.Restore, "All time", selected = period == null) {
                    period = null
                    refresh()
                },
                MenuItem(
                    Glyph.Calendar,
                    "Select dates",
                    period?.let { "${timestamp(it.start)} to ${timestamp(it.end - 1)}" },
                    selected = period != null,
                ) {
                    chooseDates {
                        period = it
                        refresh()
                    }
                },
                MenuItem(Glyph.Density, "Visit density", selected = !raw) {
                    raw = false
                    refresh()
                },
                MenuItem(Glyph.Path, "Raw fixes", selected = raw) {
                    raw = true
                    refresh()
                },
            ),
        )

    private fun chooseDates(done: (Period) -> Unit) {
        panel = Panel.Dates(done)
    }

    private fun deletion(shapes: List<Shape>) =
        sheet(
            "Delete in selection",
            listOf(
                MenuItem(Glyph.Trash, "All history", "Through now") { confirmDelete(shapes, null) },
                MenuItem(Glyph.Calendar, "Select dates") {
                    chooseDates { confirmDelete(shapes, it) }
                },
            ),
        )

    private fun confirmDelete(shapes: List<Shape>, range: Period?) {
        val area = if (shapes.isEmpty()) "everywhere" else "inside the selection"
        val dates =
            range?.let { "from ${timestamp(it.start)} through ${timestamp(it.end - 1)}" }
                ?: "through now, including undated coverage"
        confirm(
            "Permanently delete history?",
            "Deletes recordings $area $dates across all devices. Offline devices update when they reconnect. Older backups cannot restore the deleted history.",
            "Delete",
        ) {
            change(listOf(edit("delete", shapes, range)))
        }
    }

    private fun change(changes: List<JSONObject>) {
        background("Saving changes", { History.change(this, changes) }) {
            remote = false
            map.show(null, null)
            refresh()
            if (Profiles.identity(this, profile) != null)
                message("Saved locally. Account sync pending.")
        }
    }

    private fun undo() {
        background("Loading edits", { History.editHeaders(db) }) { edits ->
            val undone =
                edits.mapNotNull { it.optString("target").takeIf(String::isNotEmpty) }.toSet()
            val removed =
                edits
                    .filter { it.getString("kind") == "remove" }
                    .map { it.getLong("import") }
                    .toSet()
            val items = mutableListOf<MenuItem>()
            for (e in edits.asReversed()) {
                val kind = e.getString("kind")
                if (kind !in listOf("paint", "erase") || e.getString("id") in undone) continue
                items.add(
                    MenuItem(
                        if (kind == "paint") Glyph.Brush else Glyph.Erase,
                        "Undo $kind",
                        timestamp(e.getLong("at")),
                    ) {
                        change(listOf(edit("undo").put("target", e.getString("id"))))
                    }
                )
            }
            edits
                .filter { it.getString("kind") == "import" }
                .groupBy { it.getLong("import") }
                .forEach { (id, group) ->
                    if (id !in removed)
                        items.add(
                            MenuItem(
                                Glyph.Trash,
                                "Remove import",
                                timestamp(group.first().getLong("at")),
                            ) {
                                confirm(
                                    "Remove this import?",
                                    "This removes only this import, across all devices.",
                                    "Remove",
                                ) {
                                    change(
                                        group
                                            .map { it.getString("stream") }
                                            .distinct()
                                            .map {
                                                edit("remove").put("stream", it).put("import", id)
                                            }
                                    )
                                }
                            }
                        )
                }
            if (items.isEmpty()) message("No edits or imports to undo")
            else sheet("Edits and imports", items)
        }
    }

    private fun synchronize() {
        val id = profile
        background("Syncing history", { Sync.run(this, id) }) { message("Sync complete") }
    }

    private fun accounts() {
        val identity = Profiles.identity(this, profile)
        val choices = mutableListOf<MenuItem>()
        val signedIn = Login.signedIn(this, profile)
        if (signedIn) {
            choices.add(MenuItem(Glyph.Sync, "Sync now", action = ::synchronize))
            choices.add(MenuItem(Glyph.Tune, "Background sync", action = ::preferences))
            choices.add(
                MenuItem(Glyph.SignOut, "Sign out", "Keep local history") {
                    background("Signing out", { Login.signOut(this, profile) }) {
                        remote = false
                        refresh()
                    }
                }
            )
        }
        if (identity != null && !signedIn) {
            choices.add(
                MenuItem(Glyph.Trash, "Remove profile", "This device only") {
                    if (Recorder.running(this)) message("Stop recording before removing a profile")
                    else
                        confirm(
                            "Remove $identity?",
                            "This permanently removes local history and unsynced changes. Server history is not deleted.",
                            "Remove",
                        ) {
                            val id = profile
                            rendering?.cancel()
                            Recorder.end(
                                this,
                                completed = {
                                    runOnUiThread {
                                        background(
                                            "Removing profile",
                                            { Profiles.remove(this, id) },
                                        ) {
                                            updateProfile()
                                        }
                                    }
                                },
                            )
                        }
                }
            )
        }
        choices.add(
            MenuItem(Glyph.SignIn, "Connect server") {
                panel = Panel.Server(identity?.server ?: "https://") { Login.start(this, it) }
            }
        )
        for (id in Profiles.list(this) - profile) choices.add(
            MenuItem(Glyph.Account, "Switch profile", Profiles.identity(this, id)?.toString()) {
                background("Switching profile", { Profiles.switch(this, id) }) { updateProfile() }
            }
        )
        val prefs = Sync.prefs(this, profile)
        val sync =
            prefs.getLong("last", 0L).takeIf { it > 0 }?.let { "Last sync: ${timestamp(it)}" }
        val detail = listOfNotNull(identity?.toString() ?: "This device", sync).joinToString("\n")
        panel = Panel.Actions("Accounts", choices, detail, prefs.getString("error", null))
    }

    private fun preferences() {
        val prefs = Sync.prefs(this, profile)
        panel =
            Panel.SyncSettings(
                prefs.getBoolean("wifi", true),
                prefs.getBoolean("charging", false),
                prefs.getLong("minutes", 60L),
            ) { wifi, charging, minutes ->
                prefs
                    .edit()
                    .putBoolean("wifi", wifi)
                    .putBoolean("charging", charging)
                    .putLong("minutes", minutes)
                    .apply()
                Sync.schedule(this, profile)
            }
    }

    private fun files() {
        val items =
            mutableListOf(
                MenuItem(Glyph.Import, "Import file", "GPX, KML, Fog of World") { pick(IMPORT) },
                MenuItem(Glyph.Files, "Import folder", "Fog of World Sync") { pick(FOLDER) },
                MenuItem(Glyph.Export, "Export GPX", "Recorded tracks") { export(GPX) },
                MenuItem(Glyph.Restore, "Restore", "Locus backup") { pick(RESTORE) },
                MenuItem(Glyph.Backup, "Back up device") { export(LOCAL) },
            )
        if (Login.signedIn(this, profile))
            items.add(MenuItem(Glyph.Cloud, "Back up account") { export(ACCOUNT) })
        sheet("Files", items)
    }

    private fun export(code: FileAction) =
        confirm(
            "Export location history?",
            "This file is not encrypted. Anyone with the file can read your history, including recordings hidden by the eraser.",
            "Choose file",
        ) {
            pick(code)
        }

    private fun pick(code: FileAction) {
        val intent =
            when (code) {
                FOLDER -> Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                IMPORT,
                RESTORE ->
                    Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .setType("*/*")
                        .addCategory(Intent.CATEGORY_OPENABLE)
                else ->
                    Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .setType(
                            if (code == GPX) "application/gpx+xml" else "application/octet-stream"
                        )
                        .putExtra(
                            Intent.EXTRA_TITLE,
                            "Locus-${LocalDate.now()}." + if (code == GPX) "gpx" else "locus",
                        )
            }
        pickerProfile = profile
        startActivityForResult(intent, code.request)
    }

    private suspend fun receive(task: FileTransfers.Task) {
        try {
            message(task.result.await())
            refresh()
        } catch (_: Archive.DifferentAccount) {
            confirm(
                "Import from another account?",
                "Only visible history transfers. Linked profiles will upload it. Credentials and deletion rules stay behind.",
                "Import",
            ) {
                transfers.start(
                    applicationContext,
                    task.profile,
                    task.action,
                    task.uri,
                    foreign = true,
                )
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            message(e.message ?: "File operation failed")
        }
        transfers.current = null
    }

    private fun updateProfile() {
        val selected = Profiles.current(this)
        if (selected != profile) {
            panel = null
            map.cancelEdit()
            map.show(null, null)
            profile = selected
            remote = false
            period = null
            raw = false
        }
        Sync.schedule(this, profile)
        refresh()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putString("picker", pickerProfile)
        super.onSaveInstanceState(outState)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (map.onActivityResult(requestCode, resultCode, data) || resultCode != RESULT_OK) return
        if (requestCode == Login.REQUEST) updateProfile()
        else if (pickerProfile == Profiles.current(this)) {
            val action = FileAction.entries.firstOrNull { it.request == requestCode } ?: return
            data?.data?.let { transfers.start(applicationContext, profile, action, it) }
        }
    }

    override fun onStart() {
        super.onStart()
        map.onStart()
    }

    override fun onResume() {
        super.onResume()
        map.onResume()
        recording().registerOnSharedPreferenceChangeListener(recordingListener)
        recordingActive = Recorder.running(this)
        updateProfile()
    }

    override fun onPause() {
        recording().unregisterOnSharedPreferenceChangeListener(recordingListener)
        map.onPause()
        super.onPause()
    }

    override fun onStop() {
        cancelLocate()
        rendering?.cancel()
        map.onStop()
        super.onStop()
    }

    override fun onLowMemory() {
        super.onLowMemory()
        map.onLowMemory()
    }

    override fun onDestroy() {
        map.onDestroy()
        super.onDestroy()
    }
}
