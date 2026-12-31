package dev.miao.locus

import android.content.Context
import android.net.Uri
import android.text.Html
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.UUID
import java.util.zip.GZIPInputStream
import java.util.zip.ZipInputStream
import kotlin.math.log2
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import org.json.JSONArray
import org.json.JSONObject
import org.locus.bindings.Coordinates

private const val META_LIMIT = 4 * 1024 * 1024

// Resolve the same paint tokens in the built-in overview and downloaded region styles.
private val paintToken = Regex("@[a-z]+")
private val paints =
    mapOf(
        "@water" to ("#b0dce7" to "#112a39"),
        "@river" to ("#88c7df" to "#25516a"),
        "@coast" to ("#aecfbe" to "#304d4e"),
        "@land" to ("#e5efde" to "#203d3d"),
        "@ground" to ("#f4f2ea" to "#263e40"),
        "@park" to ("#abd9a6" to "#305846"),
        "@building" to ("#dadbd4" to "#384b4f"),
        "@highway" to ("#d2bda5" to "#526260"),
        "@street" to ("#ffffff" to "#516365"),
        "@boundary" to ("#8da89d" to "#69807d"),
        "@point" to ("#465e54" to "#a6c7bf"),
        "@halo" to ("#f6fbf2" to "#172f34"),
        "@city" to ("#344b48" to "#d3e6e1"),
        "@region" to ("#55756c" to "#91ada8"),
        "@country" to ("#28594e" to "#abd5c7"),
        "@streetname" to ("#4e625f" to "#bfd2d1"),
    )

internal fun InputStream.readMetadata(): String {
    val bytes = ByteArrayOutputStream()
    val buffer = ByteArray(8192)
    while (true) {
        val n = read(buffer)
        if (n < 0) break
        require(bytes.size() + n <= META_LIMIT) { "Map metadata is too large" }
        bytes.write(buffer, 0, n)
    }
    return bytes.toString("UTF-8")
}

internal class Region(val directory: File, val info: JSONObject) {
    val map
        get() = directory.resolve("region.pmtiles")

    val name
        get() = info.getString("name")

    val attribution
        get() = info.getString("attribution")

    val updated
        get() = info.optString("updated")

    val center
        get() = Coordinates(info.getInt("lat"), info.getInt("lon"))

    val zoom
        get() = info.getDouble("zoom")

    val layers: Set<String> =
        info.getJSONArray("layers").let { ids ->
            (0 until ids.length()).mapTo(mutableSetOf(), ids::getString)
        }
}

private fun inspect(file: File, name: String, attribution: String, updated: String): JSONObject {
    RandomAccessFile(file, "r").use { input ->
        val header = ByteBuffer.allocate(127).order(ByteOrder.LITTLE_ENDIAN)
        input.readFully(header.array())
        require(String(header.array(), 0, 8, Charsets.US_ASCII) == "PMTiles\u0003") {
            "Expected PMTiles version 3"
        }
        require(
            header[99].toInt() == 1 && header[98].toInt() in 1..2 && header[97].toInt() in 1..2
        ) {
            "Use a vector PMTiles file with gzip or no compression"
        }
        for (section in 8..56 step 16) {
            val offset = header.getLong(section)
            val size = header.getLong(section + 8)
            require(
                size >= 0 &&
                    (size == 0L && section == 40 || offset in 127L..(input.length() - size))
            ) {
                "Incomplete PMTiles archive"
            }
        }
        val size = header.getLong(32)
        require(size in 1L..META_LIMIT.toLong()) { "Invalid PMTiles metadata size" }
        input.seek(header.getLong(24))
        val bytes = ByteArray(size.toInt())
        input.readFully(bytes)
        val encoded = ByteArrayInputStream(bytes)
        val decoded = if (header[97].toInt() == 2) GZIPInputStream(encoded) else encoded
        val metadata = JSONObject(decoded.use { it.readMetadata() })
        val layers = metadata.getJSONArray("vector_layers")
        val ids = (0 until layers.length()).map { layers.getJSONObject(it).getString("id") }
        require(ids.any { it == "streets" || it == "roads" || it == "transportation" }) {
            "Expected Shortbread, Protomaps, OpenMapTiles or Locus street data"
        }
        val west = header.getInt(102).toLong()
        val south = header.getInt(106).toLong()
        val east = header.getInt(110).toLong()
        val north = header.getInt(114).toLong()
        require(
            west in -1_800_000_000L..east &&
                east <= 1_800_000_000L &&
                south in -900_000_000L..north &&
                north <= 900_000_000L
        ) {
            "Invalid PMTiles bounds"
        }
        val span = maxOf(east - west, north - south, 1L) / E7
        val credit =
            Html.fromHtml(metadata.optString("attribution"), Html.FROM_HTML_MODE_COMPACT)
                .toString()
                .trim()
        val sources = listOf(attribution, credit).filter(String::isNotBlank).distinct()
        return JSONObject()
            .put("name", name)
            .put("updated", updated)
            .put("layers", JSONArray(ids))
            .put("attribution", sources.joinToString("\n").ifBlank { "Local map · $name" })
            .put("lat", (north + south) / 2)
            .put("lon", (east + west) / 2)
            .put("zoom", log2(360.0 / span).coerceIn(3.0, 15.0))
    }
}

internal class AtlasFiles(private val context: Context) {
    private val root = File(context.noBackupFilesDir, "atlas")

    fun installed(): List<Region> =
        root
            .listFiles()
            .orEmpty()
            .mapNotNull { dir ->
                if (dir.name.startsWith('.') || !dir.isDirectory) return@mapNotNull null
                val info = dir.resolve("info.json")
                if (!info.isFile || !dir.resolve("region.pmtiles").isFile) return@mapNotNull null
                Region(dir, JSONObject(info.readText()))
            }
            .sortedBy { it.name }

    // Stage the tile archive and its metadata together. Never expose partial downloads
    // to MapLibre, and never use an archive member or a remote name as a file path.
    suspend fun install(
        input: InputStream,
        name: String,
        attribution: String,
        updated: String,
    ): Region {
        val key = UUID.randomUUID().toString()
        val temp = root.resolve(".$key")
        if (!temp.mkdirs()) throw IOException("Could not create the map directory")
        try {
            val file = temp.resolve("region.pmtiles")
            val stream = input.buffered(64 * 1024)
            stream.mark(2)
            val zip = stream.read() == 'P'.code && stream.read() == 'K'.code
            stream.reset()
            val source =
                if (!zip) stream
                else
                    ZipInputStream(stream).apply {
                        while (true) {
                            val entry = nextEntry ?: throw IOException("No PMTiles map in this ZIP")
                            if (entry.name.endsWith(".pmtiles", ignoreCase = true)) break
                            currentCoroutineContext().ensureActive()
                        }
                    }
            source.use {
                file.outputStream().use { out ->
                    val buffer = ByteArray(64 * 1024)
                    val available = temp.usableSpace - 32L * 1024 * 1024
                    var total = 0L
                    while (true) {
                        currentCoroutineContext().ensureActive()
                        val n = it.read(buffer)
                        if (n < 0) break
                        total += n
                        if (total > available) throw IOException("Not enough space for this region")
                        out.write(buffer, 0, n)
                    }
                }
            }
            val info = inspect(file, name, attribution, updated)
            temp.resolve("info.json").writeText(info.toString())
            currentCoroutineContext().ensureActive()
            val directory = root.resolve(key)
            if (!temp.renameTo(directory)) throw IOException("Could not install this region")
            return Region(directory, info)
        } finally {
            if (temp.exists()) temp.deleteRecursively()
        }
    }

    fun style(regions: List<Region>, night: Boolean): String {
        fun asset(file: String): String {
            val template = context.assets.open("atlas/$file").bufferedReader().use { it.readText() }
            return paintToken.replace(template) { match ->
                val (bright, dark) = paints.getValue(match.value)
                if (night) dark else bright
            }
        }
        val base = asset("overview.json")
        if (regions.isEmpty()) return base
        val style = JSONObject(base)
        val sources = style.getJSONObject("sources")
        val layers = style.getJSONArray("layers")
        val detail = asset("detail.json")
        for ((index, region) in regions.withIndex()) {
            val source = "region-$index"
            val url = "pmtiles://${Uri.fromFile(region.map)}"
            sources.put(source, JSONObject().put("type", "vector").put("url", url))
            val items = JSONArray(detail)
            for (i in 0 until items.length()) {
                val layer = items.getJSONObject(i)
                val role = layer.getString("source-layer")
                val alternatives =
                    when (role) {
                        "land" -> listOf("land", "landuse", "landcover")
                        "water_polygons" -> listOf("water_polygons", "water", "hydro")
                        "water_lines" -> listOf("water_lines", "waterway")
                        "buildings" -> listOf("buildings", "building")
                        "streets" -> listOf("streets", "roads", "transportation")
                        "street_labels" -> listOf("street_labels", "roads", "transportation_name")
                        "place_labels" -> listOf("place_labels", "places", "place")
                        else -> listOf(role)
                    }
                val id = alternatives.firstOrNull { it in region.layers } ?: continue
                layer
                    .put("source", source)
                    .put("source-layer", id)
                    .put("id", "$source-${layer.getString("id")}")
                if (!layer.has("minzoom")) layer.put("minzoom", 6)
                layers.put(layer)
            }
        }
        return style.toString()
    }
}
