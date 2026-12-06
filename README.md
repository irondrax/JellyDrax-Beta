# JellyDrax Beta

Testversion des Jellyfin-Clients **JellyDrax** für **Windows 11** (und Windows 10). Die Beta enthält Neuerungen,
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

## Releases

Ein Versions-Tag (z. B. `v2.20.0-beta.1`) oder eine neue `<Version>` in `src/JellyDrax/JellyDrax.csproj` auf
`main` startet den Build. Das Release wird als Pre-release angelegt, wenn die Version einen Zusatz wie
`-beta.1` hat. Release-Notes liegen in `.github/release-notes/`.
