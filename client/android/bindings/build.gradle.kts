plugins {
    id("com.android.library") version "9.3.1"
}

val androidApi = 28
val nativeLibs = layout.buildDirectory.dir("generated/jniLibs")
val kotlinBindings = layout.buildDirectory.dir("generated/uniffi")

val buildNative = tasks.register<Exec>("buildNative") {
    // Let Cargo track Rust inputs, including the workspace's local core crate.
    commandLine(
        "cargo", "ndk", "-t", "arm64-v8a", "-t", "x86_64", "--platform", androidApi,
        "-o", nativeLibs.get().asFile, "build", "--locked", "--release", "--lib",
    )
}

val generateBindings = tasks.register<Exec>("generateBindings") {
    dependsOn(buildNative)
    val library = nativeLibs.get().file("arm64-v8a/liblocus_android.so")
    inputs.files(library, "uniffi.toml")
    outputs.dir(kotlinBindings)
    commandLine(
        "uniffi-bindgen", "generate", library.asFile, "--language", "kotlin",
        "--out-dir", kotlinBindings.get().asFile, "--no-format",
    )
}

android {
    namespace = "org.locus.bindings"
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    buildToolsVersion = "37.0.0"
    defaultConfig { minSdk = androidApi }
}

androidComponents.onVariants { variant ->
    variant.sources.jniLibs?.addStaticSourceDirectory(nativeLibs.get().asFile.path)
    variant.sources.kotlin?.addStaticSourceDirectory(kotlinBindings.get().asFile.path)
}

tasks.named("preBuild") { dependsOn(generateBindings) }

dependencies {
    compileOnly("androidx.annotation:annotation:1.9.1")
    implementation("net.java.dev.jna:jna:5.19.1@aar")
}
