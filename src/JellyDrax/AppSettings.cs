using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace JellyDrax;

public sealed class AppSettings
{
    public string? ServerUrl { get; set; }
    public List<string> RecentServers { get; set; } = new();
    /// <summary>
    /// Vom Benutzer bestätigte (z. B. selbstsignierte) Zertifikate: "host:port" -> SHA-256-Fingerabdruck.
    /// Die frühere Liste TrustedCertificateHosts galt für jedes Zertifikat eines Hosts und wird nicht übernommen.
    /// </summary>
    public Dictionary<string, string> TrustedCertificates { get; set; } = new();
    public int[]? WindowBounds { get; set; }
    public bool Maximized { get; set; }
    public double Zoom { get; set; } = 1.0;
    /// <summary>Windows-Titelleiste ausblenden; Fenster-Buttons sitzen dann in der Oberfläche.</summary>
    public bool Frameless { get; set; } = true;
    /// <summary>Beim Start automatisch nach Updates suchen.</summary>
    public bool AutoUpdateCheck { get; set; } = true;
    public DateTime? LastUpdateCheck { get; set; }

    /// <summary>JellyDrax-Design-Einstellungen (Themes, Media Bar, Animationen) – Inhalt verwaltet jellydrax.js.</summary>
    public JsonObject? Client { get; set; }

    /// <summary>Branding-CSS des Servers ignorieren (Standard: ja).</summary>
    [JsonIgnore]
    public bool IgnoreServerCss =>
        Client?["ignoreServerCss"] is JsonValue v && v.TryGetValue<bool>(out var b) ? b : true;

    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    /// <summary>
    /// Standard: %LOCALAPPDATA%\JellyDrax (Daten einer älteren "Jellyfin Desktop"-Installation werden übernommen).
    /// Portabler Modus: liegt neben der EXE eine Datei "portable.txt", wird ".\data" verwendet.
    /// </summary>
    public static string DataDir { get; } = ResolveDataDir();

    private static string FilePath => Path.Combine(DataDir, "settings.json");

    private static string ResolveDataDir()
    {
        var exeDir = AppContext.BaseDirectory;
        if (File.Exists(Path.Combine(exeDir, "portable.txt")))
            return Path.Combine(exeDir, "data");
        var local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        // Eigener Ordner: die Beta läuft neben der Hauptversion und teilt keine Daten mit ihr.
        var dir = Path.Combine(local, "JellyDrax Beta");
        try
        {
            // Nur die Einstellungen (Server, Anmeldung, Design) einmalig übernehmen – die Hauptversion behält ihre Daten
            var mainSettings = Path.Combine(local, "JellyDrax", "settings.json");
            if (!Directory.Exists(dir) && File.Exists(mainSettings))
            {
                Directory.CreateDirectory(dir);
                File.Copy(mainSettings, Path.Combine(dir, "settings.json"));
            }
        }
        catch
        {
            // ohne Übernahme mit leeren Einstellungen starten
        }
        return dir;
    }

    public static AppSettings Load()
    {
        try
        {
            if (File.Exists(FilePath))
            {
                var text = File.ReadAllText(FilePath);
                var settings = JsonSerializer.Deserialize<AppSettings>(text) ?? new AppSettings();
                // Früher ließ sich ein GitHub-Token für Updates speichern. Die Option ist entfallen: beim Speichern
                // verschwindet er aus der Datei
                if (text.Contains("\"UpdateTokenProtected\"")) settings.Save();
                return settings;
            }
        }
        catch
        {
            // defekte Einstellungsdatei: zur Fehlersuche aufheben, dann mit Standardwerten starten
            try { File.Copy(FilePath, FilePath + ".defekt", overwrite: true); } catch { /* ignorieren */ }
        }
        return new AppSettings();
    }

    public void Save()
    {
        try
        {
            Directory.CreateDirectory(DataDir);
            // erst vollständig in eine Nebendatei schreiben, dann tauschen: ein Absturz oder voller Datenträger
            // mitten im Schreiben hinterlässt sonst eine halbe Datei (Server, Anmeldung und Design wären weg)
            var temp = FilePath + ".tmp";
            File.WriteAllText(temp, JsonSerializer.Serialize(this, JsonOptions));
            File.Move(temp, FilePath, overwrite: true);
        }
        catch
        {
            // Einstellungen sind nicht kritisch
        }
    }

    public void AddRecent(string url)
    {
        RecentServers.RemoveAll(s => string.Equals(s, url, StringComparison.OrdinalIgnoreCase));
        RecentServers.Insert(0, url);
        if (RecentServers.Count > 8)
            RecentServers.RemoveRange(8, RecentServers.Count - 8);
    }

    public static string CertificateKey(Uri uri) => $"{uri.IdnHost.ToLowerInvariant()}:{uri.Port}";

    public static string Fingerprint(X509Certificate2 certificate) => certificate.GetCertHashString(HashAlgorithmName.SHA256);

    public bool IsCertificateTrusted(string key, string fingerprint) =>
        TrustedCertificates.TryGetValue(key, out var known) && known == fingerprint;

    // Neue Sammlung statt Änderung der alten: HttpClient liest sie in einem anderen Thread
    public void TrustCertificate(string key, string fingerprint) =>
        TrustedCertificates = new(TrustedCertificates) { [key] = fingerprint };
}
