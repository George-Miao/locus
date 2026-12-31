package dev.miao.locus

import android.content.ContentResolver
import android.content.Context
import android.net.Uri
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.io.FilterInputStream
import java.io.InputStream
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.ensureActive

internal enum class FileAction(val request: Int, val icon: Glyph, val title: String) {
    IMPORT(130, Glyph.Import, "Importing file"),
    FOLDER(131, Glyph.Files, "Importing folder"),
    RESTORE(132, Glyph.Restore, "Restoring backup"),
    GPX(133, Glyph.Export, "Exporting GPX"),
    LOCAL(134, Glyph.Backup, "Backing up device"),
    ACCOUNT(135, Glyph.Cloud, "Backing up account"),
}

typealias ReportProgress = (completed: Long, total: Long) -> Unit

// The picker grant and the work belong to one transfer, not one screen rotation.
internal class FileTransfers : ViewModel() {
    var current by mutableStateOf<Task?>(null)

    fun start(
        context: Context,
        profile: String,
        action: FileAction,
        uri: Uri,
        foreign: Boolean = false,
    ) {
        if (current == null)
            current =
                Task(viewModelScope, context.applicationContext, profile, action, uri, foreign)
    }

    class Task(
        scope: CoroutineScope,
        app: Context,
        val profile: String,
        val action: FileAction,
        val uri: Uri,
        foreign: Boolean,
    ) {
        var fraction by mutableStateOf<Float?>(null)
            private set

        val result =
            scope.async(Dispatchers.IO) {
                val report: ReportProgress = { done, total ->
                    ensureActive()
                    if (total > 0) {
                        val value = (done.toFloat() / total).coerceIn(0f, 1f)
                        val previous = fraction
                        if (previous == null || value >= previous + 0.005f || value == 1f)
                            fraction = value
                    }
                }
                when (action) {
                    FileAction.IMPORT,
                    FileAction.FOLDER -> Archive.importFile(app, profile, uri, report)
                    FileAction.RESTORE ->
                        app.contentResolver.measuredInput(uri, report).use {
                            Archive.restore(app, profile, it, foreign)
                        }
                    else -> {
                        requireNotNull(app.contentResolver.openOutputStream(uri, "wt")).use {
                            if (action == FileAction.GPX)
                                Archive.gpx(History.db(app, profile), it, report)
                            else
                                Archive.write(
                                    app,
                                    profile,
                                    it,
                                    action == FileAction.ACCOUNT,
                                    report,
                                )
                        }
                        "Export complete"
                    }
                }
            }
    }
}

internal fun ContentResolver.measuredInput(uri: Uri, report: ReportProgress?): InputStream {
    if (report == null) return requireNotNull(openInputStream(uri)) { "Cannot open file" }
    val file = requireNotNull(openAssetFileDescriptor(uri, "r")) { "Cannot open file" }
    val size = file.length
    return Metered(file.createInputStream(), size, report)
}

// Meter the underlying document, before buffering, decompression or mark/reset.
internal class Metered(
    stream: InputStream,
    private val total: Long,
    private val update: ReportProgress,
) : FilterInputStream(stream) {
    private var bytes = 0L
    private var last = 0L

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
        val n = super.read(buffer, offset, length)
        if (n > 0) bytes += n
        val now = SystemClock.elapsedRealtime()
        if (now - last > 100 || bytes == total) {
            last = now
            update(bytes, total)
        }
        return n
    }
}
