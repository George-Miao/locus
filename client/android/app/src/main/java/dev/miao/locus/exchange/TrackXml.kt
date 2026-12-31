package dev.miao.locus

import java.io.Closeable
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.io.InputStream
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import javax.xml.parsers.SAXParserFactory
import kotlin.math.roundToInt
import kotlin.math.roundToLong
import org.locus.bindings.Coordinates
import org.locus.bindings.Fix
import org.locus.bindings.Provider
import org.xml.sax.Attributes
import org.xml.sax.InputSource
import org.xml.sax.ext.DefaultHandler2

// SAX delivers even a single huge KML <coordinates> element incrementally.
internal class TrackXml(private val sink: ImportSink, cache: File) : DefaultHandler2() {
    private val elements = ArrayList<String>()
    private val text = StringBuilder()
    private val times = TrackTimes(cache)
    private var gpx = false
    private var point: GpxPoint? = null
    private var placemarkTime: Long? = null
    private var field: String? = null

    fun read(input: InputStream) {
        val factory = SAXParserFactory.newInstance()
        factory.isNamespaceAware = true
        val reader = factory.newSAXParser().xmlReader
        reader.setFeature("http://xml.org/sax/features/external-general-entities", false)
        reader.setFeature("http://xml.org/sax/features/external-parameter-entities", false)
        reader.setProperty("http://xml.org/sax/properties/lexical-handler", this)
        reader.contentHandler = this
        reader.errorHandler = this
        times.use { reader.parse(InputSource(input)) }
    }

    override fun startDTD(name: String?, publicId: String?, systemId: String?) {
        throw IllegalArgumentException("GPX and KML imports cannot contain a DTD")
    }

    override fun startElement(uri: String, name: String, qName: String, attrs: Attributes) {
        require(elements.size < 128 && field == null) { "Invalid nested track data" }
        val parent = elements.lastOrNull()
        if (parent == null) {
            require(name == "gpx" || name == "kml") { "Expected GPX or KML" }
            gpx = name == "gpx"
        } else if (gpx) {
            when (name) {
                "trkpt",
                "rtept",
                "wpt" -> {
                    require(point == null) { "Nested GPX points" }
                    val lat = requireNotNull(attrs.getValue("", "lat")) { "Missing latitude" }
                    val lon = requireNotNull(attrs.getValue("", "lon")) { "Missing longitude" }
                    point = GpxPoint(coordinates(lat, lon))
                }
                "time",
                "ele" -> if (parent == "trkpt" || parent == "rtept" || parent == "wpt") field = name
                "speed",
                "course",
                "bearing",
                "accuracy",
                "horizontalAccuracy",
                "verticalAccuracy",
                "speedAccuracy",
                "bearingAccuracy",
                "provider" -> if (point != null) field = name
            }
        } else {
            when (name) {
                "Placemark" -> placemarkTime = null
                "when" ->
                    if (
                        parent == "Track" ||
                            (parent == "TimeStamp" &&
                                elements.getOrNull(elements.size - 2) == "Placemark")
                    )
                        field = name
                "coord" -> if (parent == "Track") field = name
                "coordinates" ->
                    if (parent == "Point" || parent == "LineString" || parent == "LinearRing")
                        field = name
            }
        }
        elements.add(name)
    }

    override fun characters(ch: CharArray, start: Int, length: Int) {
        when (field) {
            null -> return
            "coordinates" -> {
                for (i in start until start + length) {
                    if (ch[i].isWhitespace()) endTuple() else text.append(ch[i])
                    require(text.length <= 256) { "Invalid KML coordinates" }
                }
            }
            else -> {
                require(text.length + length <= 256) { "Invalid track field" }
                text.append(ch, start, length)
            }
        }
    }

    override fun endElement(uri: String, name: String, qName: String) {
        elements.removeAt(elements.lastIndex)
        if (field != null) {
            when (name) {
                "coordinates" -> {
                    endTuple()
                    sink.boundary()
                }
                "when" -> {
                    val time = timestamp(text.toString().trim())
                    if (elements.last() == "Track") times.add(time) else placemarkTime = time
                }
                "coord" -> {
                    val time = times.next()
                    if (text.isBlank()) sink.boundary()
                    else kmlPoint(text.toString().trim().split(SPACE), time)
                }
                else -> point!!.set(name, text.toString().trim())
            }
            text.setLength(0)
            field = null
        } else if (gpx) {
            when (name) {
                "trkpt",
                "rtept",
                "wpt" -> {
                    point!!.emit(sink)
                    point = null
                    if (name == "wpt") sink.boundary()
                }
                "trkseg",
                "trk",
                "rte" -> sink.boundary()
            }
        } else
            when (name) {
                "Track" -> {
                    require(times.empty) { "Unpaired KML track timestamps" }
                    sink.boundary()
                }
                "Placemark" -> placemarkTime = null
            }
    }

    private fun endTuple() {
        if (text.isEmpty()) return
        kmlPoint(text.toString().split(','), placemarkTime)
        text.setLength(0)
    }

    private fun kmlPoint(tuple: List<String>, time: Long?) {
        require(tuple.size in 2..3) { "Invalid KML coordinate tuple" }
        val location = coordinates(tuple[1], tuple[0])
        if (time == null) {
            sink.undated(location)
        } else {
            val elevation = tuple.getOrNull(2)?.takeIf { it.isNotEmpty() }?.let(::altitude)
            sink.dated(
                Fix(location, time, Provider.UNKNOWN, elevation, null, null, null, null, null, null)
            )
        }
    }
}

private val SPACE = Regex("\\s+")

private fun coordinates(latitude: String, longitude: String): Coordinates {
    val lat = latitude.toDouble()
    val lon = longitude.toDouble()
    require(lat in -90.0..90.0 && lon in -180.0..180.0) { "Invalid WGS84 coordinates" }
    return Coordinates((lat * 1e7).roundToInt(), (lon * 1e7).roundToInt())
}

private fun timestamp(value: String): Long? {
    // KML also permits year, month or day precision. None specifies a fix time.
    if (value.isEmpty() || !value.contains('T', ignoreCase = true)) return null
    val parsed = DateTimeFormatter.ISO_DATE_TIME.parse(value)
    val offset = parsed.query(java.time.temporal.TemporalQueries.offset()) ?: ZoneOffset.UTC
    return LocalDateTime.from(parsed).toInstant(offset).toEpochMilli()
}

private fun altitude(value: String): Int {
    val mm = (value.toDouble() * 1000).roundToLong()
    require(mm in Int.MIN_VALUE.toLong()..Int.MAX_VALUE.toLong()) { "Invalid elevation" }
    return mm.toInt()
}

private fun measurement(value: String): UInt {
    val milli = (value.toDouble() * 1000).roundToLong()
    require(milli in 0L..UInt.MAX_VALUE.toLong()) { "Invalid track measurement" }
    return milli.toUInt()
}

private class GpxPoint(val location: Coordinates) {
    private var time: Long? = null
    private var elevation: Int? = null
    private var provider = Provider.UNKNOWN
    private var speed: UInt? = null
    private var bearing: UInt? = null
    private var horizontal: UInt? = null
    private var vertical: UInt? = null
    private var speedAccuracy: UInt? = null
    private var bearingAccuracy: UInt? = null

    fun set(name: String, value: String) {
        if (value.isEmpty()) return
        when (name) {
            "time" -> time = timestamp(value)
            "ele" -> elevation = altitude(value)
            "provider" ->
                provider =
                    Provider.entries.firstOrNull { it.name.equals(value, ignoreCase = true) }
                        ?: Provider.UNKNOWN
            "speed" -> speed = measurement(value)
            "course",
            "bearing" -> {
                val angle = measurement(value)
                require(angle <= 360_000u) { "Invalid bearing" }
                bearing = angle % 360_000u
            }
            "accuracy",
            "horizontalAccuracy" -> horizontal = measurement(value)
            "verticalAccuracy" -> vertical = measurement(value)
            "speedAccuracy" -> speedAccuracy = measurement(value)
            "bearingAccuracy" -> bearingAccuracy = measurement(value)
        }
    }

    fun emit(sink: ImportSink) {
        val at = time ?: return sink.undated(location)
        sink.dated(
            Fix(
                location,
                at,
                provider,
                elevation,
                speed,
                bearing,
                horizontal,
                vertical,
                speedAccuracy,
                bearingAccuracy,
            )
        )
    }
}

// gx:Track commonly puts *all* when elements before the first coord. Keep a
// small FIFO in memory; spill full pages to a private, immediately unlinked
// file so an interrupted import cannot leave a timestamp log behind.
private class TrackTimes(private val cache: File) : Closeable {
    private val page = LongArray(4096)
    private var head = 0
    private var tail = 0
    private var stored = 0L
    private var input: DataInputStream? = null
    private var output: DataOutputStream? = null
    val empty
        get() = stored == 0L && head == tail

    fun add(time: Long?) {
        if (tail == page.size) {
            if (output == null) {
                val file = File.createTempFile("kml", null, cache)
                try {
                    output = DataOutputStream(file.outputStream().buffered())
                    input = DataInputStream(file.inputStream().buffered())
                } finally {
                    check(file.delete()) { "Cannot unlink temporary KML data" }
                }
            }
            val out = output!!
            for (i in head until tail) out.writeLong(page[i])
            out.flush()
            stored += tail - head
            head = 0
            tail = 0
        }
        page[tail++] = time ?: Long.MIN_VALUE
    }

    fun next(): Long? {
        val value =
            when {
                stored > 0 -> {
                    stored--
                    input!!.readLong()
                }
                head < tail -> page[head++]
                else -> return null
            }
        if (head == tail) {
            head = 0
            tail = 0
        }
        return value.takeUnless { it == Long.MIN_VALUE }
    }

    override fun close() {
        try {
            output?.close()
        } finally {
            input?.close()
        }
    }
}
