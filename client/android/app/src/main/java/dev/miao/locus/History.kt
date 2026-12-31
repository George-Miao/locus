package dev.miao.locus

import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import androidx.core.database.sqlite.transaction
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.MutableSharedFlow
import org.json.JSONArray
import org.json.JSONObject
import org.locus.bindings.*

private typealias DB = SQLiteDatabase

internal fun <T> DB.rows(sql: String, vararg args: String, read: (Cursor) -> T): List<T> =
    rawQuery(sql, args).use { cursor ->
        buildList { while (cursor.moveToNext()) add(read(cursor)) }
    }

internal fun DB.scalar(sql: String, vararg args: String): Long =
    rawQuery(sql, args).use { if (it.moveToFirst()) it.getLong(0) else 0L }

private class Journal(context: Context, profile: String) :
    SQLiteOpenHelper(context, "history-$profile.db", null, 2) {
    init {
        setWriteAheadLoggingEnabled(true)
    }

    override fun onCreate(db: DB) {
        db.execSQL("CREATE TABLE open_track (stream TEXT PRIMARY KEY, next INTEGER NOT NULL)")
        db.execSQL(
            "CREATE TABLE staging (id INTEGER PRIMARY KEY, time INTEGER NOT NULL, body BLOB NOT NULL)"
        )
        db.execSQL(
            "CREATE TABLE frames (stream TEXT, first INTEGER, next INTEGER NOT NULL, body BLOB NOT NULL, sent INTEGER NOT NULL, begin_ms INTEGER, end_ms INTEGER, PRIMARY KEY(stream,first))"
        )
        db.execSQL("CREATE INDEX latest ON frames(end_ms)")
        db.execSQL("CREATE INDEX pending ON frames(sent,stream,first)")
        db.execSQL(
            "CREATE TABLE edits (id TEXT PRIMARY KEY, kind TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL, runs BLOB)"
        )
        db.execSQL("CREATE INDEX edit_kind ON edits(kind)")
        db.execSQL(
            "CREATE TABLE state (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, generation INTEGER NOT NULL)"
        )
        db.execSQL("INSERT INTO state VALUES (1,0,0)")
        db.execSQL(
            "CREATE TABLE cache (query TEXT, remote INTEGER, revision INTEGER, stamp INTEGER, part INTEGER, body BLOB, PRIMARY KEY(query,remote,part))"
        )
    }

    override fun onUpgrade(db: DB, oldVersion: Int, newVersion: Int) {
        // Existing edits keep their original JSON, IDs and sync receipts.
        db.execSQL("ALTER TABLE edits ADD COLUMN runs BLOB")
        db.execSQL("CREATE INDEX edit_kind ON edits(kind)")
    }
}

object History {
    internal val updated =
        MutableSharedFlow<String>(
            extraBufferCapacity = 1,
            onBufferOverflow = BufferOverflow.DROP_OLDEST,
        )
    private val journals = mutableMapOf<String, Journal>()

    private class Snapshot(val db: DB) {
        val edits = MapEdits()
        var last = 0L
    }

    private var snapshot: Snapshot? = null
    private val EMPTY = ByteArray(0)

    fun db(context: Context, profile: String = Profiles.current(context)): DB =
        synchronized(journals) {
            journals
                .getOrPut(profile) { Journal(context.applicationContext, profile) }
                .writableDatabase
        }

    @Synchronized
    internal fun remove(context: Context, profile: String) {
        synchronized(journals) {
            val name = "history-$profile.db"
            if (snapshot?.db?.path == context.getDatabasePath(name).path) {
                snapshot?.edits?.destroy()
                snapshot = null
            }
            journals.remove(profile)?.close()
            check(!context.getDatabasePath(name).exists() || context.deleteDatabase(name)) {
                "Could not remove local history"
            }
        }
    }

    internal fun evictCaches(context: Context) {
        for (profile in Profiles.list(context)) {
            val journal = db(context, profile)
            journal.execSQL("DELETE FROM cache")
        }
    }

    private fun invalidate(db: DB, remote: Boolean = false) {
        db.execSQL("UPDATE state SET generation=generation+1")
        db.execSQL(if (remote) "DELETE FROM cache" else "DELETE FROM cache WHERE remote=0")
    }

    fun record(context: Context, fix: Fix, profile: String = Profiles.current(context)) =
        db(context, profile)
            .transaction {
                val last = scalar("SELECT time FROM staging ORDER BY id DESC LIMIT 1")
                if (
                    fix.timeMs < last ||
                        Math.floorDiv(last, 300000L) != Math.floorDiv(fix.timeMs, 300000L) ||
                        scalar("SELECT count(*) FROM staging") >= 4096
                )
                    seal(this)
                if (fix.timeMs < last) execSQL("DELETE FROM open_track")
                if (scalar("SELECT count(*) FROM open_track") == 0L)
                    execSQL("INSERT INTO open_track VALUES (?,0)", arrayOf(streamId()))
                execSQL(
                    "INSERT INTO staging(time,body) VALUES (?,?)",
                    arrayOf(fix.timeMs, encodeChunk(listOf(fix))),
                )
                invalidate(this)
            }
            .also { updated.tryEmit(profile) }

    fun finishTrack(context: Context, profile: String = Profiles.current(context)) =
        db(context, profile)
            .transaction {
                seal(this)
                execSQL("DELETE FROM open_track")
            }
            .also { updated.tryEmit(profile) }

    private fun staged(db: DB): List<ByteArray> {
        val open =
            db.rows("SELECT stream,next FROM open_track") { it.getString(0) to it.getLong(1) }
                .firstOrNull() ?: return emptyList()
        val fixes =
            db.rows("SELECT body FROM staging ORDER BY id") { decodeChunk(it.getBlob(0)).single() }
        return sealFrames(open.first, null, open.second, fixes)
    }

    fun seal(db: DB) {
        val frames = staged(db)
        if (frames.isEmpty()) return
        val rules = permanent(db)
        frames.forEach { append(db, it, rules) }
        db.execSQL("UPDATE open_track SET next=?", arrayOf(inspectFrame(frames.last()).next))
        db.execSQL("DELETE FROM staging")
    }

    fun editHeaders(db: DB) =
        db.rows("SELECT CAST(body AS BLOB) FROM edits ORDER BY rowid") {
            JSONObject(editHeader(it.getBlob(0)))
        }

    // Keyset scans keep CursorWindow refills from rescanning long journals.
    // The upper bound belongs to the same snapshot as the frames and staging.
    private fun scan(db: DB, after: Long, end: Long, visit: (Cursor) -> Unit) {
        var last = after
        while (last < end) {
            db.rawQuery(
                    "SELECT rowid,CAST(body AS BLOB),runs FROM edits WHERE rowid>? AND rowid<=? ORDER BY rowid LIMIT 32",
                    arrayOf(last.toString(), end.toString()),
                )
                .use { rows ->
                    check(rows.moveToFirst()) { "Missing history edits" }
                    do {
                        visit(rows)
                        last = rows.getLong(0)
                    } while (rows.moveToNext())
                }
        }
    }

    private fun wire(row: Cursor): ByteArray {
        val body = row.getBlob(1)
        return if (row.isNull(2)) body else expandEdit(body, row.getBlob(2))
    }

    fun forEachEdit(db: DB, visit: (ByteArray) -> Unit) {
        scan(db, 0, db.scalar("SELECT max(rowid) FROM edits")) { visit(wire(it)) }
    }

    fun pendingEdit(db: DB, id: String): ByteArray =
        db.rawQuery("SELECT rowid,CAST(body AS BLOB),runs FROM edits WHERE id=?", arrayOf(id)).use {
            check(it.moveToFirst())
            wire(it)
        }

    fun permanent(db: DB) =
        db.rows("SELECT body FROM edits WHERE kind IN ('delete','remove')") {
                it.getString(0)
            }
            .joinToString(",", "[", "]")

    private fun store(db: DB, frame: ByteArray, sent: Boolean): Int {
        val f = inspectFrame(frame)
        db.execSQL(
            "INSERT INTO frames VALUES (?,?,?,?,?,?,?)",
            arrayOf(
                f.stream,
                f.first,
                f.next,
                frame,
                if (sent) 1 else 0,
                f.fixes.minOfOrNull { it.timeMs },
                f.fixes.maxOfOrNull { it.timeMs },
            ),
        )
        return f.fixes.size
    }

    fun append(db: DB, frame: ByteArray, rules: String): Int {
        val saved =
            if (rules == "[]") store(db, frame, false)
            else redactFrame(frame, rules).sumOf { store(db, it, false) }
        invalidate(db)
        return saved
    }

    private data class StoredFrame(
        val stream: String,
        val first: Long,
        val next: Long,
        val body: ByteArray,
        val sent: Boolean,
    )

    // Redact in key order. Replacements never extend beyond the original range.
    private fun redact(db: DB, rule: String) {
        val rules = "[$rule]"
        var stream = ""
        var first = 0L
        while (true) {
            val batch =
                db.rows(
                    "SELECT stream,first,next,body,sent FROM frames WHERE (stream,first)>=(?,?) ORDER BY stream,first LIMIT 32",
                    stream,
                    first.toString(),
                ) {
                    StoredFrame(
                        it.getString(0),
                        it.getLong(1),
                        it.getLong(2),
                        it.getBlob(3),
                        it.getInt(4) != 0,
                    )
                }
            if (batch.isEmpty()) break
            for (row in batch) {
                stream = row.stream
                first = row.next
                val parts = redactFrame(row.body, rules)
                if (parts.size == 1 && parts.single().contentEquals(row.body)) continue
                db.execSQL(
                    "DELETE FROM frames WHERE stream=? AND first=?",
                    arrayOf(stream, row.first),
                )
                for (part in parts) store(db, part, row.sent)
            }
        }
    }

    fun apply(db: DB, operation: JSONObject, runs: ByteArray? = null) {
        val id = operation.getString("id")
        val kind = operation.getString("kind")
        if (kind == "paint" || kind == "import") {
            val seen =
                db.rows("SELECT id FROM edits WHERE kind IN ('erase','delete')") { it.getString(0) }
            operation.put("seen", JSONArray(seen))
        }
        val body = operation.toString()
        validateEdit(body)
        apply(db, StoredEdit(id, kind, body, runs), false)
    }

    fun apply(db: DB, edit: StoredEdit, remote: Boolean) {
        val (id, kind, body, runs) = edit
        if (db.scalar("SELECT count(*) FROM edits WHERE id=?", id) != 0L) return
        if (kind == "delete" || kind == "remove") {
            seal(db)
            redact(db, body)
        }
        db.execSQL(
            "INSERT INTO edits VALUES (?,?,?,?,?)",
            arrayOf(id, kind, body, if (remote) 1 else 0, runs),
        )
        invalidate(db, true)
    }

    fun change(context: Context, operations: List<JSONObject>) {
        val profile = Profiles.current(context)
        db(context, profile).transaction { operations.forEach { apply(this, it) } }
        if (operations.any { it.getString("kind") in listOf("delete", "remove") })
            Sync.urgent(context, profile)
    }

    fun latest(db: DB): Coordinates? =
        db.transaction(exclusive = false) {
            val sealed =
                rows(
                        "SELECT body FROM frames WHERE end_ms IS NOT NULL ORDER BY end_ms DESC LIMIT 1"
                    ) {
                        inspectFrame(it.getBlob(0)).fixes.maxBy { fix -> fix.timeMs }
                    }
                    .firstOrNull()
            val pending =
                if (scalar("SELECT EXISTS(SELECT 1 FROM edits WHERE kind='delete')") == 0L)
                    rows("SELECT body FROM staging ORDER BY id DESC LIMIT 1") {
                            decodeChunk(it.getBlob(0)).single()
                        }
                        .firstOrNull()
                else
                    pendingFrames(this).flatMap { inspectFrame(it).fixes }.maxByOrNull { it.timeMs }
            when {
                sealed == null -> pending?.point
                pending == null || sealed.timeMs > pending.timeMs -> sealed.point
                else -> pending.point
            }
        }

    private fun pendingFrames(db: DB): List<ByteArray> {
        val pending = staged(db)
        if (pending.isEmpty()) return pending
        val rules = permanent(db)
        return if (rules == "[]") pending else pending.flatMap { redactFrame(it, rules) }
    }

    fun frames(db: DB): Sequence<ByteArray> = sequence {
        db.rawQuery("SELECT body FROM frames ORDER BY stream,first", null).use { cursor ->
            while (cursor.moveToNext()) yield(cursor.getBlob(0))
        }
    }

    fun cache(db: DB, query: String, remote: Boolean, revision: Long, result: String) =
        db.transaction {
            val flag = if (remote) 1 else 0
            if (!remote && scalar("SELECT generation FROM state") != revision) return@transaction
            if (remote && (scalar("SELECT revision FROM state") > revision || pendingRemoval(this)))
                return@transaction
            execSQL(
                "DELETE FROM cache WHERE remote=? AND (query=? OR revision<>?)",
                arrayOf(flag, query, revision),
            )
            val now = System.currentTimeMillis()
            val bytes = result.toByteArray()
            // Android CursorWindow cannot hold a large result in one column.
            for (start in bytes.indices step 524288) {
                val part =
                    if (bytes.size <= 524288) bytes
                    else bytes.copyOfRange(start, minOf(start + 524288, bytes.size))
                execSQL(
                    "INSERT INTO cache VALUES (?,?,?,?,?,?)",
                    arrayOf<Any>(query, flag, revision, now, start, part),
                )
            }
            execSQL(
                "DELETE FROM cache WHERE stamp < (SELECT DISTINCT stamp FROM cache ORDER BY stamp DESC LIMIT 1 OFFSET 31)"
            )
        }

    fun pendingRemoval(db: DB) =
        db.scalar(
            "SELECT count(*) FROM edits WHERE sent=0 AND kind IN ('delete','remove','erase','undo')"
        ) > 0L

    fun cached(db: DB, query: String, remote: Boolean): Pair<Long, String>? {
        val parts =
            db.rows(
                "SELECT stamp,body FROM cache WHERE query=? AND remote=? ORDER BY part",
                query,
                if (remote) "1" else "0",
            ) {
                it.getLong(0) to it.getBlob(1)
            }
        if (parts.isEmpty()) return null
        val output = java.io.ByteArrayOutputStream()
        parts.forEach { output.write(it.second) }
        return parts.first().first to output.toString("UTF-8")
    }

    @Synchronized
    fun local(db: DB, query: String): String {
        cached(db, query, false)?.let {
            return it.second
        }
        val filter = JSONObject(query)
        // Sealing moves fixes between tables. Capture both sides of that move at one
        // generation, then release the writer before native density computation.
        val (generation, end, input) =
            db.transaction(exclusive = false) {
                // Density needs observations preceding the interval for overlapping visits.
                val frames =
                    if (filter.optBoolean("raw") && filter.has("start") && filter.has("end")) {
                        rows(
                                "SELECT body FROM frames WHERE end_ms>=? AND begin_ms<?",
                                filter.getString("start"),
                                filter.getString("end"),
                            ) {
                                it.getBlob(0)
                            }
                            .toMutableList()
                    } else frames(this).toMutableList()
                frames.addAll(pendingFrames(this))
                Triple(
                    scalar("SELECT generation FROM state"),
                    scalar("SELECT max(rowid) FROM edits"),
                    frames,
                )
            }
        // Edits are immutable and append-only. Keep one native index, not a
        // second copy of the journal for every pan, zoom or recorded fix.
        val view =
            snapshot?.takeIf { it.db === db }
                ?: run {
                    snapshot?.edits?.destroy()
                    Snapshot(db).also { snapshot = it }
                }
        scan(db, view.last, end) { row ->
            view.edits.append(row.getBlob(1), if (row.isNull(2)) EMPTY else row.getBlob(2))
            view.last = row.getLong(0)
        }
        val result = view.edits.render(query, input)
        cache(db, query, false, generation, result)
        return result
    }
}
