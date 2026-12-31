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
import java.nio.ByteBuffer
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

    private fun register(key: String, shapes: List<Shape>, runs: ByteArray? = null) {
        History.apply(db, edit("import", shapes).put("stream", key).put("import", id), runs = runs)
    }

    fun bitmap(runs: ByteArray, pixels: Int) {
        register(undated, emptyList(), runs)
        count += pixels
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
    fun importFile(context: Context, profile: String, uri: Uri, progress: ReportProgress? = null) =
        History.db(context, profile).transaction {
            val imported = Imported(this)
            Exchange.readChunks(
                context,
                uri,
                imported::track,
                imported::coverage,
                imported::bitmap,
                progress,
            )
            require(imported.count + imported.skipped > 0) { "No locations found" }
            "Imported ${imported.count} positions" + skippedMessage(imported.skipped)
        }

    fun gpx(db: SQLiteDatabase, output: OutputStream, progress: ReportProgress? = null) =
        db.transaction {
            History.seal(this)
            val total = if (progress != null) scalar("SELECT count(*) FROM frames") else 0L
            val frames = History.frames(this)
            var written = 0L
            progress?.invoke(0, total)
            Exchange.write(
                output,
                sequence {
                    for (frame in frames) {
                        yield(inspectFrame(frame).fixes)
                        progress?.invoke(++written, total)
                    }
                },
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

    fun write(
        context: Context,
        profile: String,
        output: OutputStream,
        account: Boolean,
        progress: ReportProgress? = null,
    ) {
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
                    val total =
                        if (progress != null)
                            scalar(
                                "SELECT (SELECT count(*) FROM edits) + (SELECT count(*) FROM frames)"
                            )
                        else 0L
                    var written = 0L
                    fun writeBlock(bytes: ByteArray) {
                        data.block(bytes)
                        progress?.invoke(++written, total)
                    }
                    progress?.invoke(0, total)
                    History.forEachEdit(this, ::writeBlock)
                    data.writeInt(0)
                    History.frames(this).forEach(::writeBlock)
                }
            } else {
                val revision = remote.changes(0) { data.block(it) }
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

    // Removals and undo can follow the import they affect. Collect the masks
    // first, then transfer one bounded batch of visible cells at a time.
    private fun transfer(context: Context, data: DataInputStream, imported: Imported): String {
        val controls = JSONArray()
        fun include(masks: String, addition: ByteArray) {
            val cells = visibleCoverage(masks, addition)
            for (start in cells.indices step 4096) {
                val count = minOf(4096, cells.size - start)
                val batch = ByteBuffer.allocate(count * 12)
                for (i in start until start + count) {
                    val point = cells[i]
                    batch.putInt(point.latE7).putInt(point.lonE7).putInt(point.lonE7)
                }
                imported.bitmap(batch.array(), count)
            }
        }
        EditSpool(context.cacheDir).use { additions ->
            while (true) {
                val body = data.block()
                if (body.isEmpty()) break
                when (JSONObject(editHeader(body)).getString("kind")) {
                    "import",
                    "paint" -> additions.add(body)
                    else -> controls.put(JSONObject(body.decodeToString()))
                }
            }
            val masks = controls.toString()
            additions.forEach { include(masks, it) }
            return masks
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
                val imported = if (foreign) Imported(this) else null
                val masks =
                    if (imported == null) {
                        while (true) {
                            val body = data.block()
                            if (body.isEmpty()) break
                            History.apply(this, decodeEdit(body), remote = false)
                        }
                        "[]"
                    } else transfer(context, data, imported)
                val rules = History.permanent(this)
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
