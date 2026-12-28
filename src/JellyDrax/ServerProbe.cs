using System.Collections.Concurrent;
using System.Net.Http;
using System.Net.Security;
using System.Security.Authentication;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace JellyDrax;

/// <param name="Certificates">Zertifikate dieses Hosts, die nur wegen der Zustimmung des Benutzers galten ("host:port" -> Fingerabdruck).</param>
public sealed record ServerInfo(string BaseUrl, string Name, string Version, IReadOnlyDictionary<string, string> Certificates);

/// <summary>
/// Normalisiert eine vom Benutzer eingegebene Adresse und prüft über
/// /System/Info/Public, ob dort ein Jellyfin-Server antwortet.
/// </summary>
public static class ServerProbe
{
    private static readonly Regex WebSuffix = new(@"/web(/.*)?$", RegexOptions.IgnoreCase);
    private static readonly Regex ExplicitPort = new(@":\d+$");

    public static List<string> Candidates(string input)
    {
        var result = new List<string>();
        input = input.Trim();
        if (input.Length == 0) return result;

        var hasScheme = input.Contains("://", StringComparison.Ordinal);
        var raw = hasScheme ? input : "http://" + input;
        if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri) || (uri.Scheme != "http" && uri.Scheme != "https"))
            return result;

        // Unterpfad (Reverse Proxy, z. B. https://host/jellyfin) behalten, "/web/..." entfernen
        var path = WebSuffix.Replace(uri.AbsolutePath, "").TrimEnd('/');

        var afterScheme = raw[(raw.IndexOf("://", StringComparison.Ordinal) + 3)..];
        var authority = afterScheme.Split('/', '?', '#')[0];
        var hasPort = ExplicitPort.IsMatch(authority);
        var host = uri.Host; // IPv6 inkl. eckiger Klammern
        var port = hasPort ? ":" + uri.Port : "";

        if (hasScheme)
        {
            result.Add($"{uri.Scheme}://{host}{port}{path}");
            if (!hasPort && uri.Scheme == "http")
                result.Add($"http://{host}:8096{path}");
        }
        else if (hasPort)
        {
            result.Add($"http://{host}{port}{path}");
            result.Add($"https://{host}{port}{path}");
        }
        else
        {
            result.Add($"http://{host}:8096{path}");
            result.Add($"https://{host}{path}");
            result.Add($"http://{host}{path}");
        }

        return result.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
    }

    public static async Task<(ServerInfo? Info, string? Error)> ProbeAsync(
        string input, bool acceptInvalidCertificate, CancellationToken ct)
    {
        var candidates = Candidates(input);
        if (candidates.Count == 0)
            return (null, "Ungültige Adresse. Beispiel: 192.168.1.10:8096 oder https://jellyfin.example.de");

        // Alle Adressen gleichzeitig fragen, aber in ihrer Reihenfolge auswerten: Antwortet die erste nicht, liegt das
        // Ergebnis der nächsten schon vor, statt je Adresse bis zu 6 s zu warten
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(ct);
        var probes = candidates.Select(url => ProbeOneAsync(url, acceptInvalidCertificate, stop.Token)).ToList();
        string? lastError = null;
        try
        {
            foreach (var probe in probes)
            {
                var (info, error) = await probe;
                if (info != null) return (info, null);
                lastError = error;
            }
            ct.ThrowIfCancellationRequested();
            return (null, lastError);
        }
        finally
        {
            stop.Cancel();
            await Task.WhenAll(probes);   // erst danach darf stop weg
        }
    }

    /// <summary>Fragt eine Adresse; Fehler kommen als Text zurück, nie als Ausnahme.</summary>
    private static async Task<(ServerInfo? Info, string? Error)> ProbeOneAsync(
        string baseUrl, bool acceptInvalidCertificate, CancellationToken ct)
    {
        // Merkt sich, welches ungültige Zertifikat angenommen wurde: Nur dieses gilt später als bestätigt. Leitet die
        // Adresse auf einen anderen Host um, gehört dessen Zertifikat nicht dazu.
        var accepted = new ConcurrentDictionary<string, string>();
        var host = new Uri(baseUrl).IdnHost;
        using var handler = new HttpClientHandler();
        if (acceptInvalidCertificate)
        {
            handler.ServerCertificateCustomValidationCallback = (msg, cert, _, errors) =>
            {
                if (errors != SslPolicyErrors.None && cert != null && msg.RequestUri is { } uri
                    && string.Equals(uri.IdnHost, host, StringComparison.OrdinalIgnoreCase))
                    accepted[AppSettings.CertificateKey(uri)] = AppSettings.Fingerprint(cert);
                return true;
            };
        }
        using var http = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(6) };
        try
        {
            var json = await http.GetStringAsync(baseUrl + "/System/Info/Public", ct);
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (!root.TryGetProperty("Version", out var version))
                return (null, $"{baseUrl} antwortet, ist aber kein Jellyfin-Server.");
            var name = root.TryGetProperty("ServerName", out var n) ? n.GetString() : null;
            return (new ServerInfo(baseUrl, name ?? "Jellyfin", version.GetString() ?? "?", accepted), null);
        }
        catch (Exception ex)
        {
            return (null, Describe(baseUrl, ex));
        }
    }

    private static string Describe(string url, Exception ex)
    {
        for (var e = ex; e != null; e = e.InnerException)
        {
            if (e is AuthenticationException)
                return $"Das TLS-Zertifikat von {url} ist nicht vertrauenswürdig. " +
                       "Bei einem selbstsignierten Zertifikat die Option \"Zertifikat akzeptieren\" aktivieren.";
        }
        return ex switch
        {
            TaskCanceledException => $"Zeitüberschreitung bei {url}.",
            JsonException => $"{url} antwortet, ist aber kein Jellyfin-Server.",
            HttpRequestException { StatusCode: not null } h => $"{url} antwortet mit HTTP {(int)h.StatusCode.Value}.",
            _ => $"Keine Verbindung zu {url}: {ex.Message}",
        };
    }
}
