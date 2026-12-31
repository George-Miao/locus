package dev.miao.locus

import android.content.ContentResolver
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.zip.Inflater
import java.util.zip.InflaterInputStream
import java.util.zip.ZipInputStream
import kotlin.math.PI
import kotlin.math.atan
import kotlin.math.roundToInt
import kotlin.math.sinh

private const val BLOCKS = 128 * 128
private const val RECORD_BYTES = 512 + 3
private const val WORLD = 1 shl 22
private const val DIGITS = "olhwjsktri"
private const val CHECK = "eizxdwknmo"

// Fog of World Sync and FWSS use the same zlib-compressed z9 bitmap tiles.
// Format reference: CaviarChen/fog-machine, FowTile.ts and FwssArchive.ts.
internal class FogReader(private val sink: ImportSink) {
    private val header = ByteBuffer.allocate(BLOCKS * 2).order(ByteOrder.LITTLE_ENDIAN)
    private val position = IntArray(BLOCKS)
    private val block = ByteBuffer.allocate(RECORD_BYTES)
    private val md5 = MessageDigest.getInstance("MD5") // Native filename checksum only.

    fun single(input: InputStream, name: String) {
        tile(input, requireNotNull(tileId(name)) { "Invalid Fog of World tile name" })
    }

    fun folder(resolver: ContentResolver, tree: Uri, progress: ReportProgress?) {
        // Count only valid tile documents, including a nested Sync directory.
        // Keep document IDs, never compressed or decoded tiles, between passes.
        val tiles = mutableListOf<Pair<String, Int>>()
        val columns =
            arrayOf(
                Document.COLUMN_DOCUMENT_ID,
                Document.COLUMN_DISPLAY_NAME,
                Document.COLUMN_MIME_TYPE,
            )
        fun scan(parent: String, root: Boolean) {
            val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parent)
            val query = resolver.query(children, columns, null, null, null)
            requireNotNull(query) { "Cannot open Fog of World folder" }
                .use { rows ->
                    while (rows.moveToNext()) {
                        val name = rows.getString(1) ?: continue
                        if (rows.getString(2) == Document.MIME_TYPE_DIR) {
                            if (root && name.equals("Sync", ignoreCase = true))
                                scan(rows.getString(0), false)
                            continue
                        }
                        val id = tileId(name) ?: continue
                        tiles.add(rows.getString(0) to id)
                    }
                }
        }
        scan(DocumentsContract.getTreeDocumentId(tree), true)
        val total = tiles.size.toLong()
        progress?.invoke(0, total)
        for ((index, entry) in tiles.withIndex()) {
            val file = DocumentsContract.buildDocumentUriUsingTree(tree, entry.first)
            requireNotNull(resolver.openInputStream(file)) { "Cannot open Fog of World tile" }
                .use { tile(it, entry.second) }
            progress?.invoke(index + 1L, total)
        }
    }

    fun archive(input: InputStream) {
        ZipInputStream(input).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: break
                val path = entry.name.replace('\\', '/')
                // FWSS: only Model/*/ is full-resolution coverage. Model/#/
                // holds hashes and Model/~/ holds lower-resolution layers.
                val folder = path.substringBeforeLast('/', "").substringAfterLast('/')
                if (folder != "#" && folder != "~" && !path.startsWith("__MACOSX/")) {
                    tileId(path.substringAfterLast('/'))?.let { tile(zip, it) }
                }
                // Bound even the ignored entries. Never extract paths to disk.
                var remaining = 16 * 1024 * 1024
                while (true) {
                    val n = zip.read(header.array())
                    if (n < 0) break
                    remaining -= n
                    require(remaining >= 0) { "Oversized Fog of World archive entry" }
                }
            }
        }
    }

    private fun tileId(filename: String): Int? {
        val name = filename.substringBefore(' ') // iCloud duplicate names
        if (name.length !in 7..12) return null
        var id = 0
        for (i in 4 until name.length - 2) {
            val digit = DIGITS.indexOf(name[i])
            if (digit < 0) return null
            id = id * 10 + digit
        }
        if (
            id >= 512 * 512 ||
                name[name.length - 2] != CHECK[id / 10 % 10] ||
                name.last() != CHECK[id % 10]
        )
            return null
        val hash = md5.digest(id.toString().toByteArray())
        val prefix = (hash[0].toInt() and 255) * 256 + (hash[1].toInt() and 255)
        return if (name.substring(0, 4).toIntOrNull(16) == prefix) id else null
    }

    private fun tile(input: InputStream, id: Int) {
        // Invert the 1-based index once so records can be consumed in file
        // order. No seeking, whole-tile inflation or whole-archive buffering.
        val inflater = Inflater()
        try {
            // The enclosing archive owns input, not this individual member.
            val data = DataInputStream(InflaterInputStream(input, inflater, 8192))
            data.readFully(header.array())
            position.fill(-1)
            var records = 0
            for (i in 0 until BLOCKS) {
                val index = header.getShort(2 * i).toInt()
                if (index == 0) continue
                require(index in 1..BLOCKS && position[index - 1] == -1) {
                    "Invalid Fog of World block index"
                }
                position[index - 1] = i
                records = maxOf(records, index)
            }
            for (index in 0 until records) {
                data.readFully(block.array())
                val cell = position[index]
                if (cell >= 0)
                    bitmap((id % 512 * 128 + cell % 128) * 64, (id / 512 * 128 + cell / 128) * 64)
            }
            require(data.read() == -1 && inflater.finished()) { "Invalid Fog of World tile length" }
        } finally {
            inflater.end()
        }
    }

    private fun bitmap(x: Int, y: Int) {
        for (row in 0 until 64) {
            // The bitmap is MSB-first, unlike the little-endian block index.
            var bits = block.getLong(row * 8)
            if (bits == 0L) continue
            val mercator = PI * (1.0 - 2.0 * (y + row + 0.5) / WORLD)
            val lat = (Math.toDegrees(atan(sinh(mercator))) * 1e7).roundToInt()
            fun center(column: Int) = (((x + column + 0.5) / WORLD * 360 - 180) * 1e7).roundToInt()
            while (bits != 0L) {
                val start = bits.countLeadingZeroBits()
                val length = (bits shl start).inv().countLeadingZeroBits()
                val end = start + length
                val first = center(start)
                sink.bitmapRun(lat, first, if (length == 1) first else center(end - 1), length)
                if (end == 64) break
                bits = bits and (-1L ushr end)
            }
        }
    }
}
