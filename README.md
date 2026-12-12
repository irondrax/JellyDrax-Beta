# JellyDrax Beta

Testversion des Jellyfin-Clients **JellyDrax** für **Windows 11** (und Windows 10) und **Android**. Die Beta enthält Neuerungen,
die vor der Hauptversion getestet werden. Sie kann Fehler haben – bitte Rückmeldung geben.

Die Beta läuft **neben der Hauptversion**: eigener Programmordner (`JellyDrax Beta`), eigene Daten
(`%LOCALAPPDATA%\JellyDrax Beta`) und eigener Eintrag unter *Installierte Apps*. Die Einstellungen (Server,
Anmeldung, Design) werden beim ersten Start einmal aus der Hauptversion übernommen, die Hauptversion selbst
bleibt unverändert.

Die Beta-Versionen erscheinen als **Pre-release** unter den Releases dieses Repositorys. Die Hauptversion
mit den stabilen Releases liegt in `irondrax/jellydrax`.

## Installation

**Installer:** `JellyDrax-Beta-Setup-<Version>.exe` ausführen. Installiert pro Benutzer (keine Adminrechte).

**Ohne Installation:** `JellyDrax-Beta.exe` direkt ausführen (kein .NET nötig).

```
JellyDrax-Beta.exe --server https://jellyfin.example.de   # direkt verbinden
JellyDrax-Beta.exe --reset                                 # gespeicherten Server vergessen
```

Die Beta sucht über *Einstellungen → Updates* nach neuen Beta-Versionen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/JellyDrax/MainForm.cs` | Fenster, WebView2, Vollbild, Tastenkürzel, Updater-Anbindung |
| `src/JellyDrax/Updater.cs` | Updates aus diesem Repository, auch Vorabversionen |
| `src/JellyDrax/Assets/jellydrax.js` | Themes, Media Bar, Einstellungsfenster (läuft im Web-Interface) |
| `src/JellyDrax/Assets/jellydrax.css` | Design, Hover-Effekte, Media-Bar-Stile und -Übergänge |
| `installer/JellyDrax.nsi` | Installer (NSIS) |

## Selbst bauen

```
dotnet publish src/JellyDrax -c Release -o dist
makensis -DVERSION=2.20.0-beta.1 -DNUMVER=2.20.0 installer/JellyDrax.nsi
```

Benötigt das .NET 8 SDK und für den Installer [NSIS](https://nsis.sourceforge.io).

## Android

Unter `android/` liegt eine Android-App (ab Android 6, auch Android TV) mit demselben Web-Teil
(`app.html`, `jellydrax.js`, `jellydrax.css`): ein WebView lädt das Web-Interface vom Server und JellyDrax legt
Design, Media Bar und Einstellungsfenster darüber. Bewertungen (OMDb), selbstsignierte Zertifikate,
Vollbild-Videos und Datei-Upload werden von der App übernommen. Updates über die App gibt es noch nicht.

Bedienung: Die **Zurück-Taste** schließt das Einstellungsfenster bzw. geht im Verlauf zurück; am Anfang (oder
mit der Menü-Taste der Fernbedienung) öffnet sie das App-Menü mit *Server wechseln*, *Neu laden*,
*Cache leeren* und *Beenden*.

| Datei | Inhalt |
|---|---|
| `android/src/main/java/.../MainActivity.java` | WebView, Verbinden-/Fehlerseiten, Vollbild, Zurück-Taste, Brücke zu jellydrax.js |
| `android/src/main/assets/jellydrax/android-host.js` | stellt `window.jdxHost` bereit (wie `chrome.webview` unter Windows) |
| `android/build.sh` | Build ohne Gradle (aapt2, javac, d8/dx, zipalign, apksigner) |

```
android/build.sh     # -> android/build/JellyDrax-Beta-<Version>.apk
```

Benötigt ein JDK und die Android-Build-Tools (Android SDK oder unter Ubuntu
`apt install aapt apksigner zipalign dalvik-exchange`). Signiert wird mit `$JDX_KEYSTORE`; ohne Angabe wird
`android/keystore/jellydrax-beta.jks` erzeugt (nicht im Repository). Eine neue Version lässt sich nur dann über
eine installierte installieren, wenn beide mit demselben Schlüssel signiert sind.

## Releases

Ein Versions-Tag (z. B. `v2.20.0-beta.1`) oder eine neue `<Version>` in `src/JellyDrax/JellyDrax.csproj` auf
`main` startet den Build. Das Release wird als Pre-release angelegt, wenn die Version einen Zusatz wie
`-beta.1` hat. Release-Notes liegen in `.github/release-notes/`.
