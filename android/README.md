# JellyDrax Mobile BETA

Android-App auf Basis von JellyDrax Beta (ab Android 8.0). `jellydrax.js`, `jellydrax.css` und `app.html` kommen beim
Bauen aus `../src/JellyDrax/Assets`; was nur das Smartphone betrifft, steht in `app/src/main/assets`.

## Bauen

JDK 21 und Android SDK 36, Pfad zum SDK in `local.properties` (`sdk.dir=…`).

    ./gradlew assembleDebug      # zum Testen
    ./gradlew assembleRelease    # signiert mit keystore.properties, sonst mit dem Debug-Schlüssel

`keystore.properties` und `jellydrax-mobile.jks` liegen nicht im Git. Android nimmt ein Update nur an, wenn es mit
demselben Schlüssel signiert ist: Geht er verloren, muss die App neu installiert werden, und die Downloads sind weg.

## Aufbau

- `MainActivity`: Serverseite und App-Seiten (Verbindung, Downloads) in zwei WebViews
- `mobile.js`, `mobile.css`, `nav.css`: Navigation, Zurück-Geste, Download-Knöpfe, Anpassung der Designs
- `Mini`: Minifenster (Bild im Bild) beim Verlassen der App und „Nur hören“ mit Medienanzeige, für beide Player
- `PlayerGestures`: Wischen im Video, links Helligkeit, rechts Lautstärke; im Player des Servers erkennt `mobile.js` die Geste
- `Downloads`, `Db`: Laden im Hintergrund (WorkManager), Liste der Titel
- `PlayerActivity`, `Sync`: Wiedergabe der geladenen Titel, Abgleich des Fortschritts (der neuere Stand gewinnt)

Der FFmpeg-Decoder `org.jellyfin.media3:media3-ffmpeg-decoder` steht unter der GPLv3. Wird die APK weitergegeben,
gelten deren Bedingungen für die App.
