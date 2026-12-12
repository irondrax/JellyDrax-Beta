package de.jellydrax.beta;

import org.json.JSONException;
import org.json.JSONObject;

import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.security.cert.CertificateException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import javax.net.ssl.SSLException;

/**
 * Normalisiert eine vom Benutzer eingegebene Adresse und prüft über /System/Info/Public,
 * ob dort ein Jellyfin-Server antwortet (wie ServerProbe.cs der Windows-Version).
 */
final class ServerProbe {
    private static final Pattern WEB_SUFFIX = Pattern.compile("/web(/.*)?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern EXPLICIT_PORT = Pattern.compile(":\\d+$");

    static final class Result {
        String baseUrl, name, version, error;
    }

    private volatile boolean cancelled;
    private volatile HttpURLConnection current;

    void cancel() {
        cancelled = true;
        HttpURLConnection c = current;
        if (c != null) {
            try {
                c.disconnect();
            } catch (Exception ignored) {
                // ignorieren
            }
        }
    }

    boolean isCancelled() {
        return cancelled;
    }

    static List<String> candidates(String input) {
        List<String> result = new ArrayList<>();
        input = input == null ? "" : input.trim();
        if (input.isEmpty()) return result;

        boolean hasScheme = input.contains("://");
        String raw = hasScheme ? input : "http://" + input;
        URL uri;
        try {
            uri = new URL(raw);
        } catch (Exception e) {
            return result;
        }
        String scheme = uri.getProtocol().toLowerCase(Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) return result;
        String host = uri.getHost();
        if (host == null || host.isEmpty() || host.contains(" ")) return result;

        // Unterpfad (Reverse Proxy, z. B. https://host/jellyfin) behalten, "/web/..." entfernen
        String path = WEB_SUFFIX.matcher(uri.getPath() == null ? "" : uri.getPath()).replaceAll("");
        while (path.endsWith("/")) path = path.substring(0, path.length() - 1);

        String afterScheme = raw.substring(raw.indexOf("://") + 3);
        String authority = afterScheme.split("[/?#]", 2)[0];
        boolean hasPort = EXPLICIT_PORT.matcher(authority).find() && uri.getPort() > 0;
        String port = hasPort ? ":" + uri.getPort() : "";

        if (hasScheme) {
            add(result, scheme + "://" + host + port + path);
            if (!hasPort && scheme.equals("http")) add(result, "http://" + host + ":8096" + path);
        } else if (hasPort) {
            add(result, "http://" + host + port + path);
            add(result, "https://" + host + port + path);
        } else {
            add(result, "http://" + host + ":8096" + path);
            add(result, "https://" + host + path);
            add(result, "http://" + host + path);
        }
        return result;
    }

    private static void add(List<String> list, String url) {
        for (String s : list) if (s.equalsIgnoreCase(url)) return;
        list.add(url);
    }

    /** Läuft im Hintergrund-Thread. */
    Result probe(String input, boolean acceptInvalidCertificate) {
        Result r = new Result();
        List<String> candidates = candidates(input);
        if (candidates.isEmpty()) {
            r.error = "Ungültige Adresse. Beispiel: 192.168.1.10:8096 oder https://jellyfin.example.de";
            return r;
        }
        String lastError = null;
        for (String baseUrl : candidates) {
            if (cancelled) return null;
            HttpURLConnection c = null;
            try {
                c = Http.open(baseUrl + "/System/Info/Public", acceptInvalidCertificate, 6000);
                current = c;
                c.setRequestProperty("Accept", "application/json");
                int status = c.getResponseCode();
                if (status < 200 || status >= 300) {
                    lastError = baseUrl + " antwortet mit HTTP " + status + ".";
                    continue;
                }
                JSONObject root = new JSONObject(Http.readBody(c));
                if (!root.has("Version")) {
                    lastError = baseUrl + " antwortet, ist aber kein Jellyfin-Server.";
                    continue;
                }
                r.baseUrl = baseUrl;
                r.version = root.optString("Version", "?");
                r.name = root.optString("ServerName", "Jellyfin");
                return r;
            } catch (Exception e) {
                if (cancelled) return null;
                lastError = describe(baseUrl, e);
            } finally {
                current = null;
                if (c != null) c.disconnect();
            }
        }
        r.error = lastError;
        return r;
    }

    private static String describe(String url, Exception ex) {
        for (Throwable e = ex; e != null; e = e.getCause()) {
            if (e instanceof SSLException || e instanceof CertificateException) {
                return "Das TLS-Zertifikat von " + url + " ist nicht vertrauenswürdig. "
                        + "Bei einem selbstsignierten Zertifikat die Option \"Zertifikat akzeptieren\" aktivieren.";
            }
        }
        if (ex instanceof SocketTimeoutException) return "Zeitüberschreitung bei " + url + ".";
        if (ex instanceof JSONException) return url + " antwortet, ist aber kein Jellyfin-Server.";
        return "Keine Verbindung zu " + url + ": " + ex.getMessage();
    }
}
