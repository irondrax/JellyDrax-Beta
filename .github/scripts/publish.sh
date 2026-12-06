#!/usr/bin/env bash
# Legt das Release v$VERSION an (falls noch nicht vorhanden) und lädt die übergebenen Dateien hoch.
# Versionen mit Vorabkennung (z. B. 2.20.0-beta.1) werden als Pre-release angelegt.
set -euo pipefail
tag="v$VERSION"
notes=".github/release-notes/$tag.md"
pre=()
if [[ "$VERSION" == *-* ]]; then pre=(--prerelease); fi
if ! gh release view "$tag" --json url > /dev/null 2>&1; then
  if [[ -f "$notes" ]]; then args=(--notes-file "$notes"); else args=(--generate-notes); fi
  gh release create "$tag" --target "$GITHUB_SHA" --title "JellyDrax Beta $VERSION" "${pre[@]}" "${args[@]}" \
    || echo "Release wurde gleichzeitig angelegt."
fi
for i in 1 2 3; do
  gh release upload "$tag" "$@" --clobber && exit 0
  sleep $((i * 10))
done
exit 1
