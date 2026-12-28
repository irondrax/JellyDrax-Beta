using System.Diagnostics;
using System.Net.Http;
using System.Text;
using System.Text.Json.Nodes;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace JellyDrax;

/// <summary>
/// Hauptfenster: ein WebView2 (Microsoft Edge/Chromium), das das Web-Interface
/// direkt vom Jellyfin-Server lädt (&lt;server&gt;/web/). Server-Plugins und der
/// Jellyfin-Player laufen unverändert; darüber legt JellyDrax (jellydrax.js/.css)
/// ein eigenes Design, eine eigene Media Bar und ein Einstellungsfenster.
/// </summary>
public sealed class MainForm : Form
{
    private static readonly Color Background = Color.FromArgb(16, 16, 16);

    private readonly WebView2 _web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Background };
    private readonly AppSettings _settings;
    private readonly string? _startServer;
    private readonly string _pageTemplate;

    private CoreWebView2? _core;
    private bool _pendingLocalPage;
    private bool _onLocalPage;
    private CancellationTokenSource? _probeCts;
    private readonly Dictionary<string, string> _rejectedCerts = new(); // abgelehnt seit Beginn der Server-Navigation
    private (string Key, string Fingerprint)? _offeredCert;             // bietet die Fehlerseite gerade zum Bestätigen an
    private string? _serverTarget;              // nach der Lade-Seite dorthin navigieren
    private ulong _serverNavId;                 // Server-Navigation, deren Dokument noch nicht da ist (0 = keine)
    private CancellationTokenSource? _reachCts; // Erreichbarkeitsprüfung parallel zur Server-Navigation
    private CoreWebView2Environment? _env;
    private string? _clientScriptId;
    private readonly string _clientJs = LoadResource("jellydrax.js");
    // CSS ändert sich zur Laufzeit nicht: einmal als JSON-String aufbereiten statt bei jedem Speichern der Einstellungen
    private readonly string _clientCssJson = JsonSerializer.Serialize(LoadResource("jellydrax.css"));
    private readonly HttpClient _http;

    // Updates
    private readonly Updater _updater = new();
    private UpdateInfo? _latest;
    private string _updState = "idle";
    private string? _updError;
    private double _updPercent;
    private bool _updBusy;

    // Vollbild
    private bool _fullscreen;          // Fenster ist aktuell im Vollbild
    private bool _userFullscreen;      // per F11 angefordert (bleibt nach Video-Vollbild erhalten)
    private FormWindowState _restoreState;
    private FormBorderStyle _restoreBorder;

    public MainForm(string? startServer, bool reset)
    {
        _settings = AppSettings.Load();
        if (reset)
        {
            _settings.ServerUrl = null;
            _settings.Save();
        }
        _startServer = startServer;
        _pageTemplate = LoadResource("app.html");
        _http = new HttpClient(new HttpClientHandler
        {
            // weitergereichte Kopfzeilen des WebViews können gzip/br erlauben -> Antwort hier entpacken
            AutomaticDecompression = System.Net.DecompressionMethods.All,
            // gleiche Zertifikatsregeln wie im WebView (selbstsignierte nur nach Bestätigung)
            ServerCertificateCustomValidationCallback = (msg, cert, _, errors) =>
                errors == System.Net.Security.SslPolicyErrors.None
                || (msg.RequestUri != null && cert != null
                    && _settings.IsCertificateTrusted(AppSettings.CertificateKey(msg.RequestUri), AppSettings.Fingerprint(cert))),
        }) { Timeout = TimeSpan.FromSeconds(15) };

        Text = "JellyDrax Beta";
        BackColor = Background;
        MinimumSize = new Size(640, 400);
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { /* ignorieren */ }

        RestoreWindowBounds();
        Controls.Add(_web);
    }

    // ------------------------------------------------------------------ Start

    protected override async void OnLoad(EventArgs e)
    {
        base.OnLoad(e);
        await InitializeWebViewAsync();
    }

    private async Task InitializeWebViewAsync()
    {
        try
        {
            CoreWebView2Environment.GetAvailableBrowserVersionString();
        }
        catch (WebView2RuntimeNotFoundException)
        {
            var answer = MessageBox.Show(this,
                "Die Microsoft Edge WebView2 Runtime wurde nicht gefunden.\n\n" +
                "Unter Windows 11 ist sie normalerweise vorinstalliert. Jetzt die Download-Seite öffnen?",
                "JellyDrax Beta", MessageBoxButtons.YesNo, MessageBoxIcon.Error);
            if (answer == DialogResult.Yes)
                OpenExternal("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
            return;
        }

        var options = new CoreWebView2EnvironmentOptions(
            // "Nächste Folge" & Hintergrundmusik sollen ohne Klick starten dürfen
            additionalBrowserArguments: "--autoplay-policy=no-user-gesture-required");
        var env = _env = await CoreWebView2Environment.CreateAsync(
            browserExecutableFolder: null,
            userDataFolder: Path.Combine(AppSettings.DataDir, "WebView2"),
            options: options);

        await _web.EnsureCoreWebView2Async(env);
        _core = _web.CoreWebView2;

        var s = _core.Settings;
        s.IsStatusBarEnabled = false;
        s.AreDevToolsEnabled = true;
        s.AreDefaultContextMenusEnabled = true;
        s.IsZoomControlEnabled = true;
        s.IsPasswordAutosaveEnabled = true;
        s.IsGeneralAutofillEnabled = true;
        s.AreBrowserAcceleratorKeysEnabled = true;

        _core.ContainsFullScreenElementChanged += (_, _) => OnElementFullscreenChanged();
        _core.NewWindowRequested += OnNewWindowRequested;
        _core.NavigationStarting += OnNavigationStarting;
        _core.NavigationCompleted += OnNavigationCompleted;
        _core.ContentLoading += OnContentLoading;
        _core.WebMessageReceived += OnWebMessageReceived;
        _core.ContextMenuRequested += OnContextMenuRequested;
        _core.DocumentTitleChanged += (_, _) => UpdateTitle();
        _core.ServerCertificateErrorDetected += OnServerCertificateError;

        // Branding-CSS des Servers abfangen (Jellyfin 10.11+/12.x lädt es über /Branding/Configuration)
        _core.AddWebResourceRequestedFilter("*/Branding/Configuration*", CoreWebView2WebResourceContext.All);
        _core.AddWebResourceRequestedFilter("*/Branding/Css*", CoreWebView2WebResourceContext.All);
        _core.WebResourceRequested += OnWebResourceRequested;

        await RegisterClientScriptAsync();

        _web.ZoomFactor = Math.Clamp(_settings.Zoom, 0.25, 5.0);

        Updater.CleanupAfterUpdate();
        if (_settings.AutoUpdateCheck && (_settings.LastUpdateCheck is not DateTime last || DateTime.UtcNow - last > TimeSpan.FromHours(12)))
        {
            _ = Task.Delay(TimeSpan.FromSeconds(8)).ContinueWith(_ =>
            {
                if (!IsDisposed && IsHandleCreated) BeginInvoke(new Action(() => _ = CheckUpdatesAsync(silent: true)));
            });
        }

        if (!string.IsNullOrWhiteSpace(_startServer))
            ShowConnectPage(_startServer, autoConnect: true);
        else if (!string.IsNullOrWhiteSpace(_settings.ServerUrl))
            GoToServer();
        else
            ShowConnectPage();
    }

    // ------------------------------------------------------------- Navigation

    private void GoToServer()
    {
        if (_core == null) return;
        if (string.IsNullOrWhiteSpace(_settings.ServerUrl))
        {
            ShowConnectPage();
            return;
        }
        // Zuerst eine lokale Lade-Seite mit Fensterknöpfen zeigen: Sie bleibt sichtbar und bedienbar,
        // bis der Server antwortet. Ohne sie wäre das rahmenlose Fenster bis dahin leer und ließe sich
        // weder verschieben noch schließen (bei einem ausgeschalteten Server bis zu ~20 s).
        ShowPage(new
        {
            mode = "loading",
            frameless = _settings.Frameless,
            maximized = WindowState == FormWindowState.Maximized,
            server = _settings.ServerUrl,
        });
        _serverTarget = _settings.ServerUrl.TrimEnd('/');
    }

    private void StartServerNavigation(string baseUrl)
    {
        if (_core == null) return;
        // Das Web-Interface wird vom Server selbst ausgeliefert: dadurch greifen
        // dessen Plugins (z. B. JavaScript Injector, Intro Skipper, Custom Tabs)
        // und das unter "Branding" hinterlegte CSS ohne Umwege.
        _rejectedCerts.Clear();
        _core.Navigate(baseUrl + "/web/");
        _reachCts?.Cancel();
        var cts = _reachCts = new CancellationTokenSource(TimeSpan.FromSeconds(7));
        _ = CheckReachableAsync(baseUrl, cts);
    }

    /// <summary>
    /// Ist der Rechner des Servers aus, meldet WebView2 den Fehler erst nach dem TCP-Timeout (~20 s).
    /// Kommt hier binnen 7 s gar keine HTTP-Antwort, wird die Fehlerseite schon vorher gezeigt.
    /// Jede Antwort (auch 503 beim Neustart) und jeder andere Fehler bleibt Sache von WebView2.
    /// </summary>
    private async Task CheckReachableAsync(string baseUrl, CancellationTokenSource cts)
    {
        try
        {
            using var response = await _http.GetAsync(baseUrl + "/System/Info/Public",
                HttpCompletionOption.ResponseHeadersRead, cts.Token);
            return;
        }
        catch (OperationCanceledException) when (cts.IsCancellationRequested)
        {
            // Zeitüberschreitung – oder abgelöst (dann ist cts nicht mehr _reachCts)
        }
        catch (Exception)
        {
            return;
        }
        if (cts != _reachCts || _serverNavId == 0 || _core == null || IsDisposed) return;
        _serverNavId = 0;
        ShowErrorPage(CoreWebView2WebErrorStatus.ServerUnreachable, null);
    }

    private void OnNavigationStarting(object? sender, CoreWebView2NavigationStartingEventArgs e)
    {
        _onLocalPage = _pendingLocalPage;
        _pendingLocalPage = false;
        if (!_onLocalPage) _serverNavId = e.NavigationId;
    }

    private void OnContentLoading(object? sender, CoreWebView2ContentLoadingEventArgs e)
    {
        EndPageMenu();
        _menuOwn = _menuAdmin = _windowMenuOpen = false;   // die neue Seite meldet sich selbst
        // Das Dokument des Servers kommt an: Erreichbarkeitsprüfung wird nicht mehr gebraucht
        if (e.NavigationId != _serverNavId) return;
        _serverNavId = 0;
        _reachCts?.Cancel();
    }

    private void OnNavigationCompleted(object? sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        UpdateTitle();
        if (e.NavigationId == _serverNavId) _serverNavId = 0;

        // Lade-Seite steht (inkl. Fensterknöpfen) -> jetzt zum Server
        if (_onLocalPage && e.IsSuccess && _serverTarget != null)
        {
            var target = _serverTarget;
            _serverTarget = null;
            StartServerNavigation(target);
            return;
        }
        if (e.IsSuccess || _onLocalPage) return;

        var status = e.WebErrorStatus;
        if (status is CoreWebView2WebErrorStatus.OperationCanceled or CoreWebView2WebErrorStatus.ConnectionAborted)
            return; // abgebrochen / in Download umgewandelt

        string? certHost = null;
        (string, string)? offered = null;
        if (IsCertificateError(status) && Uri.TryCreate(_core?.Source, UriKind.Absolute, out var failed)
            && _rejectedCerts.TryGetValue(AppSettings.CertificateKey(failed), out var fingerprint))
        {
            certHost = failed.Host;
            offered = (AppSettings.CertificateKey(failed), fingerprint);
        }

        ShowErrorPage(status, certHost, offered);
    }

    private void ShowErrorPage(CoreWebView2WebErrorStatus status, string? certHost, (string Key, string Fingerprint)? offered = null)
    {
        _offeredCert = offered;
        var changed = offered is { } o && _settings.TrustedCertificates.ContainsKey(o.Key);
        ShowPage(new
        {
            mode = "error",
            frameless = _settings.Frameless,
            maximized = WindowState == FormWindowState.Maximized,
            server = _settings.ServerUrl,
            message = changed
                ? "Der Server zeigt ein anderes Zertifikat als das bestätigte. Vertraue ihm nur, wenn es erneuert wurde – " +
                  "sonst könnte jemand die Verbindung umleiten."
                : DescribeError(status),
            status = offered is { } c ? $"{status}  ·  SHA-256 {c.Fingerprint}" : status.ToString(),
            certHost,
        });
    }

    private static bool IsCertificateError(CoreWebView2WebErrorStatus status) => status
        is CoreWebView2WebErrorStatus.CertificateCommonNameIsIncorrect
        or CoreWebView2WebErrorStatus.CertificateExpired
        or CoreWebView2WebErrorStatus.ClientCertificateContainsErrors
        or CoreWebView2WebErrorStatus.CertificateRevoked
        or CoreWebView2WebErrorStatus.CertificateIsInvalid;

    private static string DescribeError(CoreWebView2WebErrorStatus status) => status switch
    {
        CoreWebView2WebErrorStatus.HostNameNotResolved => "Der Servername konnte nicht aufgelöst werden (DNS).",
        CoreWebView2WebErrorStatus.CannotConnect or CoreWebView2WebErrorStatus.ServerUnreachable =>
            "Der Server ist nicht erreichbar. Läuft Jellyfin und ist der Rechner im Netzwerk?",
        CoreWebView2WebErrorStatus.Timeout => "Zeitüberschreitung beim Verbinden mit dem Server.",
        CoreWebView2WebErrorStatus.ConnectionReset or CoreWebView2WebErrorStatus.Disconnected =>
            "Die Verbindung wurde unterbrochen.",
        _ when IsCertificateError(status) =>
            "Das TLS-Zertifikat des Servers ist ungültig oder selbstsigniert.",
        _ => "Die Seite konnte nicht geladen werden.",
    };

    private void OnServerCertificateError(object? sender, CoreWebView2ServerCertificateErrorDetectedEventArgs e)
    {
        if (!Uri.TryCreate(e.RequestUri, UriKind.Absolute, out var uri)) return;
        using var certificate = e.ServerCertificate.ToX509Certificate2();
        var key = AppSettings.CertificateKey(uri);
        var fingerprint = AppSettings.Fingerprint(certificate);
        // WebView2 merkt sich die Freigabe je Host und Zertifikat; ein anderes Zertifikat kommt wieder hier an
        if (_settings.IsCertificateTrusted(key, fingerprint))
            e.Action = CoreWebView2ServerCertificateErrorAction.AlwaysAllow;
        else
            _rejectedCerts[key] = fingerprint;
    }

    private void OnNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var uri)) return;

        // Seiten des eigenen Servers dürfen ein eigenes Fenster öffnen (gleiche Anmeldung)
        if (IsServerUri(uri)) return;

        // Externe Links (IMDb, TMDB, Trailer, ...) im Standardbrowser öffnen
        e.Handled = true;
        if (uri.Scheme is "http" or "https" or "mailto")
            OpenExternal(uri.AbsoluteUri);
    }

    private bool IsServerUri(Uri uri) =>
        Uri.TryCreate(_settings.ServerUrl, UriKind.Absolute, out var server)
        && string.Equals(server.Scheme, uri.Scheme, StringComparison.OrdinalIgnoreCase)
        && string.Equals(server.Host, uri.Host, StringComparison.OrdinalIgnoreCase)
        && server.Port == uri.Port;

    private void UpdateTitle()
    {
        var title = _core?.DocumentTitle?.Trim();
        Text = _onLocalPage || string.IsNullOrWhiteSpace(title) || title == "Jellyfin"
            ? "JellyDrax Beta"
            : title + " – JellyDrax Beta";
    }

    // ----------------------------------------------------- JellyDrax-Design

    /// <summary>
    /// Fügt jellydrax.js (inkl. CSS und gespeicherter Einstellungen) in jede Seite ein.
    /// Das Skript prüft selbst, ob es sich um das Jellyfin-Web-Interface handelt.
    /// </summary>
    private async Task RegisterClientScriptAsync()
    {
        if (_core == null) return;
        if (_clientScriptId != null)
            _core.RemoveScriptToExecuteOnDocumentCreated(_clientScriptId);

        var version = Assembly.GetExecutingAssembly().GetName().Version?.ToString(3) ?? "?";
        var bootstrap = new StringBuilder()
            .Append("window.__JDX_VERSION__=").Append(JsonSerializer.Serialize(version)).Append(';')
            .Append("window.__JDX_FEATURES__={\"updates\":true,\"frameless\":true};")
            .Append("window.__JDX_CSS__=").Append(_clientCssJson).Append(';')
            .Append("window.__JDX_SETTINGS__=").Append(_settings.Client?.ToJsonString() ?? "null").Append(";\n")
            .Append(_clientJs)
            .ToString();
        _clientScriptId = await _core.AddScriptToExecuteOnDocumentCreatedAsync(bootstrap);
    }

    private async void OnWebResourceRequested(object? sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        if (_env == null || !_settings.IgnoreServerCss) return;
        if (!Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out var uri) || !IsServerUri(uri)) return;

        if (uri.AbsolutePath.Contains("/Branding/Css", StringComparison.OrdinalIgnoreCase))
        {
            e.Response = _env.CreateWebResourceResponse(new MemoryStream(), 200, "OK", "Content-Type: text/css");
            return;
        }
        if (!string.Equals(e.Request.Method, "GET", StringComparison.OrdinalIgnoreCase)) return;

        // Konfiguration selbst abrufen und nur das CustomCss leeren – alles andere bleibt unverändert.
        var deferral = e.GetDeferral();
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, uri);
            foreach (var header in e.Request.Headers)
            {
                if (header.Key.Equals("Host", StringComparison.OrdinalIgnoreCase)) continue;
                request.Headers.TryAddWithoutValidation(header.Key, header.Value);
            }
            using var response = await _http.SendAsync(request);
            if (!response.IsSuccessStatusCode) return;
            if (JsonNode.Parse(await response.Content.ReadAsStringAsync()) is not JsonObject json) return;
            json["CustomCss"] = "";
            var body = new MemoryStream(Encoding.UTF8.GetBytes(json.ToJsonString()));
            e.Response = _env.CreateWebResourceResponse(body, 200, "OK",
                "Content-Type: application/json; charset=utf-8\nCache-Control: no-store");
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex); // ohne Response lädt WebView2 die Originaldaten
        }
        finally
        {
            deferral.Complete();
        }
    }

    private async Task SaveClientSettingsAsync(JsonNode? settings)
    {
        if (settings is not JsonObject obj) return;
        _settings.Client = obj;
        _settings.Save();
        await RegisterClientScriptAsync(); // beim nächsten Laden aktuelle Werte
    }

    // ----------------------------------------------------------------- Updates

    private void SetUpdState(string state, double percent = 0)
    {
        _updState = state;
        _updPercent = percent;
        PostUpdateStatus();
    }

    private void PostUpdateStatus()
    {
        if (_core == null || _onLocalPage) return;
        _core.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            jdx = "update",
            state = _updState,
            current = Updater.CurrentDisplay,
            latest = _latest?.Display,
            notes = _latest?.Notes,
            url = _latest?.HtmlUrl,
            percent = Math.Round(_updPercent),
            error = _updError,
            auto = _settings.AutoUpdateCheck,
            mode = Updater.IsInstalled ? "installer" : "portable",
        }));
    }

    private async Task CheckUpdatesAsync(bool silent)
    {
        if (_updBusy) return;
        _updBusy = true;
        if (!silent) SetUpdState("checking");
        try
        {
            _latest = await _updater.GetLatestAsync(CancellationToken.None);
            _settings.LastUpdateCheck = DateTime.UtcNow;
            _settings.Save();
            _updError = null;
            SetUpdState(Updater.IsNewer(_latest) ? "available" : "none");
        }
        catch (Exception ex)
        {
            // Beim automatischen Prüfen im Hintergrund keine Fehlermeldung anzeigen
            if (!silent)
            {
                _updError = ex is HttpRequestException ? "Keine Verbindung zu GitHub: " + ex.Message : ex.Message;
                SetUpdState("error");
            }
        }
        finally
        {
            _updBusy = false;
        }
    }

    private async Task InstallUpdateAsync()
    {
        if (_updBusy || _latest == null || !Updater.IsNewer(_latest)) return;
        _updBusy = true;
        try
        {
            var installed = Updater.IsInstalled;
            var asset = installed ? _latest.Setup : _latest.Exe;
            if (asset == null)
                throw new InvalidOperationException(installed ? "Im Release fehlt der Installer." : "Im Release fehlt JellyDrax-Beta.exe.");

            var exe = Environment.ProcessPath ?? Application.ExecutablePath;
            string target;
            if (installed)
            {
                Directory.CreateDirectory(Updater.DownloadDir);
                target = Path.Combine(Updater.DownloadDir, asset.Name);
            }
            else
            {
                // neben die laufende EXE (gleiches Laufwerk -> Tausch per Umbenennen)
                target = exe + ".download";
            }

            SetUpdState("downloading");
            var progress = new Progress<double>(p => { if (p - _updPercent >= 1 || p >= 100) SetUpdState("downloading", p); });
            await _updater.DownloadAsync(asset, target, progress, CancellationToken.None);

            SetUpdState("installing", 100);
            await Task.Delay(800);
            if (installed)
            {
                // Installer wartet, bis JellyDrax beendet ist, installiert still und startet JellyDrax neu
                Process.Start(new ProcessStartInfo(target, "/S /UPDATE") { UseShellExecute = true });
            }
            else
            {
                var old = exe + ".old";
                if (File.Exists(old)) File.Delete(old);
                File.Move(exe, old);   // eine laufende EXE darf umbenannt werden
                try
                {
                    File.Move(target, exe);
                }
                catch
                {
                    File.Move(old, exe); // alte Version zurück, sonst fehlte die EXE ganz
                    throw;
                }
                Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true });
            }
            Close();
        }
        catch (Exception ex)
        {
            _updError = ex is UnauthorizedAccessException
                ? "Keine Schreibrechte im Programmordner. Bitte die neue Version manuell herunterladen."
                : ex.Message;
            SetUpdState("error");
        }
        finally
        {
            _updBusy = false;
        }
    }

    private async Task CheckUpdatesFromMenuAsync()
    {
        if (!_onLocalPage && _core != null)
        {
            await _core.ExecuteScriptAsync("window.JellyDrax && (JellyDrax.openSettings('updates'), JellyDrax.checkUpdates())");
            return;
        }
        // auf der Verbindungsseite: einfacher Dialog
        await CheckUpdatesAsync(silent: false);
        if (_updState == "available" && _latest != null)
        {
            var answer = MessageBox.Show(this, $"JellyDrax Beta {_latest.Display} ist verfügbar (installiert: {Updater.CurrentDisplay}).\n\nJetzt aktualisieren? JellyDrax startet danach neu.",
                "Update verfügbar", MessageBoxButtons.YesNo, MessageBoxIcon.Information);
            if (answer == DialogResult.Yes) await InstallUpdateAsync();
            if (_updState == "error") MessageBox.Show(this, _updError, "Update", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        else if (_updState == "none")
            MessageBox.Show(this, $"JellyDrax Beta {Updater.CurrentDisplay} ist aktuell.", "Update", MessageBoxButtons.OK, MessageBoxIcon.Information);
        else if (_updState == "error")
            MessageBox.Show(this, _updError, "Update", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    /// <summary>
    /// Ruft Bewertungen (IMDb/Rotten Tomatoes/Metacritic) über die OMDb-API ab und gibt sie an die Seite zurück.
    /// Aus Sicherheitsgründen ausschließlich https://www.omdbapi.com.
    /// </summary>
    private async Task ProxyFetchAsync(string? id, string? url)
    {
        if (_core == null || string.IsNullOrEmpty(id)) return;
        object result;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps ||
            !(uri.Host.Equals("www.omdbapi.com", StringComparison.OrdinalIgnoreCase) || uri.Host.Equals("omdbapi.com", StringComparison.OrdinalIgnoreCase)))
        {
            result = new { jdx = "fetchResult", id, ok = false, error = "Adresse nicht erlaubt" };
        }
        else
        {
            try
            {
                using var response = await _http.GetAsync(uri);
                var body = await response.Content.ReadAsStringAsync();
                // OMDb antwortet bei falschem Schlüssel mit 401 und JSON-Fehlertext -> trotzdem weiterreichen
                result = new { jdx = "fetchResult", id, ok = response.IsSuccessStatusCode || response.StatusCode == System.Net.HttpStatusCode.Unauthorized, status = (int)response.StatusCode, body };
            }
            catch (Exception ex)
            {
                result = new { jdx = "fetchResult", id, ok = false, error = ex.Message };
            }
        }
        _core?.PostWebMessageAsJson(JsonSerializer.Serialize(result));
    }

    /// <summary>Färbt die Windows-Titelleiste passend zum Theme (ab Windows 11; unter Windows 10 ohne Wirkung).</summary>
    private void SetTitleBarColors(string? caption, string? text)
    {
        static int? ToColorRef(string? hex)
        {
            if (hex == null || !System.Text.RegularExpressions.Regex.IsMatch(hex, "^#[0-9a-fA-F]{6}$")) return null;
            var r = Convert.ToInt32(hex.Substring(1, 2), 16);
            var g = Convert.ToInt32(hex.Substring(3, 2), 16);
            var b = Convert.ToInt32(hex.Substring(5, 2), 16);
            return r | (g << 8) | (b << 16); // COLORREF = 0x00BBGGRR
        }

        if (ToColorRef(caption) is int c)
        {
            DwmSetWindowAttribute(Handle, 35 /* DWMWA_CAPTION_COLOR */, ref c, sizeof(int));
            DwmSetWindowAttribute(Handle, 34 /* DWMWA_BORDER_COLOR */, ref c, sizeof(int));
        }
        if (ToColorRef(text) is int t)
            DwmSetWindowAttribute(Handle, 36 /* DWMWA_TEXT_COLOR */, ref t, sizeof(int));
    }

    private void ToggleClientSettings()
    {
        if (_core == null || _onLocalPage) return;
        _ = _core.ExecuteScriptAsync("window.JellyDrax && window.JellyDrax.toggleSettings()");
    }

    // ------------------------------------------------- Kontextmenü (Rechtsklick auf leere Fläche)
    // Ohne Speichern unter, Weitere Tools, Teilen, Drucken und Untersuchen; dafür Screenshot,
    // Adminbereich (nur für Administratoren) und Client-Einstellungen. Text, Links, Bilder und
    // Eingabefelder behalten das normale Menü.

    private static readonly HashSet<string> HiddenMenuNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "saveAs", "share", "print", "inspectElement", "moreTools", "webCapture", "other"
    };
    private static readonly string[] HiddenMenuLabels =
    {
        "speichern unter", "weitere tools", "teilen", "drucken", "untersuchen",
        "save as", "more tools", "share", "print", "inspect"
    };

    private static bool IsHiddenMenuItem(CoreWebView2ContextMenuItem item)
    {
        if (HiddenMenuNames.Contains(item.Name ?? "")) return true;
        var label = (item.Label ?? "").Replace("&", "").Trim().TrimEnd('.', '…').Trim().ToLowerInvariant();
        return Array.IndexOf(HiddenMenuLabels, label) >= 0;
    }

    private void OnContextMenuRequested(object? sender, CoreWebView2ContextMenuRequestedEventArgs e)
    {
        EndPageMenu();
        if (_core == null) return;
        var t = e.ContextMenuTarget;
        bool blank = t.Kind == CoreWebView2ContextMenuTargetKind.Page
            && !t.HasSelection && !t.HasLinkUri && !t.IsEditable && !t.HasSourceUri;
        if (!blank && _onLocalPage) return;

        try
        {
            // hat die Seite vorab gemeldet (ctx-state); nur Seiten des eigenen Servers können das, und nur deren Auswahl
            // kommt auch zurück. Überall sonst erscheint sofort das Menü von WebView2
            bool admin = !_onLocalPage && _menuAdmin, own = !_onLocalPage && _menuOwn;
            var items = e.MenuItems;
            var actions = new Dictionary<int, Action>();
            if (!blank)
            {
                if (own) ShowPageMenu(e, items, actions);
                return;
            }
            for (int i = items.Count - 1; i >= 0; i--)
                if (IsHiddenMenuItem(items[i])) items.RemoveAt(i);
            // doppelte, führende und abschließende Trennlinien entfernen
            for (int i = items.Count - 1; i >= 0; i--)
            {
                bool sep = items[i].Kind == CoreWebView2ContextMenuItemKind.Separator;
                if (sep && (i == 0 || i == items.Count - 1 || items[i - 1].Kind == CoreWebView2ContextMenuItemKind.Separator))
                    items.RemoveAt(i);
            }

            var env = _core.Environment;
            var added = new List<CoreWebView2ContextMenuItem>();
            var shot = env.CreateContextMenuItem("Screenshot", null, CoreWebView2ContextMenuItemKind.Command);
            shot.CustomItemSelected += (_, _) => StartScreenshot();
            actions[shot.CommandId] = StartScreenshot;
            added.Add(shot);

            if (!_onLocalPage)
            {
                if (admin)
                {
                    var dash = env.CreateContextMenuItem("Adminbereich", null, CoreWebView2ContextMenuItemKind.Command);
                    void OpenDashboard() { if (_core != null && !_onLocalPage) _ = _core.ExecuteScriptAsync("location.hash = '#/dashboard'"); }
                    dash.CustomItemSelected += (_, _) => OpenDashboard();
                    actions[dash.CommandId] = OpenDashboard;
                    added.Add(dash);
                }
                var set = env.CreateContextMenuItem("Client-Einstellungen", null, CoreWebView2ContextMenuItemKind.Command);
                void OpenClientSettings() { if (_core != null && !_onLocalPage) _ = _core.ExecuteScriptAsync("window.JellyDrax && window.JellyDrax.openSettings()"); }
                set.CustomItemSelected += (_, _) => OpenClientSettings();
                actions[set.CommandId] = OpenClientSettings;
                added.Add(set);
            }

            if (items.Count > 0)
                items.Add(env.CreateContextMenuItem("", null, CoreWebView2ContextMenuItemKind.Separator));
            foreach (var it in added) items.Add(it);
            if (own) ShowPageMenu(e, items, actions);
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
        }
    }

    // Design Fade: Das Menü von WebView2 lässt sich nicht gestalten. Die Seite zeichnet es deshalb selbst (jellydrax.js,
    // openCtx) und meldet den gewählten Eintrag zurück; ausgeführt wird er weiterhin von WebView2 (SelectedCommandId).
    private sealed record PageMenu(int Seq, CoreWebView2ContextMenuRequestedEventArgs Args, CoreWebView2Deferral Deferral,
        HashSet<int> Ids, Dictionary<int, Action> Actions);
    private PageMenu? _pageMenu;
    private int _pageMenuSeq;
    private bool _menuOwn, _menuAdmin;   // von der Seite gemeldet: zeichnet das Menü selbst (Fade), Nutzer ist Administrator
    private bool _windowMenuOpen;        // Fade: Menü der Kopfleiste ist offen (zeichnet die Seite ohne Zutun der App)

    private void ShowPageMenu(CoreWebView2ContextMenuRequestedEventArgs e, IList<CoreWebView2ContextMenuItem> items,
        Dictionary<int, Action> actions)
    {
        if (_core == null) return;
        EndPageMenu();
        var ids = new HashSet<int>();
        var list = DescribeMenu(items, ids);
        if (list.Count == 0) return;
        var seq = ++_pageMenuSeq;
        _core.PostWebMessageAsJson(new JsonObject
        {
            ["jdx"] = "ctx-menu", ["seq"] = seq, ["x"] = e.Location.X, ["y"] = e.Location.Y, ["items"] = list,
        }.ToJsonString());
        e.Handled = true;
        _pageMenu = new PageMenu(seq, e, e.GetDeferral(), ids, actions);
    }

    private static JsonArray DescribeMenu(IList<CoreWebView2ContextMenuItem> items, HashSet<int> ids)
    {
        var list = new JsonArray();
        foreach (var it in items)
        {
            var node = new JsonObject
            {
                ["id"] = it.CommandId,
                ["name"] = it.Name ?? "",
                ["label"] = (it.Label ?? "").Replace("&&", "\u0001").Replace("&", "").Replace("\u0001", "&"),
                ["key"] = it.ShortcutKeyDescription ?? "",
                ["kind"] = it.Kind.ToString(),
                ["on"] = it.IsEnabled,
                ["checked"] = it.IsChecked,
            };
            if (it.Kind == CoreWebView2ContextMenuItemKind.Submenu) node["items"] = DescribeMenu(it.Children, ids);
            else if (it.Kind != CoreWebView2ContextMenuItemKind.Separator && it.IsEnabled) ids.Add(it.CommandId);
            list.Add(node);
        }
        return list;
    }

    // Menü der Seite beenden: mit dem gewählten Eintrag oder ohne Auswahl (id = null)
    private void EndPageMenu(int? id = null)
    {
        var menu = _pageMenu;
        if (menu == null) return;
        _pageMenu = null;
        Action? action = null;
        try
        {
            if (id is int cmd && menu.Ids.Contains(cmd) && !menu.Actions.TryGetValue(cmd, out action))
                menu.Args.SelectedCommandId = cmd;
        }
        catch (Exception ex) { Debug.WriteLine(ex); }
        try { menu.Deferral.Complete(); }
        catch (Exception ex) { Debug.WriteLine(ex); }
        action?.Invoke();
    }

    // Windows-Ausschnitt-Werkzeug (wie Win+Umschalt+S); ältere Systeme: Snipping Tool
    private static void StartScreenshot()
    {
        try { Process.Start(new ProcessStartInfo("ms-screenclip:") { UseShellExecute = true }); }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
            try { Process.Start(new ProcessStartInfo("snippingtool.exe") { UseShellExecute = true }); }
            catch (Exception ex2) { Debug.WriteLine(ex2); }
        }
    }

    // ------------------------------------------------- Lokale Seiten (Verbinden/Fehler)

    private static string LoadResource(string name)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)
                           ?? throw new InvalidOperationException($"Ressource {name} fehlt.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }

    private void ShowPage(object state)
    {
        if (_core == null) return;
        // System.Text.Json maskiert <, > und & -> sicher innerhalb von <script>
        // gewähltes Design: färbt „Drax“ im Schriftzug wie in der Jellyfin-Oberfläche
        string? theme = _settings.Client?["theme"] is JsonValue tv && tv.TryGetValue<string>(out var t) ? t : null;
        var html = _pageTemplate.Replace("/*__STATE__*/", "window.__STATE__ = " + JsonSerializer.Serialize(state) + ";"
            + "window.__THEME__ = " + JsonSerializer.Serialize(theme) + ";");
        // eine noch ausstehende Server-Navigation (Lade-Seite) und deren Prüfung verwerfen
        _serverTarget = null;
        _serverNavId = 0;
        _reachCts?.Cancel();
        _reachCts = null;
        _pendingLocalPage = true;
        _core.NavigateToString(html);
    }

    private void ShowConnectPage(string? prefill = null, bool autoConnect = false)
    {
        ShowPage(new
        {
            mode = "connect",
            frameless = _settings.Frameless,
            maximized = WindowState == FormWindowState.Maximized,
            server = prefill ?? _settings.ServerUrl ?? "",
            recent = _settings.RecentServers,
            autoConnect,
            canGoBack = !string.IsNullOrWhiteSpace(_settings.ServerUrl),
        });
    }

    private async void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        // JellyDrax-Einstellungen aus dem Web-Interface des eigenen Servers
        if (!_onLocalPage && Uri.TryCreate(e.Source, UriKind.Absolute, out var source) && IsServerUri(source))
        {
            try
            {
                var msg = JsonNode.Parse(e.WebMessageAsJson);
                switch ((string?)msg?["jdx"])
                {
                    case "win":
                        HandleWindowMessage(msg!);
                        break;
                    case "ctx":
                        if (_pageMenu != null && (int?)msg!["seq"] == _pageMenu.Seq) EndPageMenu((int?)msg["id"]);
                        break;
                    case "ctx-state":
                        _menuOwn = (bool?)msg!["own"] ?? false;
                        _menuAdmin = (bool?)msg!["admin"] ?? false;
                        break;
                    case "save":
                        await SaveClientSettingsAsync(msg!["settings"]?.DeepClone());
                        break;
                    case "chrome":
                        SetTitleBarColors((string?)msg!["caption"], (string?)msg["text"]);
                        break;
                    case "fetch":
                        await ProxyFetchAsync((string?)msg!["id"], (string?)msg["url"]);
                        break;
                    case "update-get":
                        PostUpdateStatus();
                        break;
                    case "update-check":
                        await CheckUpdatesAsync(silent: false);
                        break;
                    case "update-install":
                        await InstallUpdateAsync();
                        break;
                    case "update-settings":
                        if (msg!["auto"] is JsonValue a && a.TryGetValue<bool>(out var auto)) _settings.AutoUpdateCheck = auto;
                        _settings.Save();
                        PostUpdateStatus();
                        break;
                }
            }
            catch (Exception ex)
            {
                Debug.WriteLine(ex);
            }
            return;
        }

        // Sonst nur Nachrichten der eigenen lokalen Seite verarbeiten. Sie bleibt auch noch bedienbar,
        // während schon zum Server navigiert wird (Lade-Seite) – Server-Seiten kommen immer über http(s).
        if (e.Source.StartsWith("http", StringComparison.OrdinalIgnoreCase)) return;

        try
        {
            using var doc = JsonDocument.Parse(e.WebMessageAsJson);
            var root = doc.RootElement;
            if (root.TryGetProperty("jdx", out var jdx) && jdx.GetString() == "win")
            {
                HandleWindowMessage(JsonNode.Parse(e.WebMessageAsJson)!);
                return;
            }
            var type = root.GetProperty("type").GetString();
            switch (type)
            {
                case "connect":
                    await ConnectAsync(
                        root.GetProperty("url").GetString() ?? "",
                        root.TryGetProperty("insecure", out var ins) && ins.GetBoolean());
                    break;
                case "cancel":
                    _probeCts?.Cancel();
                    break;
                case "retry":
                    GoToServer();
                    break;
                case "changeServer":
                    ShowConnectPage();
                    break;
                case "trustCert":
                    // Nur das Zertifikat, das die Fehlerseite angezeigt hat – nie eine Angabe aus der Nachricht
                    if (_offeredCert is { } cert)
                    {
                        _offeredCert = null;
                        _settings.TrustCertificate(cert.Key, cert.Fingerprint);
                        _settings.Save();
                    }
                    GoToServer();
                    break;
                case "removeRecent":
                    var url = root.GetProperty("url").GetString();
                    _settings.RecentServers.RemoveAll(r => string.Equals(r, url, StringComparison.OrdinalIgnoreCase));
                    _settings.Save();
                    break;
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
        }
    }

    private async Task ConnectAsync(string input, bool acceptInvalidCertificate)
    {
        _probeCts?.Cancel();
        var cts = _probeCts = new CancellationTokenSource();
        try
        {
            var (info, error) = await ServerProbe.ProbeAsync(input, acceptInvalidCertificate, cts.Token);
            if (cts.IsCancellationRequested || !_onLocalPage) return;

            if (info == null)
            {
                _core?.PostWebMessageAsJson(JsonSerializer.Serialize(new { type = "connectResult", ok = false, error }));
                return;
            }

            foreach (var (key, fingerprint) in info.Certificates)
                _settings.TrustCertificate(key, fingerprint);
            _settings.ServerUrl = info.BaseUrl;
            _settings.AddRecent(info.BaseUrl);
            _settings.Save();

            _core?.PostWebMessageAsJson(JsonSerializer.Serialize(new
            {
                type = "connectResult", ok = true, name = info.Name, version = info.Version, url = info.BaseUrl,
            }));
            await Task.Delay(400);
            GoToServer();
        }
        catch (OperationCanceledException)
        {
            // vom Benutzer abgebrochen
        }
    }

    // ---------------------------------------------------------------- Vollbild

    private void OnElementFullscreenChanged()
    {
        // Video-Player fordert Vollbild an/beendet es
        SetWindowFullscreen(_core!.ContainsFullScreenElement || _userFullscreen);
    }

    private void ToggleFullscreen()
    {
        if (_core?.ContainsFullScreenElement == true)
        {
            _userFullscreen = false;
            _ = _core.ExecuteScriptAsync("document.exitFullscreen && document.exitFullscreen()");
            return;
        }
        _userFullscreen = !_fullscreen;
        SetWindowFullscreen(_userFullscreen);
    }

    private void SetWindowFullscreen(bool on)
    {
        if (on == _fullscreen) return;
        _fullscreen = on;
        SuspendLayout();
        if (on)
        {
            _restoreState = WindowState;
            _restoreBorder = FormBorderStyle;
            if (WindowState == FormWindowState.Maximized)
                WindowState = FormWindowState.Normal; // sonst bleibt die Taskleiste sichtbar
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
        }
        else
        {
            FormBorderStyle = _restoreBorder;
            WindowState = _restoreState == FormWindowState.Minimized ? FormWindowState.Normal : _restoreState;
        }
        ResumeLayout();
        PostWinState();
    }

    // ------------------------------------------- Fenster ohne Titelleiste
    // Die Titelleiste wird über WM_NCCALCSIZE entfernt (wie bei Windows Terminal/Edge): Schatten,
    // abgerundete Ecken, Größenänderung links/rechts/unten, Andocken und Animationen bleiben erhalten.
    // Verschieben, Größe oben, Doppelklick und Fenstermenü meldet die Oberfläche (jdx: "win").

    private const int WM_NCCALCSIZE = 0x0083, WM_NCLBUTTONDOWN = 0x00A1;
    private const int HTCAPTION = 2, HTTOP = 12, HTTOPLEFT = 13, HTTOPRIGHT = 14;
    private const int SC_SIZE = 0xF000, SC_MOVE = 0xF010, SC_MINIMIZE = 0xF020, SC_MAXIMIZE = 0xF030, SC_RESTORE = 0xF120;
    private const uint MF_BYCOMMAND = 0x0000, MF_ENABLED = 0x0000, MF_GRAYED = 0x0001;
    private const uint TPM_RETURNCMD = 0x0100, TPM_RIGHTBUTTON = 0x0002;
    private const uint SWP_NOSIZE = 0x0001, SWP_NOMOVE = 0x0002, SWP_NOZORDER = 0x0004, SWP_NOACTIVATE = 0x0010, SWP_FRAMECHANGED = 0x0020;

    [StructLayout(LayoutKind.Sequential)]
    private struct RECT { public int Left, Top, Right, Bottom; }

    [StructLayout(LayoutKind.Sequential)]
    private struct NCCALCSIZE_PARAMS { public RECT Rgrc0, Rgrc1, Rgrc2; public IntPtr LpPos; }

    [DllImport("user32.dll")] private static extern bool ReleaseCapture();
    [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] private static extern bool PostMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
    [DllImport("user32.dll")] private static extern bool IsZoomed(IntPtr hWnd);
    [DllImport("user32.dll")] private static extern uint GetDpiForWindow(IntPtr hWnd);
    [DllImport("user32.dll")] private static extern int GetSystemMetricsForDpi(int index, uint dpi);
    [DllImport("user32.dll")] private static extern int TrackPopupMenuEx(IntPtr menu, uint flags, int x, int y, IntPtr hWnd, IntPtr tpm);
    [DllImport("user32.dll")] private static extern bool EnableMenuItem(IntPtr menu, uint id, uint enable);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr hWnd);

    private bool CustomFrameActive => _settings.Frameless && !_fullscreen && FormBorderStyle == FormBorderStyle.Sizable;

    private int ResizeBorderHeight()
    {
        var dpi = GetDpiForWindow(Handle);
        if (dpi == 0) dpi = 96;
        return GetSystemMetricsForDpi(33 /* SM_CYSIZEFRAME */, dpi) + GetSystemMetricsForDpi(92 /* SM_CXPADDEDBORDER */, dpi);
    }

    private void ApplyFrame()
    {
        if (IsHandleCreated)
            SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED);
    }

    private void SetFrameless(bool on)
    {
        _settings.Frameless = on;
        _settings.Save();
        ApplyFrame();
        if (_onLocalPage) ShowConnectPage(); else PostWinState();
    }

    private bool _lastPostedMax;

    private void PostWinState()
    {
        if (_core == null) return;
        _lastPostedMax = WindowState == FormWindowState.Maximized && !_fullscreen;
        _core.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            jdx = "win-state",
            frameless = _settings.Frameless,
            maximized = _lastPostedMax,
            fullscreen = _fullscreen,
        }));
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        var max = WindowState == FormWindowState.Maximized && !_fullscreen;
        if (max != _lastPostedMax) PostWinState();
        // Minimiert: WebView2 darf Arbeitsspeicher freigeben (Caches, Grafikpuffer); beim Wiederherstellen normal
        if (_core != null)
        {
            try
            {
                var level = WindowState == FormWindowState.Minimized
                    ? CoreWebView2MemoryUsageTargetLevel.Low
                    : CoreWebView2MemoryUsageTargetLevel.Normal;
                if (_core.MemoryUsageTargetLevel != level) _core.MemoryUsageTargetLevel = level;
            }
            catch (Exception)
            {
                // ältere WebView2-Laufzeit ohne diese Funktion
            }
        }
    }

    private void BeginNonClientAction(int hit)
    {
        ReleaseCapture();
        SendMessage(Handle, WM_NCLBUTTONDOWN, (IntPtr)hit, IntPtr.Zero);
    }

    private void ShowWindowMenu()
    {
        var menu = GetSystemMenu(Handle, false);
        var maximized = WindowState == FormWindowState.Maximized;
        EnableMenuItem(menu, SC_RESTORE, MF_BYCOMMAND | (maximized ? MF_ENABLED : MF_GRAYED));
        EnableMenuItem(menu, SC_MAXIMIZE, MF_BYCOMMAND | (maximized ? MF_GRAYED : MF_ENABLED));
        EnableMenuItem(menu, SC_MOVE, MF_BYCOMMAND | (maximized ? MF_GRAYED : MF_ENABLED));
        EnableMenuItem(menu, SC_SIZE, MF_BYCOMMAND | (maximized ? MF_GRAYED : MF_ENABLED));
        EnableMenuItem(menu, SC_MINIMIZE, MF_BYCOMMAND | MF_ENABLED);
        SetForegroundWindow(Handle);
        var p = Cursor.Position;
        var cmd = TrackPopupMenuEx(menu, TPM_RETURNCMD | TPM_RIGHTBUTTON, p.X, p.Y, Handle, IntPtr.Zero);
        if (cmd != 0) PostMessage(Handle, WM_SYSCOMMAND, (IntPtr)cmd, IntPtr.Zero);
    }

    private void HandleWindowMessage(JsonNode msg)
    {
        switch ((string?)msg["action"])
        {
            case "get":
                PostWinState();
                break;
            case "minimize":
                WindowState = FormWindowState.Minimized;
                break;
            case "maximize":
                if (_fullscreen) ToggleFullscreen();
                else WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized;
                break;
            case "close":
                Close();
                break;
            case "drag":
                if (!_fullscreen) BeginNonClientAction(HTCAPTION);
                break;
            case "resize":
                if (!_fullscreen && WindowState == FormWindowState.Normal)
                {
                    var hit = (string?)msg["edge"] switch { "topleft" => HTTOPLEFT, "topright" => HTTOPRIGHT, _ => HTTOP };
                    BeginNonClientAction(hit);
                }
                break;
            case "menu":
                ShowWindowMenu();
                break;
            case "menu-open":
                _windowMenuOpen = msg["value"] is JsonValue mo && mo.TryGetValue<bool>(out var open) && open;
                break;
            case "key":
                HandleWebHotkey(msg);
                break;
            case "set-frameless":
                if (msg["value"] is JsonValue v && v.TryGetValue<bool>(out var on)) SetFrameless(on);
                break;
        }
    }

    // ---------------------------------------------------------- Tastenkürzel

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        => HandleHotkey(keyData) || base.ProcessCmdKey(ref msg, keyData);

    // Hat die Webseite den Fokus, meldet sie die Tasten zusätzlich selbst (jdx: "win", action: "key"), weil sie
    // nicht immer bis ProcessCmdKey durchgereicht werden. Kommt dieselbe Taste auf beiden Wegen an, zählt sie einmal.
    private Keys _lastHotkey;
    private long _lastHotkeyAt;

    private bool HandleHotkey(Keys keyData)
    {
        if (!IsHotkey(keyData)) return false;
        var now = Environment.TickCount64;
        if (keyData == _lastHotkey && now - _lastHotkeyAt < 300) return true;
        _lastHotkey = keyData;
        _lastHotkeyAt = now;
        RunHotkey(keyData);
        return true;
    }

    private bool IsHotkey(Keys keyData) => keyData switch
    {
        Keys.F11 or (Keys.Alt | Keys.Enter) or Keys.F5 or (Keys.Control | Keys.F5)
            or (Keys.Control | Keys.Shift | Keys.S) or (Keys.Control | Keys.Oemcomma)
            or Keys.F12 or (Keys.Control | Keys.Shift | Keys.I) => true,
        Keys.Escape => _fullscreen && _pageMenu == null && !_windowMenuOpen,   // ein offenes Kontextmenü schließt sich zuerst
        _ => false,
    };

    private void HandleWebHotkey(JsonNode msg)
    {
        var key = (string?)msg["code"] switch
        {
            "F11" => Keys.F11,
            "F5" => Keys.F5,
            "F12" => Keys.F12,
            "Enter" or "NumpadEnter" => Keys.Enter,
            "Escape" => Keys.Escape,
            "KeyS" => Keys.S,
            "KeyI" => Keys.I,
            _ => Keys.None,
        };
        if (key == Keys.None) return;
        bool Flag(string name) => msg[name] is JsonValue v && v.TryGetValue<bool>(out var b) && b;
        if (Flag("ctrl")) key |= Keys.Control;
        if (Flag("shift")) key |= Keys.Shift;
        if (Flag("alt")) key |= Keys.Alt;
        HandleHotkey(key);
    }

    private void ReloadPage()
    {
        if (_onLocalPage) GoToServer(); else _core?.Reload();
    }

    private void RunHotkey(Keys keyData)
    {
        switch (keyData)
        {
            case Keys.F11:
            case Keys.Alt | Keys.Enter:
            case Keys.Escape:
                ToggleFullscreen();
                break;
            case Keys.F5:
                ReloadPage();
                break;
            case Keys.Control | Keys.F5:
                _ = HardReloadAsync(clearCache: false);
                break;
            case Keys.Control | Keys.Shift | Keys.S:
                ShowConnectPage();
                break;
            case Keys.Control | Keys.Oemcomma:
                ToggleClientSettings();
                break;
            case Keys.F12:
            case Keys.Control | Keys.Shift | Keys.I:
                _core?.OpenDevToolsWindow();
                break;
        }
    }

    private async Task HardReloadAsync(bool clearCache)
    {
        if (_core == null) return;
        if (clearCache)
        {
            // Login (localStorage/Cookies) bleibt erhalten, nur zwischengespeicherte Dateien werden gelöscht –
            // hilfreich, wenn Plugins/CSS auf dem Server aktualisiert wurden.
            await _core.Profile.ClearBrowsingDataAsync(
                CoreWebView2BrowsingDataKinds.DiskCache |
                CoreWebView2BrowsingDataKinds.CacheStorage |
                CoreWebView2BrowsingDataKinds.ServiceWorkers);
        }
        if (_onLocalPage)
            GoToServer();
        else
            await _core.CallDevToolsProtocolMethodAsync("Page.reload", "{\"ignoreCache\":true}");
    }

    // --------------------------------------------- Systemmenü (Rechtsklick auf Titelleiste)

    private const int WM_SYSCOMMAND = 0x0112;
    private const uint MF_STRING = 0x0000, MF_SEPARATOR = 0x0800;
    private const int CmdChangeServer = 0x0100, CmdReload = 0x0110, CmdClearCache = 0x0120,
        CmdFullscreen = 0x0130, CmdDevTools = 0x0140, CmdAbout = 0x0150, CmdDesign = 0x0160, CmdUpdate = 0x0170, CmdFrame = 0x0180;

    [DllImport("user32.dll")]
    private static extern IntPtr GetSystemMenu(IntPtr hWnd, bool bRevert);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern bool AppendMenu(IntPtr hMenu, uint uFlags, UIntPtr uIdNewItem, string? lpNewItem);

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);

        // Dunkle Titelleiste (Windows 11 / Windows 10 20H1+)
        var dark = 1;
        DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int));

        ApplyFrame();

        var menu = GetSystemMenu(Handle, false);
        AppendMenu(menu, MF_SEPARATOR, UIntPtr.Zero, null);
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdDesign, "JellyDrax-Design…\tStrg+,");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdChangeServer, "Server wechseln…\tStrg+Umschalt+S");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdReload, "Neu laden\tF5");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdClearCache, "Cache leeren und neu laden");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdFullscreen, "Vollbild\tF11");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdFrame, "Titelleiste ein-/ausblenden");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdDevTools, "Entwicklertools\tF12");
        AppendMenu(menu, MF_SEPARATOR, UIntPtr.Zero, null);
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdUpdate, "Nach Updates suchen …");
        AppendMenu(menu, MF_STRING, (UIntPtr)CmdAbout, "Über JellyDrax Beta");
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_NCCALCSIZE && m.WParam != IntPtr.Zero && CustomFrameActive)
        {
            var before = Marshal.PtrToStructure<NCCALCSIZE_PARAMS>(m.LParam);
            base.WndProc(ref m); // Windows berechnet Rahmen links/rechts/unten
            var after = Marshal.PtrToStructure<NCCALCSIZE_PARAMS>(m.LParam);
            // Titelbereich entfernen; maximiert ragt das Fenster um die Rahmenbreite über den Bildschirm
            after.Rgrc0.Top = before.Rgrc0.Top + (IsZoomed(Handle) ? ResizeBorderHeight() : 0);
            Marshal.StructureToPtr(after, m.LParam, false);
            m.Result = IntPtr.Zero;
            return;
        }
        if (m.Msg == WM_SYSCOMMAND)
        {
            switch ((int)(m.WParam.ToInt64() & 0xFFF0))
            {
                case CmdChangeServer: ShowConnectPage(); return;
                case CmdReload: ReloadPage(); return;
                case CmdClearCache: _ = HardReloadAsync(clearCache: true); return;
                case CmdFullscreen: ToggleFullscreen(); return;
                case CmdDevTools: _core?.OpenDevToolsWindow(); return;
                case CmdAbout: ShowAbout(); return;
                case CmdDesign: ToggleClientSettings(); return;
                case CmdUpdate: _ = CheckUpdatesFromMenuAsync(); return;
                case CmdFrame: SetFrameless(!_settings.Frameless); return;
            }
        }
        base.WndProc(ref m);
    }

    private void ShowAbout()
    {
        var version = Assembly.GetExecutingAssembly().GetName().Version?.ToString(3) ?? "?";
        string runtime;
        try { runtime = CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch { runtime = "?"; }
        MessageBox.Show(this,
            $"JellyDrax Beta {version}\n" +
            $"WebView2 Runtime: {runtime}\n" +
            $"Server: {_settings.ServerUrl ?? "–"}\n" +
            $"Daten: {AppSettings.DataDir}\n\n" +
            "F11 Vollbild · F5 Neu laden · Strg+F5 ohne Cache\n" +
            "Strg+, Design & Media Bar · Strg+Umschalt+S Server wechseln\n" +
            "F12 Entwicklertools · " +
            "Strg + Mausrad / Strg+0 Zoom",
            "Über JellyDrax Beta", MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    // ------------------------------------------------------------ Fensterzustand

    private void RestoreWindowBounds()
    {
        var b = _settings.WindowBounds;
        if (b is { Length: 4 } && b[2] >= 640 && b[3] >= 400)
        {
            var rect = new Rectangle(b[0], b[1], b[2], b[3]);
            // mindestens ein gut greifbarer Streifen muss auf einem Bildschirm liegen (z. B. nach Abstecken eines Monitors)
            if (Screen.AllScreens.Any(s => { var r = Rectangle.Intersect(s.WorkingArea, rect); return r.Width >= 120 && r.Height >= 60; }))
            {
                StartPosition = FormStartPosition.Manual;
                Bounds = rect;
            }
            else
            {
                Size = new Size(Math.Min(b[2], 1280), Math.Min(b[3], 800));
                StartPosition = FormStartPosition.CenterScreen;
            }
        }
        else
        {
            Size = new Size(1280, 800);
            StartPosition = FormStartPosition.CenterScreen;
        }
        if (_settings.Maximized)
            WindowState = FormWindowState.Maximized;
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        _probeCts?.Cancel();
        var state = _fullscreen ? _restoreState : WindowState;
        if (_fullscreen) SetWindowFullscreen(false);

        var bounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
        _settings.WindowBounds = new[] { bounds.X, bounds.Y, bounds.Width, bounds.Height };
        _settings.Maximized = state == FormWindowState.Maximized;
        if (_core != null) _settings.Zoom = _web.ZoomFactor;
        _settings.Save();
        base.OnFormClosing(e);
    }

    private static void OpenExternal(string url)
    {
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
        catch { /* kein Standardbrowser */ }
    }
}
