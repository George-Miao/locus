package dev.miao.locus

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.FrameLayout
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.maps.CameraUpdateFactory
import com.google.android.gms.maps.GoogleMap
import com.google.android.gms.maps.GoogleMapOptions
import com.google.android.gms.maps.MapView as GoogleView
import com.google.android.gms.maps.model.CameraPosition
import com.google.android.gms.maps.model.LatLng
import com.google.android.gms.maps.model.MapColorScheme
import java.io.IOException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import org.locus.bindings.Coordinates
import org.maplibre.android.MapLibre
import org.maplibre.android.camera.CameraPosition as LibrePosition
import org.maplibre.android.camera.CameraUpdateFactory as LibreUpdate
import org.maplibre.android.geometry.LatLng as LibrePoint
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.MapLibreMapOptions
import org.maplibre.android.maps.MapView as LibreView
import org.maplibre.android.maps.Style
import org.maplibre.android.module.http.HttpRequestUtil

private enum class Layer(val label: String, val icon: Glyph, val type: Int) {
    TERRAIN("Google Terrain", Glyph.Terrain, GoogleMap.MAP_TYPE_TERRAIN),
    ROAD("Google Road", Glyph.Road, GoogleMap.MAP_TYPE_NORMAL),
    OFFLINE("Offline atlas", Glyph.Map, GoogleMap.MAP_TYPE_NONE),
}

private enum class MapSheet {
    LAYERS,
    EDIT,
}

@Composable
private fun VisitLegend() {
    val tones = visitColors(LocalDark.current)
    Row(
        Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            "Visits",
            Modifier.weight(1f),
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        for (count in listOf(1, 10, 100)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Box(
                    Modifier.size(12.dp)
                        .background(Color(tones[count]), CircleShape)
                        .border(1.dp, Color.Black.copy(alpha = 0.2f), CircleShape)
                )
                Text(
                    if (count == 100) "100+" else count.toString(),
                    style = MaterialTheme.typography.labelMedium,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }
    }
}

// MapLibre never uses the catalog's HTTP client. Styles, glyphs and tiles all live locally.
private val localOnly by lazy {
    OkHttpClient.Builder().addInterceptor { throw IOException("Local atlas only") }.build()
}

class LocusMap(private val activity: Activity) {
    private val scope: CoroutineScope = MainScope()
    private val root = FrameLayout(activity)
    private var sheet by mutableStateOf<MapSheet?>(null)

    internal lateinit var onViewport: (TrailWindow) -> Unit
    lateinit var onSave: (String, List<Shape>) -> Unit
    lateinit var preview: (List<Shape>) -> List<Coordinates>
    lateinit var onEditing: (Boolean) -> Unit

    private val prefs = activity.getSharedPreferences("atlas", Activity.MODE_PRIVATE)
    private val camera = AtlasCamera(activity.resources.displayMetrics.density)
    private val canvas = AtlasCanvas(activity, camera)
    internal val location = MapLocation(canvas, scope, ::center, ::message)
    private val manager =
        activity.getSystemService(Activity.CONNECTIVITY_SERVICE) as ConnectivityManager
    private val configured =
        !activity.packageManager
            .getApplicationInfo(
                activity.packageName,
                PackageManager.GET_META_DATA,
            )
            .metaData
            ?.getString("com.google.android.geo.API_KEY")
            .isNullOrBlank()
    private val files = AtlasFiles(activity)
    private val catalog =
        AtlasCatalog(
            activity,
            scope,
            files,
            prefs,
            overview = {
                select(Layer.OFFLINE)
                move(Coordinates(250_000_000, 120_000_000), 2.1)
            },
        ) { region ->
            val refresh = active == Layer.OFFLINE
            select(Layer.OFFLINE)
            if (region != null) move(region.center, region.zoom)
            if (refresh) refreshStyle()
        }
    private var credits by mutableStateOf("Natural Earth")
    private var preferred =
        Layer.entries.firstOrNull { it.name == prefs.getString("layer", null) } ?: Layer.TERRAIN
    private var active by mutableStateOf<Layer?>(null)
    private var google: GoogleMap? = null
    private var libre: MapLibreMap? = null
    private var sdk: View? = null
    private var editor by mutableStateOf<MapEditor?>(null)
    private var started = false
    private var resumed = false
    private var autoCenter = true
    private var failed = false
    private var loaded = false
    private var styleJob: Job? = null
    private var lastViewport: TrailWindow? = null
    private val timeout = Runnable { if (!loaded && googleSelected()) fallback() }
    private val network =
        object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(
                network: Network,
                capabilities: NetworkCapabilities,
            ) {
                updateLayer()
            }

            override fun onLost(network: Network) {
                updateLayer()
            }

            override fun onAvailable(network: Network) {
                failed = false
                updateLayer()
            }
        }

    init {
        root.addView(canvas)
        root.addOnLayoutChangeListener { _, l, t, r, b, _, _, _, _ ->
            camera.width = r - l
            camera.height = b - t
            updatePadding()
            idle()
        }
    }

    @Composable
    internal fun Content(
        modifier: Modifier,
        insets: IntSize,
        raw: Boolean,
        onRaw: (Boolean) -> Unit,
    ) {
        val panel = editor
        val night = LocalDark.current
        val bottom = WindowInsets.safeDrawing.getBottom(LocalDensity.current)
        LaunchedEffect(insets, bottom) {
            overlay = IntSize(insets.width, insets.height + bottom)
            updatePadding()
        }
        LaunchedEffect(night) {
            root.setBackgroundColor(if (night) 0xff112a39.toInt() else 0xffb0dce7.toInt())
            if (canvas.night != night) {
                canvas.night = night
                idle()
                google?.setMapColorScheme(mapColorScheme)
                refreshStyle()
            }
        }
        // Give the editor its own space so neither SDK's attribution sits under the tools.
        Column(modifier) {
            Box(Modifier.weight(1f)) {
                AndroidView(factory = { root }, modifier = Modifier.fillMaxSize())
                if (active == Layer.OFFLINE) {
                    Surface(
                        onClick = catalog::credits,
                        modifier =
                            Modifier.align(Alignment.BottomStart)
                                .windowInsetsPadding(
                                    WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal)
                                )
                                .padding(
                                    start = 16.dp,
                                    bottom =
                                        if (panel == null)
                                            with(LocalDensity.current) {
                                                (insets.height + bottom).toDp()
                                            } + 8.dp
                                        else 8.dp,
                                ),
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.86f),
                        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    ) {
                        Row(
                            Modifier.padding(horizontal = 9.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Symbol(Glyph.Info, "Map credits", 14.dp)
                            Text(credits, style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
            panel?.Toolbar()
        }
        when (sheet) {
            MapSheet.LAYERS -> LayerPicker(raw, onRaw)
            MapSheet.EDIT ->
                ActionSheet(
                    "Edit coverage",
                    listOf(
                        MenuItem(Glyph.Brush, "Paint", "Add undated coverage") {
                            beginEdit("paint")
                        },
                        MenuItem(Glyph.Erase, "Erase", "Hide coverage, keep recordings") {
                            beginEdit("erase")
                        },
                        MenuItem(Glyph.Trash, "Delete", "Permanently remove history") {
                            beginEdit("delete")
                        },
                    ),
                    onDismiss = { sheet = null },
                )
            null -> Unit
        }
        catalog.Dialogs()
    }

    internal var overview: Trail?
        get() = canvas.overview
        set(value) {
            canvas.overview = value
            canvas.invalidate()
        }

    internal fun widerView(): TrailWindow? {
        val frame = lastViewport ?: return null
        if (frame.global || overview?.window?.nearbyOverview(camera, canvas.night) == true)
            return null
        return frame.wider()
    }

    internal fun show(trail: Trail?, latest: Coordinates?) {
        // A load overtaken by a reversal must not replace a still-visible layer with a blank edge.
        if (trail != null && trail.window !== lastViewport && !trail.window.covers(camera)) return
        if (trail == null || trail.window.global) canvas.overview = null
        canvas.trail = trail
        location.showLatest(latest)
        if (latest != null && autoCenter) center(latest)
        canvas.invalidate()
    }

    private fun gesture() {
        autoCenter = false
        location.gesture()
    }

    private fun center(point: Coordinates) = move(point, maxOf(13.0, camera.zoom))

    private fun move(point: Coordinates, zoom: Double) {
        autoCenter = false
        camera.move(point.latE7 / E7, point.lonE7 / E7, zoom)
        syncCamera()
        idle()
    }

    private fun syncCamera() {
        google?.moveCamera(
            CameraUpdateFactory.newLatLngZoom(LatLng(camera.lat, camera.lon), camera.zoom.toFloat())
        )
        libre?.moveCamera(
            LibreUpdate.newLatLngZoom(LibrePoint(camera.lat, camera.lon), camera.zoom - 1)
        )
    }

    private fun moved(lat: Double, lon: Double, zoom: Double) {
        camera.move(lat, lon, zoom)
        updateViewport(settled = false)
    }

    private fun idle() = updateViewport(settled = true)

    private fun updateViewport(settled: Boolean) {
        canvas.invalidate()
        editor?.invalidate()
        if (camera.width <= 0 || camera.height <= 0) return
        if (lastViewport?.reusable(camera, canvas.night, settled) == true) return
        val viewport = TrailWindow(camera, canvas.night)
        lastViewport = viewport
        onViewport(viewport)
    }

    fun layers() {
        sheet = MapSheet.LAYERS
    }

    internal fun settings() =
        listOf(
            MenuItem(Glyph.Import, "Offline regions", action = catalog::manage),
            MenuItem(Glyph.Files, "Import PMTiles", action = catalog::openFile),
            MenuItem(Glyph.Tune, "Catalog URL", action = catalog::configure),
            MenuItem(Glyph.Info, "Map credits", action = catalog::credits),
        )

    @Composable
    private fun LayerPicker(raw: Boolean, onRaw: (Boolean) -> Unit) {
        val options =
            Layer.entries.map { layer ->
                val unavailable = !configured && layer != Layer.OFFLINE
                val detail =
                    when {
                        unavailable -> "Key required"
                        layer == preferred && layer != active -> "Preferred"
                        else -> null
                    }
                MenuItem(layer.icon, layer.label, detail, selected = layer == active) {
                    if (unavailable) message("This build has no Google Maps key") else select(layer)
                }
            }
        ActionSheet("Layers", options, onDismiss = { sheet = null }) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                SegmentedButton(
                    selected = !raw,
                    onClick = { onRaw(false) },
                    shape = SegmentedButtonDefaults.itemShape(0, 2),
                    icon = { Symbol(Glyph.Density, size = 18.dp) },
                ) {
                    Text("Visit density")
                }
                SegmentedButton(
                    selected = raw,
                    onClick = { onRaw(true) },
                    shape = SegmentedButtonDefaults.itemShape(1, 2),
                    icon = { Symbol(Glyph.Path, size = 18.dp) },
                ) {
                    Text("Raw fixes")
                }
            }
            if (!raw) VisitLegend()
        }
    }

    private fun select(layer: Layer) {
        preferred = layer
        prefs.edit().putString("layer", layer.name).apply()
        failed = false
        updateLayer()
        if (layer != Layer.OFFLINE && active == Layer.OFFLINE)
            message("Google Maps unavailable · showing offline atlas")
    }

    private fun message(text: String) = Toast.makeText(activity, text, Toast.LENGTH_LONG).show()

    fun edit() {
        if (editor == null) sheet = MapSheet.EDIT
    }

    private fun beginEdit(kind: String) {
        autoCenter = false
        location.cancel()
        val panel =
            MapEditor(activity, camera, scope, kind, preview) { shapes ->
                cancelEdit()
                if (shapes != null) onSave(kind, shapes)
            }
        editor = panel
        root.addView(panel)
        updatePadding()
        onEditing(true)
    }

    fun cancelEdit(): Boolean {
        val panel = editor ?: return false
        panel.close()
        root.removeView(panel)
        editor = null
        updatePadding()
        onEditing(false)
        return true
    }

    private var overlay = IntSize.Zero

    private fun updatePadding() {
        // Keep the floor picker and attribution clear of the dock without shifting the camera.
        val inset = if (editor == null) overlay else IntSize.Zero
        val x = inset.width.coerceAtMost(root.width / 3)
        val y = inset.height.coerceAtMost(root.height / 3)
        google?.setPadding(x, y, x, y)
    }

    fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) =
        catalog.result(requestCode, resultCode, data)

    private fun googleSelected() = active == Layer.TERRAIN || active == Layer.ROAD

    private fun updateLayer() {
        if (!started) return
        val online =
            preferred != Layer.OFFLINE &&
                configured &&
                !failed &&
                manager
                    .getNetworkCapabilities(manager.activeNetwork)
                    ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true &&
                GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity) ==
                    ConnectionResult.SUCCESS
        val layer = if (online) preferred else Layer.OFFLINE
        if (layer == active) return
        detach()
        active = layer
        canvas.google = online
        canvas.invalidate()
        if (online) {
            try {
                startGoogle(layer)
            } catch (_: RuntimeException) {
                fallback()
            }
        } else startLibre()
    }

    private fun fallback() {
        failed = true
        updateLayer()
        message("Google Maps did not load · showing offline atlas")
    }

    private val mapColorScheme
        get() = if (canvas.night) MapColorScheme.DARK else MapColorScheme.LIGHT

    private fun startGoogle(layer: Layer) {
        val options =
            GoogleMapOptions()
                .mapType(layer.type)
                .mapColorScheme(mapColorScheme)
                .camera(
                    CameraPosition.fromLatLngZoom(
                        LatLng(camera.lat, camera.lon),
                        camera.zoom.toFloat(),
                    )
                )
                .rotateGesturesEnabled(false)
                .tiltGesturesEnabled(false)
                .mapToolbarEnabled(false)
                .zoomControlsEnabled(false)
        val map = GoogleView(activity, options)
        sdk = map
        loaded = false
        root.addView(map, 0)
        map.onCreate(null)
        map.onStart()
        if (resumed) {
            map.onResume()
            root.postDelayed(timeout, 12_000L)
        }
        map.getMapAsync { ready ->
            if (sdk !== map) return@getMapAsync
            google = ready
            ready.setMapColorScheme(mapColorScheme)
            updatePadding()
            fun capture() {
                if (sdk !== map) return
                val value = ready.cameraPosition
                moved(value.target.latitude, value.target.longitude, value.zoom.toDouble())
            }
            ready.setOnCameraMoveStartedListener { reason ->
                if (reason == GoogleMap.OnCameraMoveStartedListener.REASON_GESTURE) gesture()
            }
            ready.setOnCameraMoveListener { capture() }
            ready.setOnCameraIdleListener {
                capture()
                idle()
            }
            ready.setOnMapClickListener { canvas.tap(it.latitude, it.longitude) }
            ready.setOnPoiClickListener { canvas.tap(it.latLng.latitude, it.latLng.longitude) }
            ready.setOnMapLoadedCallback {
                if (sdk === map) {
                    loaded = true
                    root.removeCallbacks(timeout)
                }
            }
            syncCamera()
        }
    }

    private fun startLibre() {
        MapLibre.getInstance(activity.applicationContext)
        HttpRequestUtil.setOkHttpClient(localOnly)
        val options =
            MapLibreMapOptions.createFromAttributes(activity)
                .camera(
                    LibrePosition.Builder()
                        .target(LibrePoint(camera.lat, camera.lon))
                        .zoom(camera.zoom - 1)
                        .build()
                )
                .minZoomPreference(0.0)
                .maxZoomPreference(19.0)
                .textureMode(true)
                .rotateGesturesEnabled(false)
                .tiltGesturesEnabled(false)
                .compassEnabled(false)
                .attributionEnabled(false)
                .logoEnabled(false)
                .setPrefetchZoomDelta(0)
                .foregroundLoadColor(android.graphics.Color.TRANSPARENT)
        val map = LibreView(activity, options)
        sdk = map
        root.addView(map, 0)
        map.onCreate(null)
        map.onStart()
        if (resumed) map.onResume()
        map.getMapAsync { ready ->
            if (sdk !== map) return@getMapAsync
            libre = ready
            fun capture() {
                if (sdk !== map) return
                val value = ready.cameraPosition
                value.target?.let { moved(it.latitude, it.longitude, value.zoom + 1) }
            }
            ready.addOnCameraMoveStartedListener { reason ->
                if (reason == MapLibreMap.OnCameraMoveStartedListener.REASON_API_GESTURE) gesture()
            }
            ready.addOnCameraMoveListener { capture() }
            ready.addOnCameraIdleListener {
                capture()
                idle()
            }
            ready.addOnMapClickListener {
                canvas.tap(it.latitude, it.longitude)
                true
            }
            syncCamera()
            refreshStyle()
        }
    }

    private fun refreshStyle() {
        val ready = libre ?: return
        styleJob?.cancel()
        val night = canvas.night
        styleJob = scope.launch {
            val (style, detail) =
                withContext(Dispatchers.IO) {
                    val regions = files.installed()
                    files.style(regions, night) to regions.isNotEmpty()
                }
            credits = if (detail) "© OpenStreetMap contributors" else "Natural Earth"
            ready.setStyle(Style.Builder().fromJson(style)) { if (libre === ready) idle() }
        }
    }

    fun onStart() {
        started = true
        when (val map = sdk) {
            is GoogleView -> map.onStart()
            is LibreView -> map.onStart()
        }
        if (configured)
            manager.registerDefaultNetworkCallback(network, Handler(Looper.getMainLooper()))
        updateLayer()
    }

    fun onResume() {
        resumed = true
        location.resume()
        when (val map = sdk) {
            is GoogleView -> {
                map.onResume()
                if (!loaded) root.postDelayed(timeout, 12_000L)
            }
            is LibreView -> map.onResume()
        }
    }

    fun onPause() {
        resumed = false
        location.pause()
        root.removeCallbacks(timeout)
        when (val map = sdk) {
            is GoogleView -> map.onPause()
            is LibreView -> map.onPause()
        }
    }

    fun onStop() {
        started = false
        if (configured) manager.unregisterNetworkCallback(network)
        when (val map = sdk) {
            is GoogleView -> map.onStop()
            is LibreView -> map.onStop()
        }
    }

    fun onLowMemory() {
        when (val map = sdk) {
            is GoogleView -> map.onLowMemory()
            is LibreView -> map.onLowMemory()
        }
    }

    private fun detach() {
        val map = sdk ?: return
        sdk = null
        google = null
        libre = null
        root.removeCallbacks(timeout)
        styleJob?.cancel()
        root.removeView(map)
        when (map) {
            is GoogleView -> {
                if (resumed) map.onPause()
                if (started) map.onStop()
                map.onDestroy()
            }
            is LibreView -> {
                if (resumed) map.onPause()
                if (started) map.onStop()
                map.onDestroy()
            }
        }
    }

    fun onDestroy() {
        scope.cancel()
        catalog.cancel()
        detach()
    }
}
