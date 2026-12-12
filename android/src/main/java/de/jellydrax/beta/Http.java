package de.jellydrax.beta;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;

import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSession;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/** Kleine HTTP-Hilfen; Zertifikatsprüfung nur für ausdrücklich vertrauenswürdige Hosts abgeschaltet. */
final class Http {
    private Http() {
    }

    private static SSLSocketFactory insecureFactory;

    private static synchronized SSLSocketFactory insecureFactory() throws Exception {
        if (insecureFactory == null) {
            TrustManager[] all = {new X509TrustManager() {
                @Override
                public void checkClientTrusted(X509Certificate[] chain, String authType) {
                }

                @Override
                public void checkServerTrusted(X509Certificate[] chain, String authType) {
                }

                @Override
                public X509Certificate[] getAcceptedIssuers() {
                    return new X509Certificate[0];
                }
            }};
            SSLContext ctx = SSLContext.getInstance("TLS");
            ctx.init(null, all, new SecureRandom());
            insecureFactory = ctx.getSocketFactory();
        }
        return insecureFactory;
    }

    /**
     * Öffnet eine Verbindung. {@code acceptInvalidCertificate}: selbstsignierte/ungültige Zertifikate
     * akzeptieren (nur nach Bestätigung durch den Benutzer).
     */
    static HttpURLConnection open(String url, boolean acceptInvalidCertificate, int timeoutMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(timeoutMs);
        c.setReadTimeout(timeoutMs);
        if (acceptInvalidCertificate && c instanceof HttpsURLConnection) {
            HttpsURLConnection s = (HttpsURLConnection) c;
            s.setSSLSocketFactory(insecureFactory());
            s.setHostnameVerifier(new HostnameVerifier() {
                @Override
                public boolean verify(String hostname, SSLSession session) {
                    return true;
                }
            });
        }
        return c;
    }

    static byte[] readAll(InputStream in) throws IOException {
        if (in == null) return new byte[0];
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    /** Antworttext, auch bei HTTP-Fehlern (dann aus dem Fehler-Stream). */
    static String readBody(HttpURLConnection c) throws IOException {
        InputStream in;
        try {
            in = c.getInputStream();
        } catch (IOException e) {
            in = c.getErrorStream();
            if (in == null) throw e;
        }
        return new String(readAll(in), "UTF-8");
    }
}
