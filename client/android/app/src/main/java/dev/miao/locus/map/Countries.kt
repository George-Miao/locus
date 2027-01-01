package dev.miao.locus

import android.content.res.AssetManager
import java.nio.ByteBuffer

// Natural Earth map units, packed by client/android/countries.py. No network geocoding.
internal class Countries(assets: AssetManager) {
    private val bytes by lazy { assets.open("atlas/countries.bin").use { it.readBytes() } }

    fun at(latitude: Double, longitude: Double): String? {
        val data = ByteBuffer.wrap(bytes)
        while (data.hasRemaining()) {
            val end = data.int
            val west = data.float
            val east = data.float
            val south = data.float
            val north = data.float
            if (longitude < west || longitude > east || latitude < south || latitude > north) {
                data.position(end)
                continue
            }
            val iso = data.position()
            data.position(iso + 2)
            // Count crossings across all rings so enclaves cut holes in the outer country.
            var inside = false
            while (data.position() < end) {
                val count = data.int
                var x = data.float
                var y = data.float
                repeat(count - 1) {
                    val nextX = data.float
                    val nextY = data.float
                    if (
                        (y > latitude) != (nextY > latitude) &&
                            longitude < x + (latitude - y) * (nextX - x) / (nextY - y)
                    ) {
                        inside = !inside
                    }
                    x = nextX
                    y = nextY
                }
            }
            if (inside) return String(bytes, iso, 2, Charsets.US_ASCII)
        }
        return null
    }
}
