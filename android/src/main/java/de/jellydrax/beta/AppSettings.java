package de.jellydrax.beta;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Einstellungen der App (entspricht AppSettings.cs der Windows-Version):
 * Server, zuletzt verwendete Server, vertrauenswürdige Zertifikate und die
 * JellyDrax-Design-Einstellungen, deren Inhalt jellydrax.js verwaltet.
 */
final class AppSettings {
    private static final int MAX_RECENT = 8;

    private final SharedPreferences prefs;

    String serverUrl;
    final List<String> recentServers = new ArrayList<>();
    /** Hosts, deren (z. B. selbstsignierte) Zertifikate akzeptiert werden. */
    final List<String> trustedCertificateHosts = new ArrayList<>();
    /** JellyDrax-Design-Einstellungen als JSON-Text (oder null). */
    String client;

    AppSettings(Context context) {
        prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE);
        serverUrl = prefs.getString("serverUrl", null);
        readList("recentServers", recentServers);
        readList("trustedCertificateHosts", trustedCertificateHosts);
        client = prefs.getString("client", null);
    }

    private void readList(String key, List<String> target) {
        try {
            JSONArray a = new JSONArray(prefs.getString(key, "[]"));
            for (int i = 0; i < a.length(); i++) target.add(a.getString(i));
        } catch (Exception ignored) {
            // defekter Eintrag: leer starten
        }
    }

    synchronized void save() {
        prefs.edit()
                .putString("serverUrl", serverUrl)
                .putString("recentServers", new JSONArray(recentServers).toString())
                .putString("trustedCertificateHosts", new JSONArray(trustedCertificateHosts).toString())
                .putString("client", client)
                .apply();
    }

    void addRecent(String url) {
        removeRecent(url);
        recentServers.add(0, url);
        while (recentServers.size() > MAX_RECENT) recentServers.remove(recentServers.size() - 1);
    }

    void removeRecent(String url) {
        for (int i = recentServers.size() - 1; i >= 0; i--) {
            if (recentServers.get(i).equalsIgnoreCase(url)) recentServers.remove(i);
        }
    }

    synchronized boolean isCertificateTrusted(String host) {
        if (host == null) return false;
        for (String h : trustedCertificateHosts) {
            if (h.equalsIgnoreCase(host)) return true;
        }
        return false;
    }

    synchronized void trustCertificate(String host) {
        if (host != null && !isCertificateTrusted(host)) trustedCertificateHosts.add(host.toLowerCase(Locale.ROOT));
    }

    /** Branding-CSS des Servers ignorieren (Standard: ja). */
    boolean ignoreServerCss() {
        JSONObject c = clientJson();
        return c == null || c.optBoolean("ignoreServerCss", true);
    }

    /** Gewähltes Design (färbt „Drax“ im Schriftzug der Startseite). */
    String theme() {
        JSONObject c = clientJson();
        return c == null ? null : c.optString("theme", null);
    }

    private JSONObject clientJson() {
        if (client == null) return null;
        try {
            return new JSONObject(client);
        } catch (Exception e) {
            return null;
        }
    }
}
