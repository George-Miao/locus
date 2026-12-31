package dev.miao.locus

import android.app.Activity
import android.content.Intent
import android.content.SharedPreferences
import android.net.Uri
import android.os.SystemClock
import android.provider.OpenableColumns
import android.text.format.Formatter
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.io.FilterInputStream
import java.io.IOException
import java.io.InputStream
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.Call
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import org.json.JSONObject

private const val PICK_MAP = 4263
private const val OSM =
    "© OpenStreetMap contributors · ODbL 1.0\nhttps://www.openstreetmap.org/copyright"
private val http by lazy { OkHttpClient.Builder().followSslRedirects(false).build() }

private data class Listing(
    val name: String,
    val url: HttpUrl,
    val credit: String,
    val bytes: Long,
    val updated: String,
)

internal class AtlasCatalog(
    private val activity: Activity,
    private val scope: CoroutineScope,
    private val files: AtlasFiles,
    private val prefs: SharedPreferences,
    private val overview: () -> Unit,
    private val changed: (Region?) -> Unit,
) {
    private sealed interface Dialog

    private class Prompt(val panel: Panel) : Dialog

    private class Message(val title: String, val text: String, val region: Region? = null) : Dialog

    private class Catalog(val items: List<Listing>) : Dialog

    private data object Settings : Dialog

    private class Progress(val title: String) : Dialog {
        var counts by mutableStateOf<Counts?>(null)
    }

    private data class Counts(val bytes: Long, val total: Long)

    private var task: Job? = null
    @Volatile private var transfer: Call? = null
    private var dialog by mutableStateOf<Dialog?>(null)
    private val url
        get() = prefs.getString("catalog", "").orEmpty()

    private fun dismiss() {
        dialog = null
    }

    @Composable
    fun Dialogs() {
        when (val current = dialog) {
            is Prompt -> PanelContent(current.panel, ::dismiss)
            is Progress -> ProgressDialog(current)
            is Message -> MessageDialog(current)
            is Catalog -> RegionPicker(current.items)
            Settings -> SettingsDialog()
            null -> Unit
        }
    }

    @Composable
    private fun ProgressDialog(progress: Progress) {
        AlertDialog(
            onDismissRequest = ::cancel,
            title = { Text(progress.title) },
            text = {
                val counts = progress.counts
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (counts != null && counts.total > 0) {
                        Text("${size(counts.bytes)} of ${size(counts.total)}")
                        LinearProgressIndicator(
                            progress = { counts.bytes.toFloat() / counts.total },
                            modifier = Modifier.fillMaxWidth(),
                        )
                    } else {
                        Text(if (counts == null) "Please wait…" else size(counts.bytes))
                        LinearProgressIndicator(Modifier.fillMaxWidth())
                    }
                }
            },
            confirmButton = { TextButton(onClick = ::cancel) { Text("Cancel") } },
        )
    }

    @Composable
    private fun MessageDialog(message: Message) {
        val region = message.region
        AlertDialog(
            onDismissRequest = ::dismiss,
            title = { Text(message.title) },
            text = { Text(message.text, Modifier.verticalScroll(rememberScrollState())) },
            dismissButton = {
                if (region != null) {
                    Row {
                        TextButton(onClick = { confirmRemoval(region) }) {
                            Text("Remove", color = MaterialTheme.colorScheme.error)
                        }
                        TextButton(onClick = ::dismiss) { Text("Close") }
                    }
                }
            },
            confirmButton = {
                if (region == null) TextButton(onClick = ::dismiss) { Text("Close") }
                else
                    TextButton(
                        onClick = {
                            dismiss()
                            changed(region)
                        }
                    ) {
                        Text("Show map")
                    }
            },
        )
    }

    private fun size(bytes: Long) =
        if (bytes > 0) Formatter.formatFileSize(activity, bytes) else "Size unknown"

    fun cancel() {
        task?.cancel()
        transfer?.cancel()
        dismiss()
    }

    private fun <T> run(
        title: String,
        load: suspend ((Long, Long) -> Unit) -> T,
        done: (T) -> Unit,
    ) {
        cancel()
        val progress = Progress(title)
        dialog = progress
        task = scope.launch {
            try {
                val result =
                    withContext(Dispatchers.IO) {
                        load { bytes, total -> progress.counts = Counts(bytes, total) }
                    }
                done(result)
                if (dialog === progress) dismiss()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (dialog === progress) {
                    dialog = Message("Offline maps", e.message ?: "Could not read map")
                }
            }
        }
    }

    private fun request(url: HttpUrl, head: Boolean = false): Response {
        require(url.isHttps && url.username.isEmpty() && url.password.isEmpty()) {
            "Enter an HTTPS URL without credentials"
        }
        val builder = Request.Builder().url(url)
        if (head) builder.head()
        val call = http.newCall(builder.build())
        transfer = call
        val response = call.execute()
        if (!response.isSuccessful) {
            response.close()
            throw IOException("${url.host}: HTTP ${response.code}")
        }
        return response
    }

    fun configure() {
        dialog = Settings
    }

    @Composable
    private fun SettingsDialog() {
        var address by remember { mutableStateOf(url) }
        var invalid by remember { mutableStateOf(false) }
        AlertDialog(
            onDismissRequest = ::dismiss,
            title = { Text("Regional catalog") },
            text = {
                Column(
                    Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    Text(
                        "Leave empty for BBBike cities. Custom HTTPS JSON: regions with name, url, attribution, bytes and updated."
                    )
                    OutlinedTextField(
                        value = address,
                        onValueChange = {
                            address = it
                            invalid = false
                        },
                        label = { Text("HTTPS catalog URL") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                        isError = invalid,
                        supportingText = { if (invalid) Text("Use an HTTPS catalog URL") },
                    )
                }
            },
            dismissButton = {
                Row {
                    TextButton(
                        onClick = {
                            prefs.edit().remove("catalog").apply()
                            dismiss()
                        }
                    ) {
                        Text("Use BBBike")
                    }
                    TextButton(onClick = ::dismiss) { Text("Cancel") }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        val value = address.trim()
                        if (value.isEmpty() || value.toHttpUrlOrNull()?.isHttps == true) {
                            prefs.edit().putString("catalog", value).apply()
                            dismiss()
                        } else invalid = true
                    }
                ) {
                    Text("Save")
                }
            },
        )
    }

    fun manage() {
        run("Offline maps", { files.installed() }) { installed ->
            val choices =
                buildList<Pair<String, () -> Unit>> {
                    add("Download a region" to ::browse)
                    add("Import PMTiles file" to ::openFile)
                    add("World overview · included" to overview)
                    for (region in installed) {
                        add(
                            "${region.name} · ${size(region.map.length())}" to
                                {
                                    dialog =
                                        Message(
                                            region.name,
                                            "${region.updated}\n${region.attribution}".trim(),
                                            region,
                                        )
                                }
                        )
                    }
                }
            dialog = Prompt(Panel.Actions("Offline maps", choices))
        }
    }

    private fun confirmRemoval(region: Region) {
        dialog =
            Prompt(
                Panel.Confirmation(
                    "Remove ${region.name}?",
                    "This removes only the offline basemap. History is not affected.",
                    "Remove",
                ) {
                    run(
                        "Removing region",
                        {
                            if (!region.directory.deleteRecursively())
                                throw IOException("Could not remove region")
                        },
                    ) {
                        changed(null)
                    }
                }
            )
    }

    private fun listings(): List<Listing> {
        if (url.isBlank()) {
            val cities =
                activity.assets.open("atlas/cities.txt").bufferedReader().use { it.readText() }
            val word = Regex("(?<=[a-z])(?=[A-Z])")
            return cities.trim().split(Regex("\\s+")).map { city ->
                val source =
                    "https://download.bbbike.org/osm/bbbike/$city/$city.osm.pmtiles-shortbread.zip"
                Listing(
                    city.replace(word, " "),
                    source.toHttpUrl(),
                    "BBBike.org · Shortbread\n$OSM",
                    -1,
                    "",
                )
            }
        }
        val base = url.toHttpUrl()
        val regions =
            request(base).use { response ->
                JSONObject(response.body!!.byteStream().readMetadata()).getJSONArray("regions")
            }
        require(regions.length() > 0) { "The catalog contains no regions" }
        return List(regions.length()) { i ->
            val item = regions.getJSONObject(i)
            val link = requireNotNull(base.resolve(item.getString("url"))) { "Invalid region link" }
            Listing(
                item.getString("name"),
                link,
                item.getString("attribution"),
                item.optLong("bytes", -1),
                item.optString("updated"),
            )
        }
    }

    private fun browse() {
        run("Opening catalog", { listings() }) { dialog = Catalog(it) }
    }

    @Composable
    private fun RegionPicker(items: List<Listing>) {
        var query by remember { mutableStateOf("") }
        val options = remember(items) { items.map { item -> item.name to { checkRegion(item) } } }
        val matches =
            remember(options, query) {
                val term = query.trim()
                if (term.isEmpty()) options
                else options.filter { it.first.contains(term, ignoreCase = true) }
            }
        val title = if (url.isBlank()) "BBBike · cities" else "Download a region"
        ActionSheet(title, matches, ::dismiss) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Find a region") },
                singleLine = true,
            )
            if (matches.isEmpty()) Text("No matching regions")
        }
    }

    private fun checkRegion(item: Listing) {
        if (item.bytes > 0 && item.updated.isNotBlank()) confirm(item)
        else {
            run(
                "Checking ${item.name}",
                {
                    request(item.url, head = true).use { response ->
                        item.copy(
                            bytes = response.header("Content-Length")?.toLongOrNull() ?: item.bytes,
                            updated = response.header("Last-Modified") ?: item.updated,
                        )
                    }
                },
                ::confirm,
            )
        }
    }

    private fun confirm(item: Listing) {
        val date = item.updated.ifBlank { "Date not supplied" }
        dialog =
            Prompt(
                Panel.Confirmation(
                    item.name,
                    "${size(item.bytes)}\nUpdated: $date\n${item.url.host}\n\n${item.credit}",
                    "Download",
                ) {
                    run(
                        "Downloading ${item.name}",
                        { update ->
                            request(item.url).use { response ->
                                val body = response.body!!
                                val total = body.contentLength().takeIf { it > 0 } ?: item.bytes
                                val stream = Metered(body.byteStream(), total, update)
                                files.install(stream, item.name, item.credit, item.updated)
                            }
                        },
                    ) {
                        changed(it)
                    }
                }
            )
    }

    fun openFile() {
        activity.startActivityForResult(
            Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
            },
            PICK_MAP,
        )
    }

    fun result(request: Int, result: Int, data: Intent?): Boolean {
        if (request != PICK_MAP) return false
        if (result == Activity.RESULT_OK) data?.data?.let(::importFile)
        return true
    }

    private fun importFile(uri: Uri) {
        run(
            "Importing PMTiles",
            { update ->
                require(uri.scheme == "content") { "Choose a map with the Android file picker" }
                val resolver = activity.contentResolver
                var name = "Imported region"
                var bytes = -1L
                resolver
                    .query(
                        uri,
                        arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
                        null,
                        null,
                        null,
                    )
                    ?.use {
                        if (it.moveToFirst()) {
                            name = it.getString(0)?.substringBeforeLast('.') ?: name
                            bytes = it.getLong(1)
                        }
                    }
                val stream =
                    resolver.openInputStream(uri) ?: throw IOException("Could not open this file")
                stream.use { files.install(Metered(it, bytes, update), name, "", "") }
            },
        ) {
            changed(it)
        }
    }

    fun credits() {
        run(
            "Map credits",
            {
                buildString {
                    append(
                        "Made with Natural Earth · public domain\nhttps://www.naturalearthdata.com/\n\n"
                    )
                    append("MapLibre Native · Noto Sans Regular\n")
                    for (region in files.installed()) append(
                        "\n${region.name}\n${region.attribution}\n"
                    )
                    for (file in listOf("maplibre-demotiles", "noto-sans")) {
                        append("\n")
                        append(
                            activity.assets.open("atlas/licenses/$file.txt").bufferedReader().use {
                                it.readText()
                            }
                        )
                    }
                }
            },
        ) {
            dialog = Message("Map credits", it)
        }
    }
}

private class Metered(
    stream: InputStream,
    private val total: Long,
    private val update: (Long, Long) -> Unit,
) : FilterInputStream(stream) {
    private var bytes = 0L
    private var last = 0L

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
        val n = super.read(buffer, offset, length)
        if (n > 0) bytes += n
        val now = SystemClock.elapsedRealtime()
        if (now - last > 150 || bytes == total) {
            last = now
            update(bytes, total)
        }
        return n
    }
}
