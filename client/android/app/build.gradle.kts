import java.util.Properties
import javax.xml.parsers.DocumentBuilderFactory
import javax.xml.xpath.XPathFactory

plugins {
    id("com.android.application") version "9.3.1"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.10"
}

val local = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use(::load)
}

android {
    namespace = "dev.miao.locus"
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    buildToolsVersion = "37.0.0"
    defaultConfig {
        applicationId = "dev.miao.locus"
        minSdk = 28
        targetSdk = 37
        versionCode = 6
        versionName = "0.2.3"
        manifestPlaceholders["appAuthRedirectScheme"] = applicationId!!
        manifestPlaceholders["mapsKey"] = providers.environmentVariable("MAPS_API_KEY")
            .orNull ?: local.getProperty("MAPS_API_KEY", "")

        // Share the original silkscreen outlines with the wordmark and launcher icon.
        val logo = DocumentBuilderFactory.newDefaultInstance().newDocumentBuilder()
            .parse(rootProject.file("../../asset/logo.svg"))
        val xpath = XPathFactory.newInstance().newXPath()
        for (id in listOf("letters", "pin")) {
            val path = xpath.evaluate("//path[@id='$id']/@d", logo)
            require(path.isNotBlank()) { "Missing $id in asset/logo.svg" }
            resValue("string", "locus_$id", path)
        }

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk { abiFilters += listOf("x86_64", "arm64-v8a") }
    }
    buildFeatures {
        compose = true
        resValues = true
    }
    androidResources { noCompress += "pmtiles" }
}

dependencies {
    implementation(project(":bindings"))
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.collection:collection:1.5.0")
    implementation(platform("androidx.compose:compose-bom:2025.10.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.4")
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.9.4")
    implementation("androidx.work:work-runtime-ktx:2.11.0")
    implementation("com.google.android.gms:play-services-location:21.3.0")
    implementation("com.google.android.gms:play-services-maps:20.1.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.moshi:moshi:1.15.2")
    implementation("net.openid:appauth:0.11.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")
    implementation("org.maplibre.gl:android-sdk-opengl:13.7.1")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
}
