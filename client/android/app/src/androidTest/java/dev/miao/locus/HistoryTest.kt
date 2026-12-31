package dev.miao.locus

import android.net.Uri
import androidx.core.database.sqlite.transaction
import androidx.test.platform.app.InstrumentationRegistry
import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.io.File
import java.util.UUID
import java.util.zip.DeflaterOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import okio.Buffer
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.locus.bindings.Coordinates
import org.locus.bindings.Fix
import org.locus.bindings.Provider
import org.locus.bindings.decodeEdit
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
                { _, _ -> fail("Unexpected bitmap") },
            )
            assertEquals(listOf(fix), tracks)
        } finally {
            file.delete()
        }
        db.transaction { History.apply(this, edit("undo").put("target", mask.getString("id"))) }
        assertEquals(1L, map().single().count)
    }

    @Test
    fun streamedEditsAndForeignRestoreRespectLateRemovalAndExactImportIds() {
        val line = Shape(listOf(Coordinates(0, 0), Coordinates(0, 3000)), 0.0, false)
        val stream = streamId()
        val first = edit("import", listOf(line)).put("stream", stream).put("import", Long.MAX_VALUE)
        val keep =
            edit("import", listOf(Shape(listOf(Coordinates(10000, 0)), 0.0, false)))
                .put("stream", stream)
                .put("import", Long.MAX_VALUE - 1)
        val remove = edit("remove").put("stream", stream).put("import", Long.MAX_VALUE)
        val response = Buffer().writeUtf8("""{"edits":[$first,$keep,$remove],"revision":3}""")
        EditSpool(context.cacheDir).use { staged ->
            assertEquals(3L, readChanges(response, staged::add))
            db.transaction { staged.forEach { History.apply(this, decodeEdit(it), remote = true) } }
        }
        val expected = map().single()
        assertTrue(expected.latE7 > 9000)
        val pending = JSONObject(History.pendingEdit(db, first.getString("id")).decodeToString())
        assertEquals(Long.MAX_VALUE, pending.getLong("import"))
        val points = pending.getJSONArray("shapes").getJSONObject(0).getJSONArray("points")
        assertEquals(3000, points.getJSONObject(1).getInt("lon_e7"))

        val output = ByteArrayOutputStream()
        ZipOutputStream(output).use { zip ->
            zip.putNextEntry(ZipEntry("locus"))
            val data = DataOutputStream(zip)
            val identity = Identity("https://account.invalid", "issuer", "subject")
            fun block(bytes: ByteArray) {
                data.writeInt(bytes.size)
                data.write(bytes)
            }
            block(JSONObject().put("identity", identity.json()).toString().toByteArray())
            History.forEachEdit(db, ::block)
            data.writeInt(0)
            data.writeInt(0)
        }
        val destination = UUID.randomUUID().toString()
        try {
            Archive.restore(context, destination, output.toByteArray().inputStream(), true)
            val other = History.db(context, destination)
            val query = Viewport(emptyList(), 22).query(null, false).toString()
            assertEquals(listOf(expected), dots(History.local(other, query)))
            assertTrue(History.editHeaders(other).all { it.getString("kind") == "import" })
        } finally {
            History.remove(context, destination)
            History.remove(context, profile)
        }
    }

    @Test
    fun denseFogAndSavedStrokesRedrawAtWorldZoomAndSurviveBackup() {
        val file = File.createTempFile("dense", ".zip", context.cacheDir)
        try {
            // Alternating bits force 294912 separate runs, even at the same latitude.
            ZipOutputStream(file.outputStream()).use { zip ->
                zip.putNextEntry(ZipEntry("Sync/cfcdoee"))
                val tile = ByteArray(32768 + 144 * 515)
                repeat(144) {
                    tile[it * 2] = (it + 1).toByte()
                    tile.fill(0x55, 32768 + it * 515, 32768 + it * 515 + 512)
                }
                DeflaterOutputStream(zip).apply {
                    write(tile)
                    finish()
                }
                zip.closeEntry()
            }
            Archive.importFile(context, profile, Uri.fromFile(file))
            val world = Viewport(emptyList(), 9).query(null, false).toString()
            val fog = dots(History.local(db, world)).single()
            assertEquals(1L, fog.count)
            // A pre-upgrade import is a normal edit with inline shapes.
            val old =
                edit("import", listOf(Shape(listOf(Coordinates(0, 0)), 0.0, false)))
                    .put("import", 42L)
                    .put("stream", streamId())
            db.transaction { History.apply(this, old) }
            val combined = dots(History.local(db, world))
            assertEquals(2, combined.size)
            assertTrue(combined.contains(fog))
            assertTrue(map(true).isEmpty())
            val backup = ByteArrayOutputStream()
            Archive.write(context, profile, backup, false)
            val restored = UUID.randomUUID().toString()
            try {
                Archive.restore(context, restored, backup.toByteArray().inputStream(), false)
                assertEquals(combined, dots(History.local(History.db(context, restored), world)))
                val origin = History.editHeaders(db).first()
                db.transaction {
                    History.apply(
                        this,
                        edit("remove")
                            .put("stream", origin.getString("stream"))
                            .put("import", origin.getLong("import")),
                    )
                }
                assertEquals(combined - fog, dots(History.local(db, world)))
            } finally {
                History.remove(context, restored)
            }
        } finally {
            file.delete()
            History.remove(context, profile)
        }
    }

    @Test
    fun duplicateKmlImportsAreIndependentlyRemovableAndFogCellsGiveOneVisit() {
        val file = File.createTempFile("trip", ".kml", context.cacheDir)
        try {
            file.writeText(
                "<kml><Placemark><Point><coordinates>10,10</coordinates></Point></Placemark></kml>"
            )
            repeat(2) { Archive.importFile(context, profile, Uri.fromFile(file)) }
            val imports = History.editHeaders(db)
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
