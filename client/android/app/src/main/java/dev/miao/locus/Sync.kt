package dev.miao.locus

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import androidx.core.database.sqlite.transaction
import androidx.work.*
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.MutableSharedFlow
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.ResponseBody
import org.json.JSONObject
import org.locus.bindings.decodeEdit

class Rejected(val status: Int) :
    IOException(
        when (status) {
            401 -> "Sign in again to continue sync"
            409 -> "History changed during transfer. Retry to use the new revision."
            else -> "Locus server returned HTTP $status"
        }
    )

class Remote(private val context: Context, private val profile: String) {
    private val server = requireNotNull(Profiles.identity(context, profile)).server.trimEnd('/')

    private fun <T> request(
        path: String,
        bytes: ByteArray,
        type: String,
        read: (ResponseBody) -> T,
    ): T {
        val request =
            Request.Builder()
                .url("$server/$path")
                .apply { require(build().isHttps) }
                .header("Authorization", "Bearer ${Login.token(context, profile)}")
                .post(bytes.toRequestBody(type.toMediaType()))
                .build()
        return http.newCall(request).execute().use { response ->
            if (!response.isSuccessful) throw Rejected(response.code)
            read(requireNotNull(response.body))
        }
    }

    fun post(path: String, json: JSONObject) =
        request(path, json.toString().toByteArray(), "application/json") { JSONObject(it.string()) }

    fun changes(after: Long, visit: (ByteArray) -> Unit): Long =
        request(
            "changes",
            JSONObject().put("after", after).toString().toByteArray(),
            "application/json",
        ) {
            readChanges(it.source(), visit)
        }

    fun edit(body: ByteArray) = request("edit", body, "application/json") { Unit }

    fun upload(bytes: ByteArray) =
        request("upload", bytes, "application/octet-stream") {
            JSONObject(it.string()).getLong("next")
        }

    companion object {
        private val http =
            OkHttpClient.Builder().followRedirects(false).callTimeout(120, TimeUnit.SECONDS).build()
    }
}

object Sync {
    private val locks = ConcurrentHashMap<String, Any>()
    internal val completed =
        MutableSharedFlow<String>(
            extraBufferCapacity = 1,
            onBufferOverflow = BufferOverflow.DROP_OLDEST,
        )

    internal fun forget(context: Context, profile: String) {
        val work = WorkManager.getInstance(context)
        work.cancelUniqueWork("sync-$profile")
        work.cancelUniqueWork("erase-$profile")
        synchronized(locks.getOrPut(profile) { Any() }) {
            History.remove(context, profile)
            context.deleteSharedPreferences("sync-$profile")
        }
    }

    fun prefs(context: Context, profile: String) =
        context.getSharedPreferences("sync-$profile", Context.MODE_PRIVATE)

    private fun data(profile: String, urgent: Boolean) =
        workDataOf("profile" to profile, "urgent" to urgent)

    fun schedule(context: Context, profile: String) {
        if (!Login.signedIn(context, profile)) return
        val prefs = prefs(context, profile)
        val constraints =
            Constraints.Builder()
                .setRequiresBatteryNotLow(true)
                .setRequiredNetworkType(
                    if (prefs.getBoolean("wifi", true)) NetworkType.UNMETERED
                    else NetworkType.CONNECTED
                )
                .setRequiresCharging(prefs.getBoolean("charging", false))
                .build()
        val manager = WorkManager.getInstance(context)
        val periodic =
            PeriodicWorkRequestBuilder<HistoryWorker>(
                    prefs.getLong("minutes", 60L),
                    TimeUnit.MINUTES,
                )
                .setInputData(data(profile, false))
                .setConstraints(constraints)
                .build()
        manager.enqueueUniquePeriodicWork(
            "sync-$profile",
            ExistingPeriodicWorkPolicy.UPDATE,
            periodic,
        )
    }

    fun urgent(context: Context, profile: String) {
        if (!Login.signedIn(context, profile)) return
        val request =
            OneTimeWorkRequestBuilder<HistoryWorker>()
                .setInputData(data(profile, true))
                .setConstraints(
                    Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
                )
                .build()
        WorkManager.getInstance(context)
            .enqueueUniqueWork("erase-$profile", ExistingWorkPolicy.APPEND_OR_REPLACE, request)
    }

    fun run(context: Context, profile: String, urgent: Boolean = false) =
        synchronized(locks.getOrPut(profile) { Any() }) {
            val remote = Remote(context, profile)
            val db = History.db(context, profile)
            val filter = if (urgent) " AND kind IN ('delete','remove')" else ""
            val changes =
                db.rows(
                    "SELECT id FROM edits WHERE sent=0$filter ORDER BY kind NOT IN ('delete','remove'),rowid"
                ) {
                    it.getString(0)
                }
            for (id in changes) {
                remote.edit(History.pendingEdit(db, id))
                db.execSQL("UPDATE edits SET sent=1 WHERE id=?", arrayOf(id))
            }
            pull(context, db, remote)
            if (!urgent) {
                db.transaction { History.seal(this) }
                val pending =
                    db.rows("SELECT stream,max(next) FROM frames WHERE sent=0 GROUP BY stream") {
                        it.getString(0) to it.getLong(1)
                    }
                for ((stream, end) in pending) {
                    var next =
                        remote.post("progress", JSONObject().put("stream", stream)).getLong("next")
                    // An interrupted upload may have committed just before a local erasure split
                    // its frame.
                    fun acknowledge() =
                        db.execSQL(
                            "UPDATE frames SET sent=1 WHERE sent=0 AND stream=? AND next<=?",
                            arrayOf(stream, next),
                        )
                    acknowledge()
                    while (next < end) {
                        val body =
                            db.rows(
                                    "SELECT body FROM frames WHERE stream=? AND first=?",
                                    stream,
                                    next.toString(),
                                ) {
                                    it.getBlob(0)
                                }
                                .single()
                        val accepted = remote.upload(body)
                        check(accepted > next) { "Sync made no progress" }
                        next = accepted
                        acknowledge()
                    }
                }
                pull(context, db, remote)
                prefs(context, profile)
                    .edit()
                    .remove("error")
                    .putLong("last", System.currentTimeMillis())
                    .apply()
            }
            completed.tryEmit(profile)
            Unit
        }

    private fun pull(context: Context, db: SQLiteDatabase, remote: Remote) {
        val after = db.scalar("SELECT revision FROM state")
        EditSpool(context.cacheDir).use { edits ->
            val revision = remote.changes(after, edits::add)
            db.transaction {
                edits.forEach { History.apply(this, decodeEdit(it), remote = true) }
                execSQL("UPDATE state SET revision=?", arrayOf(revision))
                execSQL("DELETE FROM cache WHERE remote=1 AND revision<>?", arrayOf(revision))
            }
        }
    }

    fun map(context: Context, profile: String, query: JSONObject): Pair<Long, String> {
        val db = History.db(context, profile)
        check(!History.pendingRemoval(db)) { "Sync pending edits to refresh account history" }
        val key = query.toString()
        val page =
            try {
                Remote(context, profile).post("map", query)
            } catch (e: IOException) {
                if (e is Rejected) throw e
                return History.cached(db, key, true) ?: throw e
            }
        val revision = page.getLong("revision")
        val body = page.getJSONArray("dots").toString()
        check(!History.pendingRemoval(db) && db.scalar("SELECT revision FROM state") <= revision) {
            "History changed. Refresh the map."
        }
        History.cache(db, key, true, revision, body)
        return System.currentTimeMillis() to body
    }
}

class HistoryWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        val profile = requireNotNull(inputData.getString("profile"))
        if (!Login.signedIn(applicationContext, profile)) return Result.success()
        return try {
            Sync.run(applicationContext, profile, inputData.getBoolean("urgent", false))
            Result.success()
        } catch (e: Exception) {
            Sync.prefs(applicationContext, profile).edit().putString("error", e.message).apply()
            if (e is IOException && (e !is Rejected || e.status >= 500 || e.status == 409))
                Result.retry()
            else Result.failure()
        }
    }
}
