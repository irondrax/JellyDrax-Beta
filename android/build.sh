#!/usr/bin/env bash
# Baut die Android-App (APK) ohne Gradle: aapt2 -> javac -> d8/dx -> zipalign -> apksigner.
#
#   android/build.sh                 -> android/build/JellyDrax-Beta-<Version>.apk
#
# Werkzeuge: aus $ANDROID_HOME/build-tools (falls vorhanden), sonst aus dem PATH
# (Ubuntu/Debian: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23).
# Android-Framework (API >= 24 für die Netzwerk-Sicherheitskonfiguration): $ANDROID_JAR,
# sonst die neueste Plattform in $ANDROID_HOME/platforms, sonst android-all (API 34) von Maven Central.
#
# Signatur: $JDX_KEYSTORE (+ $JDX_KEYSTORE_PASS, $JDX_KEY_ALIAS). Ohne Angabe wird
# android/keystore/jellydrax-beta.jks verwendet und beim ersten Mal erzeugt (nicht im Repository).
# Updates lassen sich nur mit demselben Schlüssel über eine installierte Version installieren.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
SRC="$HERE/src/main"
OUT="$HERE/build"
CACHE="$HERE/.cache"
MIN_SDK=23
TARGET_SDK=34

# ------------------------------------------------------------------ Version
VERSION="${VERSION:-$(sed -n 's:.*<Version>\(.*\)</Version>.*:\1:p' "$ROOT/src/JellyDrax/JellyDrax.csproj" | head -1)}"
[[ "$VERSION" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+)(-[a-z]+\.([0-9]+))?$ ]] || { echo "Version '$VERSION' nicht erkannt" >&2; exit 1; }
# 2.20.0-beta.30 -> 2 20 00 030; Version ohne Zusatz zählt als 999 (nach allen Betas)
SUFFIX_NUM="${BASH_REMATCH[5]:-999}"
VERSION_CODE=$(( BASH_REMATCH[1] * 10000000 + BASH_REMATCH[2] * 100000 + BASH_REMATCH[3] * 1000 + SUFFIX_NUM ))
echo "Version $VERSION (Code $VERSION_CODE)"

# ---------------------------------------------------------------- Werkzeuge
tool() {
  local name="$1" bt
  if [[ -n "${ANDROID_HOME:-}" && -d "$ANDROID_HOME/build-tools" ]]; then
    bt="$(ls -d "$ANDROID_HOME"/build-tools/*/ 2>/dev/null | sort -V | tail -1)"
    if [[ -n "$bt" && -x "$bt$name" ]]; then echo "$bt$name"; return; fi
  fi
  command -v "$name" || true
}
AAPT2="$(tool aapt2)"; ZIPALIGN="$(tool zipalign)"; APKSIGNER="$(tool apksigner)"; D8="$(tool d8)"
DX="$(command -v dalvik-exchange || command -v dx || true)"
for t in AAPT2 ZIPALIGN APKSIGNER; do [[ -n "${!t}" ]] || { echo "$t fehlt" >&2; exit 1; }; done
[[ -n "$D8$DX" ]] || { echo "d8 oder dx fehlt" >&2; exit 1; }

if [[ -z "${ANDROID_JAR:-}" && -n "${ANDROID_HOME:-}" && -d "$ANDROID_HOME/platforms" ]]; then
  p="$(ls -d "$ANDROID_HOME"/platforms/android-*/ 2>/dev/null | sort -V | tail -1)"
  [[ -n "$p" && -f "${p}android.jar" ]] && ANDROID_JAR="${p}android.jar"
fi
if [[ -z "${ANDROID_JAR:-}" ]]; then
  ANDROID_JAR="$CACHE/android-all-14-robolectric-10818077.jar"
  if [[ ! -f "$ANDROID_JAR" ]]; then
    mkdir -p "$CACHE"
    echo "Lade Android-Framework (API 34) von Maven Central …"
    curl -fsSL --retry 4 -o "$ANDROID_JAR.part" \
      https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
    echo "6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977  $ANDROID_JAR.part" | sha256sum -c --quiet -
    mv "$ANDROID_JAR.part" "$ANDROID_JAR"
  fi
fi
echo "Framework: $ANDROID_JAR"

# aapt2 braucht nur resources.arsc + AndroidManifest.xml des Frameworks
FRAMEWORK_RES="$CACHE/framework-res-$(basename "$ANDROID_JAR" .jar).zip"
if [[ ! -f "$FRAMEWORK_RES" ]]; then
  mkdir -p "$CACHE/fw" && rm -rf "$CACHE/fw"/*
  unzip -q -o "$ANDROID_JAR" resources.arsc AndroidManifest.xml -d "$CACHE/fw"
  (cd "$CACHE/fw" && zip -q -0 "$FRAMEWORK_RES" resources.arsc AndroidManifest.xml)
fi

# -------------------------------------------------------------------- Bauen
rm -rf "$OUT" && mkdir -p "$OUT"/{res,classes,dex,assets/jellydrax}

# Web-Teil (Design, Media Bar, Verbinden-Seite) ist derselbe wie in der Windows-Version
cp "$ROOT/src/JellyDrax/Assets/app.html" "$ROOT/src/JellyDrax/Assets/jellydrax.js" "$ROOT/src/JellyDrax/Assets/jellydrax.css" "$OUT/assets/jellydrax/"
cp "$SRC/assets/jellydrax/"* "$OUT/assets/jellydrax/"

"$AAPT2" compile --dir "$SRC/res" -o "$OUT/res/compiled.zip"
"$AAPT2" link -o "$OUT/unsigned.apk" -I "$FRAMEWORK_RES" \
  --manifest "$SRC/AndroidManifest.xml" -A "$OUT/assets" \
  --min-sdk-version "$MIN_SDK" --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" --version-name "$VERSION" \
  "$OUT/res/compiled.zip"

find "$SRC/java" -name '*.java' > "$OUT/sources.txt"
javac -encoding UTF-8 --release 8 -Xlint:-options -nowarn -classpath "$ANDROID_JAR" -d "$OUT/classes" @"$OUT/sources.txt"

if [[ -n "$D8" ]]; then
  "$D8" --release --min-api "$MIN_SDK" --lib "$ANDROID_JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
else
  "$DX" --dex --min-sdk-version="$MIN_SDK" --output="$OUT/dex/classes.dex" "$OUT/classes"
fi
(cd "$OUT/dex" && zip -q "$OUT/unsigned.apk" classes.dex)

"$ZIPALIGN" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

# ---------------------------------------------------------------- Signieren
KS="${JDX_KEYSTORE:-$HERE/keystore/jellydrax-beta.jks}"
KS_PASS="${JDX_KEYSTORE_PASS:-jellydrax}"
KEY_ALIAS="${JDX_KEY_ALIAS:-jellydrax}"
if [[ ! -f "$KS" ]]; then
  echo "Erzeuge neuen Signaturschlüssel $KS"
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=JellyDrax Beta" >/dev/null 2>&1
fi
APK="$OUT/JellyDrax-Beta-$VERSION.apk"
"$APKSIGNER" sign --ks "$KS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --ks-key-alias "$KEY_ALIAS" \
  --min-sdk-version "$MIN_SDK" --out "$APK" "$OUT/aligned.apk"
"$APKSIGNER" verify --min-sdk-version "$MIN_SDK" "$APK"
rm -f "$OUT/unsigned.apk" "$OUT/aligned.apk"
echo "Fertig: $APK ($(du -h "$APK" | cut -f1))"
