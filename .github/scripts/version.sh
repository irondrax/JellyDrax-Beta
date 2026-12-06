#!/usr/bin/env bash
# Setzt VERSION, NUMVER und SKIP für die Beta (nur Windows).
#   VERSION  = Versionsnummer aus src/JellyDrax/JellyDrax.csproj oder dem Tag, z. B. 2.20.0-beta.1
#   NUMVER   = nur die Zahlen (2.20.0), für die Dateiversion im Installer
# SKIP=true, wenn das Release dieser Version den Installer schon enthält.
set -euo pipefail
release="$(sed -n 's:.*<Version>\(.*\)</Version>.*:\1:p' src/JellyDrax/JellyDrax.csproj | head -1)"
if [[ "${GITHUB_REF}" == refs/tags/v* ]]; then release="${GITHUB_REF_NAME#v}"; fi
version="$release"
skip=false
if [[ "${PUBLISH}" == "true" ]] && gh release view "v$version" --json assets --jq '.assets[].name' 2> /dev/null |
   grep -qxF "JellyDrax-Beta-Setup-$version.exe"; then
  echo "v$version enthält schon den Installer – Build wird übersprungen."
  skip=true
fi
echo "VERSION=$version" >> "$GITHUB_ENV"
echo "NUMVER=${version%%-*}" >> "$GITHUB_ENV"
echo "SKIP=$skip" >> "$GITHUB_ENV"
echo "Version: $version (überspringen: $skip)"
