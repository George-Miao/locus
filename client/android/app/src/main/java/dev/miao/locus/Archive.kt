package dev.miao.locus

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import android.util.Base64
import androidx.core.database.sqlite.transaction
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.util.UUID
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream
import org.json.JSONArray
import org.json.JSONObject
import org.locus.bindings.*

/** Each file import has its own ID. Independent track segments get distinct streams. */
private class Imported(private val db: SQLiteDatabase) {
    private val id = UUID.randomUUID().mostSignificantBits.and(Long.MAX_VALUE).coerceAtLeast(1L)
    private val rules = History.permanent(db)
    private var stream: String? = null
    private var next = 0L
    private val undated = streamId()
    var count = 0L
        private set

    var skipped = 0L
        private set

    private fun register(key: String, shapes: List<Shape>) {
        History.apply(db, edit("import", shapes).put("stream", key).put("import", id))
    }

    fun track(fixes: List<Fix>, startsTrack: Boolean) {
        if (fixes.isEmpty()) return
        if (startsTrack || stream == null) {
            stream = streamId().also { register(it, emptyList()) }
            next = 0L
        }
        val saved = sealFrames(stream!!, id, next, fixes).sumOf { History.append(db, it, rules) }
        next += fixes.size
        count += saved
        skipped += fixes.size - saved
    }

    fun coverage(shapes: List<Shape>) {
        for (batch in shapes.chunked(1024)) {
            register(undated, batch)
            count += batch.size
        }
    }
}

object Archive {
    fun importFile(context: Context, profile: String, uri: Uri) =
        History.db(context, profile).transaction {
            val imported = Imported(this)
            Exchange.readChunks(context, uri, imported::track, imported::coverage)
            require(imported.count + imported.skipped > 0) { "No locations found" }
            "Imported ${imported.count} positions" + skippedMessage(imported.skipped)
        }

    fun gpx(db: SQLiteDatabase, output: OutputStream) = db.transaction {
        History.seal(this)
        Exchange.write(
            output,
            History.frames(this).map { inspectFrame(it).fixes }.filter { it.isNotEmpty() },
        )
    }

    private fun DataOutputStream.block(bytes: ByteArray) {
        writeInt(bytes.size)
        write(bytes)
    }

    private fun DataInputStream.block(): ByteArray {
        val size = readInt()
        require(size in 0..8388608) { "Invalid backup record length" }
        return ByteArray(size).also { readFully(it) }
    }

    fun write(context: Context, profile: String, output: OutputStream, account: Boolean) {
        val identity = Profiles.identity(context, profile)
        val remote = if (account) Remote(context, profile) else null
        if (account) Sync.run(context, profile)
        ZipOutputStream(output.buffered()).use { zip ->
            zip.putNextEntry(ZipEntry("locus"))
            val data = DataOutputStream(zip)
            data.block(JSONObject().put("identity", identity?.json()).toString().toByteArray())
            if (remote == null) {
                History.db(context, profile).transaction {
                    History.seal(this)
                    History.edits(this).forEach { data.block(it.toString().toByteArray()) }
                    data.writeInt(0)
                    History.frames(this).forEach { data.block(it) }
                }
            } else {
                val state = remote.post("changes", JSONObject().put("after", 0))
                val revision = state.getLong("revision")
                state.getJSONArray("edits").objects().forEach {
                    data.block(it.toString().toByteArray())
                }
                data.writeInt(0)
                var after = 0L
                do {
                    val page =
                        remote.post(
                            "backup",
                            JSONObject().put("after", after).put("revision", revision),
                        )
                    check(page.getLong("revision") == revision) { "Account changed during export" }
                    val frames = page.getJSONArray("frames")
                    for (i in 0 until frames.length()) data.block(
                        Base64.decode(frames.getString(i), Base64.DEFAULT)
                    )
                    after = page.optLong("after", 0L)
                } while (after != 0L)
            }
            data.writeInt(0)
            zip.closeEntry()
        }
    }

    class DifferentAccount : Exception("This backup belongs to another profile")

    private fun skippedMessage(count: Long) =
        if (count == 0L) "" else ". Skipped $count previously deleted fixes."

    fun restore(
        context: Context,
        profile: String,
        input: InputStream,
        allowForeign: Boolean,
    ): String {
        var skipped = 0L
        val db = History.db(context, profile)
        ZipInputStream(input.buffered()).use { zip ->
            require(zip.nextEntry?.name == "locus") { "Not a Locus backup" }
            val data = DataInputStream(zip)
            val identity =
                JSONObject(data.block().decodeToString())
                    .optJSONObject("identity")
                    ?.let(Identity::read)
            val foreign = identity != null && identity != Profiles.identity(context, profile)
            if (foreign && !allowForeign) throw DifferentAccount()
            db.transaction {
                History.seal(this)
                // A restored writer never resumes at a previously issued sequence.
                execSQL("DELETE FROM open_track")
                val edits = JSONArray()
                while (true) {
                    val body = data.block()
                    if (body.isEmpty()) break
                    val operation = JSONObject(body.decodeToString())
                    if (foreign) edits.put(operation)
                    else History.apply(this, operation, restored = true)
                }
                val imported = if (foreign) Imported(this) else null
                val masks = edits.toString()
                val rules = History.permanent(this)
                if (imported != null) {
                    visibleCoverage(masks).chunked(1024).forEach { chunk ->
                        imported.coverage(chunk.map { Shape(listOf(it), 0.0, false) })
                    }
                }
                while (true) {
                    val frame = data.block()
                    if (frame.isEmpty()) break
                    if (imported != null) {
                        visibleRuns(frame, masks).forEach { imported.track(it, true) }
                        continue
                    }
                    val info = inspectFrame(frame)
                    val next = scalar("SELECT max(next) FROM frames WHERE stream=?", info.stream)
                    if (info.next <= next) {
                        if (rules != "[]")
                            skipped +=
                                info.fixes.size -
                                    redactFrame(frame, rules).sumOf { inspectFrame(it).fixes.size }
                        continue
                    }
                    require(info.first == next) { "Incomplete history stream" }
                    skipped += info.fixes.size - History.append(this, frame, rules)
                }
                if (imported != null) skipped += imported.skipped
                // Reading the ZIP entry to EOF verifies its CRC before committing.
                require(data.read() == -1 && zip.nextEntry == null) { "Unexpected backup contents" }
            }
        }
        Sync.urgent(context, profile)
        return "Backup merged" + skippedMessage(skipped)
    }
}
