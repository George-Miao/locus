package dev.miao.locus

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import java.io.OutputStream
import java.math.BigDecimal
import java.time.Instant
import org.locus.bindings.Fix

object Exchange {
    // Call on a worker thread in one import transaction. The Boolean is true only
    // for the first batch of each continuous dated track, not every storage frame.
    fun readChunks(
        context: Context,
        uri: Uri,
        track: (fixes: List<Fix>, startsTrack: Boolean) -> Unit,
        coverage: (List<Shape>) -> Unit,
    ) {
        val sink = ImportSink(track, coverage)
        val resolver = context.contentResolver
        if (DocumentsContract.isTreeUri(uri) && !DocumentsContract.isDocumentUri(context, uri)) {
            FogReader(sink).folder(resolver, uri)
        } else {
            requireNotNull(resolver.openInputStream(uri)) { "Cannot open import" }
                .buffered()
                .use { input ->
                    input.mark(2)
                    val first = input.read()
                    val second = input.read()
                    input.reset()
                    when {
                        first == 'P'.code && second == 'K'.code -> FogReader(sink).archive(input)
                        first == 0x78 -> {
                            val name =
                                if (uri.scheme == "content") {
                                    resolver
                                        .query(
                                            uri,
                                            arrayOf(OpenableColumns.DISPLAY_NAME),
                                            null,
                                            null,
                                            null,
                                        )
                                        ?.use { if (it.moveToFirst()) it.getString(0) else null }
                                } else null
                            FogReader(sink).single(input, name ?: uri.lastPathSegment.orEmpty())
                        }
                        else -> TrackXml(sink, context.cacheDir).read(input)
                    }
                }
        }
        sink.finish()
    }

    // Every list is a separate surviving run. Never bridge a deletion or a
    // stream boundary, and never turn an undated map edit into a track point.
    fun write(output: OutputStream, tracks: Sequence<List<Fix>>) {
        val xml = output.bufferedWriter()
        xml.write("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
        xml.write(
            "<gpx version=\"1.1\" creator=\"Locus\" xmlns=\"http://www.topografix.com/GPX/1/1\" xmlns:locus=\"urn:dev.miao.locus:gpx\">\n"
        )
        for (track in tracks) {
            if (track.isEmpty()) continue
            xml.write("<trk><trkseg>\n")
            for (fix in track) {
                val lat = decimal(fix.point.latE7.toLong(), 7)
                val lon = decimal(fix.point.lonE7.toLong(), 7)
                xml.write("<trkpt lat=\"$lat\" lon=\"$lon\">")
                fix.altitudeMm?.let { xml.write("<ele>${decimal(it.toLong(), 3)}</ele>") }
                xml.write("<time>${Instant.ofEpochMilli(fix.timeMs)}</time>")
                xml.write("<extensions><locus:provider>${fix.provider.name}</locus:provider>")
                fun field(name: String, value: UInt?) {
                    if (value != null)
                        xml.write("<locus:$name>${decimal(value.toLong(), 3)}</locus:$name>")
                }
                field("speed", fix.speedMmS)
                field("bearing", fix.bearingMdeg)
                field("horizontalAccuracy", fix.horizontalMm)
                field("verticalAccuracy", fix.verticalMm)
                field("speedAccuracy", fix.speedAccuracyMmS)
                field("bearingAccuracy", fix.bearingAccuracyMdeg)
                xml.write("</extensions></trkpt>\n")
            }
            xml.write("</trkseg></trk>\n")
        }
        xml.write("</gpx>\n")
        xml.flush()
    }

    private fun decimal(value: Long, scale: Int) = BigDecimal.valueOf(value, scale).toPlainString()
}
