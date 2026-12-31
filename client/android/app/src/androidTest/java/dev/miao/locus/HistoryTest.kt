package dev.miao.locus

import android.net.Uri
import androidx.core.database.sqlite.transaction
import androidx.test.platform.app.InstrumentationRegistry
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.UUID
import java.util.zip.DeflaterOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import org.junit.Assert.*
import org.junit.Test
import org.locus.bindings.Coordinates
import org.locus.bindings.Fix
import org.locus.bindings.Provider
import org.locus.bindings.inspectFrame

class HistoryTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val profile = UUID.randomUUID().toString()
    private val db = History.db(context, profile)

    private fun map(raw: Boolean = false) =
        dots(History.local(db, Viewport(emptyList(), 22).query(null, raw).toString()))

    private fun point(lat: Int, time: Long) =
        Fix(
            Coordinates(lat, 12345678),
            time,
            Provider.GPS,
            null,
            null,
            null,
            3000u,
            null,
            null,
            null,
        )

    @Test
    fun mergeDoesNotRestoreDeletedSamplesOrDuplicateStagedFrames() {
        val first = point(80000000, 299999L)
        val second = point(70000000, 300000L)
        History.record(context, first, profile)
        History.record(context, second, profile)
        assertEquals(2, map().size)
        val archive =
            ByteArrayOutputStream()
                .also { Archive.write(context, profile, it, false) }
                .toByteArray()
        db.transaction { History.apply(this, edit("delete", period = Period(299999, 300000))) }
        repeat(2) {
            val report = Archive.restore(context, profile, archive.inputStream(), false)
            assertTrue(report.contains("Skipped 1"))
        }
        assertEquals(listOf(second), History.frames(db).flatMap { inspectFrame(it).fixes }.toList())
        assertEquals(1, map(true).size)
        assertEquals(second.point, History.latest(db))
        val restored = UUID.randomUUID().toString()
        try {
            Archive.restore(
                context,
                restored,
                archive.copyOf(archive.size / 2).inputStream(),
                false,
            )
            fail("Truncated backup accepted")
        } catch (_: java.io.IOException) {
            assertTrue(History.frames(History.db(context, restored)).none())
        }
    }

    @Test
    fun lateSamplesCannotMoveTheMarkerBackOrRevealDeletedHistory() {
        val recent = point(70000000, 5000)
        val old = point(80000000, 2000)
        History.record(context, recent, profile)
        History.finishTrack(context, profile)
        History.record(context, old, profile)
        assertEquals(recent.point, History.latest(db))
        History.finishTrack(context, profile)
        assertEquals(recent.point, History.latest(db))
        val query = Viewport(emptyList(), 22).query(Period(2000, 5000), true)
        assertEquals(old.point.latE7, dots(History.local(db, query.toString())).single().latE7)
        db.transaction { History.apply(this, edit("delete", period = Period(5000, 9000))) }
        History.record(context, recent, profile)
        assertEquals(old.point, History.latest(db))
        assertEquals(old.point.latE7, map(true).single().latE7)
    }

    @Test
    fun visualEraseAndUndoLeaveGpxUntouched() {
        val fix = point(12000000, 1234567L)
        History.record(context, fix, profile)
        val mask = edit("erase", listOf(Shape(listOf(fix.point), 15.0, false)))
        db.transaction { History.apply(this, mask) }
        assertTrue(map().isEmpty())
        assertEquals(1, map(true).size)
        val out = ByteArrayOutputStream()
        Archive.gpx(db, out)
        val file = File.createTempFile("trip", ".gpx", context.cacheDir)
        try {
            file.writeBytes(out.toByteArray())
            val tracks = mutableListOf<Fix>()
            Exchange.readChunks(
                context,
                Uri.fromFile(file),
                { fixes, _ -> tracks.addAll(fixes) },
                { fail("Unexpected undated data") },
            )
            assertEquals(listOf(fix), tracks)
        } finally {
            file.delete()
        }
        db.transaction { History.apply(this, edit("undo").put("target", mask.getString("id"))) }
        assertEquals(1L, map().single().count)
    }

    @Test
    fun duplicateKmlImportsAreIndependentlyRemovableAndFogCellsGiveOneVisit() {
        val file = File.createTempFile("trip", ".kml", context.cacheDir)
        try {
            file.writeText(
                "<kml><Placemark><Point><coordinates>10,10</coordinates></Point></Placemark></kml>"
            )
            repeat(2) { Archive.importFile(context, profile, Uri.fromFile(file)) }
            val imports = History.edits(db)
            assertNotEquals(imports.first().getLong("import"), imports.last().getLong("import"))
            for (op in imports) {
                assertEquals(1L, map().single().count)
                db.transaction {
                    History.apply(
                        this,
                        edit("remove")
                            .put("stream", op.getString("stream"))
                            .put("import", op.getLong("import")),
                    )
                }
            }
            assertTrue(map().isEmpty())
            ZipOutputStream(file.outputStream()).use { zip ->
                zip.putNextEntry(ZipEntry("Sync/cfcdoee"))
                val tile = ByteArray(32768 + 515)
                tile[0] = 1
                tile[32768] = 0x80.toByte()
                DeflaterOutputStream(zip).apply {
                    write(tile)
                    finish()
                }
                zip.closeEntry()
            }
            Archive.importFile(context, profile, Uri.fromFile(file))
            assertEquals(1L, map().single().count)
            assertTrue(map(true).isEmpty())
        } finally {
            file.delete()
        }
    }
}
