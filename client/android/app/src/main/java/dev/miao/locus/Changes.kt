package dev.miao.locus

import com.squareup.moshi.JsonReader
import java.io.Closeable
import java.io.File
import java.io.RandomAccessFile
import okio.BufferedSource

// Receive a whole revision before taking the journal writer. The file is
// private and unlinked before the first location is written.
internal class EditSpool(directory: File) : Closeable {
    private val file =
        File.createTempFile("edits", null, directory).let { path ->
            val handle = RandomAccessFile(path, "rw")
            if (!path.delete()) {
                handle.close()
                error("Cannot unlink temporary history")
            }
            handle
        }

    fun add(body: ByteArray) {
        file.writeInt(body.size)
        file.write(body)
    }

    fun forEach(visit: (ByteArray) -> Unit) {
        file.seek(0)
        val end = file.length()
        while (file.filePointer < end) visit(ByteArray(file.readInt()).also { file.readFully(it) })
    }

    override fun close() = file.close()
}

// A changes response can include every edit on the account. Only one edit
// crosses the Kotlin/native boundary at a time. Preserve 64-bit import IDs.
internal fun readChanges(input: BufferedSource, visit: (ByteArray) -> Unit): Long {
    val reader = JsonReader.of(input)
    var revision: Long? = null
    var received = false
    reader.beginObject()
    while (reader.hasNext()) {
        when (reader.nextName()) {
            "revision" -> revision = reader.nextLong()
            "edits" -> {
                reader.beginArray()
                while (reader.hasNext()) {
                    reader.nextSource().use { edit ->
                        require(!edit.request(8388609)) { "Oversized account edit" }
                        visit(edit.readByteArray())
                    }
                }
                reader.endArray()
                received = true
            }
            else -> reader.skipValue()
        }
    }
    reader.endObject()
    check(received && reader.peek() == JsonReader.Token.END_DOCUMENT) {
        "Incomplete account history"
    }
    return checkNotNull(revision)
}
