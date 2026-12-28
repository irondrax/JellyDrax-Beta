import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Eigener Schlüssel für die Signatur: liegt außerhalb von Git (keystore.properties). Ohne ihn wird mit dem Debug-Schlüssel signiert.
val keys = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "de.jellydrax.mobile"
    compileSdk = 36
    defaultConfig {
        applicationId = "de.jellydrax.mobile.beta"
        minSdk = 26
        targetSdk = 36
        versionCode = 11
        versionName = "0.1.0-beta.11"
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
    }
    signingConfigs {
        if (keys.containsKey("storeFile")) create("own") {
            storeFile = file(keys.getProperty("storeFile"))
            storePassword = keys.getProperty("storePassword")
            keyAlias = keys.getProperty("keyAlias")
            keyPassword = keys.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("own") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { buildConfig = true }
    lint { disable += setOf("UnsafeOptInUsageError") }
}
kotlin { jvmToolchain(21); compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

// Die Oberfläche kommt aus der Windows-App: jellydrax.js, jellydrax.css und die Verbindungsseite werden beim Bauen kopiert,
// nie verändert. Was am Smartphone anders ist, steht in src/main/assets (mobile.js, mobile.css, downloads.html).
val sharedAssets = tasks.register<Sync>("sharedAssets") {
    from(rootProject.file("../src/JellyDrax/Assets")) { include("jellydrax.js", "jellydrax.css", "app.html") }
    into(layout.buildDirectory.dir("sharedAssets"))
}
android.sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("sharedAssets"))
tasks.configureEach { if (name.contains("Assets") && name != "sharedAssets" || name.contains("lint", true)) dependsOn(sharedAssets) }

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.activity:activity-ktx:1.11.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.work:work-runtime-ktx:2.10.5")
    implementation("androidx.media3:media3-exoplayer:1.9.0")
    implementation("androidx.media3:media3-ui:1.9.0")
    // Ton in DTS, AC3, E-AC3 und TrueHD, den viele Smartphones nicht selbst können (vom Jellyfin-Projekt, GPLv3)
    implementation("org.jellyfin.media3:media3-ffmpeg-decoder:1.9.0+1")
}
