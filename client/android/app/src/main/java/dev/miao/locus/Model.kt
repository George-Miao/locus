package dev.miao.locus

import com.squareup.moshi.JsonReader
import java.util.UUID
import okio.Buffer
import org.json.JSONArray
import org.json.JSONObject
import org.locus.bindings.Coordinates

data class Dot(val latE7: Int, val lonE7: Int, val count: Long)

data class Shape(val points: List<Coordinates>, val widthM: Double, val fill: Boolean)

data class Viewport(val vertices: List<Coordinates>, val zoom: Int)

data class Period(val start: Long, val end: Long) {
    init {
        require(start < end) { "End must follow start" }
    }
}

fun streamId() = UUID.randomUUID().toString().replace("-", "")

fun JSONArray.objects() = (0 until length()).map { getJSONObject(it) }

private fun List<Coordinates>.points() =
    JSONArray(map { JSONObject().put("lat_e7", it.latE7).put("lon_e7", it.lonE7) })

fun List<Shape>.shapes() =
    JSONArray(
        map {
            JSONObject()
                .put("points", it.points.points())
                .put("width_m", it.widthM)
                .put("fill", it.fill)
        }
    )

fun Viewport.query(period: Period?, raw: Boolean, streams: List<String> = emptyList()) =
    JSONObject()
        .put("vertices", vertices.points())
        .put("zoom", zoom)
        .put("raw", raw)
        .put("start", period?.start)
        .put("end", period?.end)
        .put("streams", JSONArray(streams))

fun edit(kind: String, shapes: List<Shape> = emptyList(), period: Period? = null) =
    JSONObject()
        .put("id", UUID.randomUUID().toString())
        .put("kind", kind)
        .put("at", System.currentTimeMillis())
        .put("shapes", shapes.shapes())
        .put("start", period?.start)
        .put("end", period?.end)

private val dotFields = JsonReader.Options.of("lat_e7", "lon_e7", "count")

// A padded map query can contain hundreds of thousands of fixes. Don't build a second
// object graph of JSON arrays, maps and field names alongside the points.
fun dots(text: String): List<Dot> {
    val result = ArrayList<Dot>()
    JsonReader.of(Buffer().writeUtf8(text)).use { reader ->
        reader.beginArray()
        while (reader.hasNext()) {
            var lat: Int? = null
            var lon: Int? = null
            var count = 1L
            reader.beginObject()
            while (reader.hasNext()) {
                when (reader.selectName(dotFields)) {
                    0 -> lat = reader.nextInt()
                    1 -> lon = reader.nextInt()
                    2 -> count = reader.nextLong()
                    else -> {
                        reader.skipName()
                        reader.skipValue()
                    }
                }
            }
            reader.endObject()
            result.add(Dot(requireNotNull(lat), requireNotNull(lon), count))
        }
        reader.endArray()
        require(reader.peek() == JsonReader.Token.END_DOCUMENT) { "Incomplete map history" }
    }
    return result
}
