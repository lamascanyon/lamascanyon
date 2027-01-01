# Changelog

## v2.3.1
- **Complete 6-Language UI Localization (`TR`, `EN`, `DE`, `ES`, `FR`, `RU`):** Eliminated all remaining hardcoded Turkish strings across `App.tsx`, `CommandPaletteModal`, `DashboardView`, `SitesView`, `PhpView`, `ToolsView`, `TerminalLogsView`, `TaskManagerView`, `ReplicaView`, `ReplicaOverlayWindow`, `SettingsView`, and `AboutView` via a strongly-typed `src/i18nExtra.ts` dictionary.

## v2.3.0
- **Command Palette (`Ctrl + K`):** Added a global quick launcher in the titlebar (`Ctrl+K`) to search and run service actions, switch PHP versions, jump between tabs, or open any `*.test` project in the browser, **VS Code**, or **Cmder**.
- **Quick Projects Strip (`DashboardView`):** Added a **Hızlı Projeler (`*.test`)** strip below the service cards with 1-click **Open HTTPS**, **VS Code**, and **Cmder** buttons (`shell:openInVsCode` IPC).
- **Live RAM Sparkline (`TaskManagerView`):** Added a real-time 20-sample SVG sparkline graph inside the **LamasCanyon Total RAM** card.
- **Accent Color Presets (`SettingsView`):** Added 4 selectable UI accent themes (**Lamas Limonu**, **Turkuaz**, **Zümrüt**, **Lavanta**) persisted in `localStorage`.

## v2.2.6
- **Auto-Detected OS/Browser Language & English Default:** Automatically detects the Windows/browser locale across `EN`, `TR`, `DE`, `ES`, `FR`, and `RU` (falling back to English when unsupported), and makes English the default across the app, website, docs, and GitHub `README.md`.
- **Modern Collapsed Sidebar Tooltip:** Replaced native browser tooltips in the collapsed sidebar with a floating glassmorphic tooltip displaying section title, active dot indicator, and module hint.
- **GitHub Community Health & Discovery:** Added `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/FUNDING.yml`, `SECURITY.md`, and `CONTRIBUTING.md`.

## v2.2.5
- **DWM Replica Hotfix (`DwmUpdateThumbnailProperties`):** Fixed the `dwmapi.dll` entrypoint name (`DwmUpdateThumbnailProperties`) and matched the opacity TrackBar dark background in `LamasCanyonReplica.cs`.

## v2.2.4
- **True 60–144 FPS Native DWM Thumbnail Window Replica (`OnTopReplica` Architecture):** Added a native Win32/DWM helper (`electron/native/LamasCanyonReplica.cs` -> `LamasCanyonReplica.exe`) using `dwmapi.dll` (`DwmRegisterThumbnail`, `DwmUpdateProperties`) just like **OnTopReplica**. Window replicas now composite directly on the Windows GPU at full monitor refresh rate with near-zero CPU, supporting DirectX games (`Knight OnLine Client`), hardware region cropping (`rcSource`), always-on-top (`Ctrl+T`), opacity slider, compact mode (`Ctrl+H`), click-through (`Ctrl+G`), and double-click fullscreen.

## v2.2.3
- **Smooth High-FPS Window Replica Fallback:** Switched `replica:grabFrame` from heavy `1280×720` PNG encoding to fast `960×540` JPEG (`quality: 72`) with `16ms` frame pacing and zero-React-rerender direct DOM `ref` updates (plus a prominent **⚡ 60 FPS Ekran Modu** button for full hardware-speed screen capture).

## v2.2.2
- **Window Replica Automatic Live Frame Fallback:** Added `replica:grabFrame` in Electron main/preload so when `getUserMedia` fails on DirectX/protected/game windows (such as `Knight OnLine Client`), `ReplicaOverlayWindow` automatically switches to **Canlı Kare Modu** (`desktopCapturer` live frame polling at ~14fps with full Crop, Opacity, Click-Through, and Snapshot support) plus a 1-click **Ekran Modu (60fps)** switch and `'screen-saver'` top-level enforcement on open.

## v2.2.1
- **Window Replica Game/Protected Window Fallback:** Added a `1920×1080 @ 30fps` constrained capture retry plus **Ekranı Yakala & Kırp** (1-click Screen Capture & Crop fallback) and **Tekrar Dene** buttons when games or elevated/fullscreen windows return `Could not start video source`.

## v2.2.0
- **Automatic Laragon-Style HTTPS / SSL (`localhost` & `*.test`):**
  - `SslManager` now generates a standards-compliant X.509 v3 **LamasCanyon Root CA** (`basicConstraints=critical,CA:TRUE`, `keyCertSign`) and SAN certificates covering `localhost`, `*.localhost`, `*.test`, `127.0.0.1`, and `::1`.
  - `ServiceManager` automatically ensures default SSL certificates exist on startup and before starting **Apache** or **Nginx** (no manual step needed for `https://localhost`).
  - Added full **Nginx HTTPS (`listen 443 ssl`)** support for both `localhost` (`/phpmyadmin` + PHP FastCGI) and all `*.test` virtual hosts in `VhostManager`.
  - Updated the Dashboard **Web** button to open `https://localhost` automatically when SSL is enabled.

## v2.1.4
- **Bundled Cmder (`cmder.app`) Integration:** Bundled **Cmder v1.3.26** (`cmder_mini.zip`) directly into the installer (`bundled-bin/cmder.zip`) and `installDefaultStack` / startup auto-extraction, so clicking **Terminal** launches **Cmder** out-of-the-box with LamasCanyon's dynamic `PATH` (PHP, Composer, MySQL, Node, Git).

## v2.1.3
- **External Terminal Launch Fix (`windowsHide: false`):** Fixed `TerminalManager.openExternalTerminal` by replacing the `windowsHide: true` PowerShell `Start-Process` wrapper (which was suppressed when spawned from a GUI Electron process) with `cmd.exe /c start "" powershell.exe -NoExit` (`windowsHide: false`) and normalizing Windows `Path`/`PATH` casing in `getEnvWithDynamicPath()`.

## v2.1.2
- **External Terminal & Cmder (`cmder.app`) Fix:** Fixed `TerminalManager.openExternalTerminal` on Windows (replaced the broken `cmd.exe /c start` call under `windowsHide: true` with reliable `Start-Process` PowerShell launching and automatic `wwwRoot` creation) and added 1-click **Cmder v1.3.26** (`cmder_mini.zip`) installation to `PackageManager` so clicking Terminal launches Cmder when installed or PowerShell reliably when not.

## v2.1.1
- **Mini Mode Layout Polish:** Resized Mini Mode to `520×320`, prevented titlebar wrapping, and replaced the overflowing full studio status bar with a clean single-line mini footer (`WEB :port` + `© Arhan ❤️`).

## v2.1.0
- **Mini Mode (Compact Control Panel) & Full Studio Mode:** Added a one-click **Mini Mode** (`470×315`) toggle in the desktop titlebar for Laragon-style compact control (`Start All`, `Stop All`, `Web`, `Database`, `Terminal`, `Root`, live status pills) alongside the full 6-tab Studio workspace (`1240×820`).
- **Complete Hybrid Studio Milestone:** Unites Linux/Open-Source (`Apache`, `Nginx`, `PHP 8.x`, `MariaDB/MySQL`, `PostgreSQL 17`, `MongoDB 8`, `Redis`, `Mailpit`, `phpMyAdmin 5 & 6`) and Windows Server (`IIS Express 10.0`, `ASP.NET .aspx`, `.NET Core`) with Global Windows `PATH`, Xdebug port-conflict protection, and silent zero-wizard updates.

## v2.0.0
- **Global Windows User `PATH` Integration (`Settings`):** Added one-click **Windows PATH'e Ekle / Kaldır** so PHP, Composer, MySQL, Node.js, and Python tools managed by LamasCanyon are immediately available in VS Code, Windows Terminal, and external shells.
- **Xdebug + PHP FastCGI Port `9000` Conflict Protection:** `ServiceManager` automatically detects if port `9000` is occupied (e.g. by Xdebug) and switches PHP FastCGI cleanly to fallback port `10987` / `20987`.
- **Unified Linux + Windows Hybrid Studio:** Combines Apache, Nginx, IIS Express 10 (`ASP.NET .aspx` & `.NET Core`), simplified 6-tab UI, and silent auto-updates — 100% free forever under MIT.

## v1.9.9
- **Simplified 6-Tab Navigation Architecture:** Consolidated 9 scattered sidebar items into 6 clear, logical sections: **Services & Packages** (Services + PHP & Package Hub in one place), **Sites & Projects**, **Database & Mail**, **Tools & Monitoring** (Terminal/Logs, Task Manager, Window Replica), **Settings**, and **About**.

## v1.9.8
- **Critical NSIS Upgrade Data-Preservation Fix:** Fixed `build/installer.nsh` (`customUnInstall`) so in-place upgrades (`--updated` / silent uninstall) NEVER wipe `$APPDATA\LamasCanyon` or `C:\LamasCanyon` (all installed PHP versions, databases, `www` projects, and configs are 100% preserved across updates!).
- **ASP.NET `.aspx` `@Page` Parser Fix:** Removed mutually-exclusive `CodePage="65001"` from `<%@ Page Language="C#" ResponseEncoding="utf-8" %>` (with UTF-8 BOM) so ASP.NET 4.8 renders `Default.aspx` without parser errors.
- **`BinaryManager` IIS Express Tracking:** Added `'iisexpress'` to `ensureDefaultActiveVersions`.

## v1.9.7
- **User File Preservation Guarantee:** Tightened `Default.aspx` check in `ServiceManager.writeIisExpressConfig` so custom user `Default.aspx` files are never overwritten during updates or restarts; only missing or legacy LamasCanyon welcome files are updated.

## v1.9.6
- **ASP.NET `.aspx` UTF-8 Encoding Fix:** Added UTF-8 BOM + `CodePage="65001" ResponseEncoding="utf-8"` to `Default.aspx` in both the IIS Express welcome page and the Quick App `.aspx` template so Turkish and international characters render cleanly.

## v1.9.5
- **IIS Express `403.14` Fix & `Default.aspx` Welcome Page:** Enabled `directoryBrowse` in IIS Express `applicationhost.config` and auto-created `C:\LamasCanyon\www\Default.aspx` so `http://localhost/` on IIS Express displays a live ASP.NET (.aspx) welcome page instead of `HTTP Error 403.14 - Forbidden`.

## v1.9.4
- **IIS Express Port 80 & Web Server Switch Fix:** Automatically stops the previous web server when switching between Apache, Nginx, and IIS Express so port 80 is freed, passes `/systray:false` to IIS Express, and registers `http.sys` URL ACL (`http://*:80/`) via UAC if needed so non-elevated IIS Express can bind port 80 cleanly.

## v1.9.3
- **Auto-Update `.cmd` Launcher Fix:** Fixed Node `spawn` quote-escaping bug on Windows `cmd /c start "" "..." /S` by writing a temporary `.cmd` launcher (`ping -n 3` exit delay + `start "" "<setup>" /S` + self-cleanup), so silent updates launch and relaunch reliably.

## v1.9.2
- **Windows Server Mode — IIS Express & ASPX / .NET Support:** Added **IIS Express 10.0** as a 3rd Web Server alongside Apache and Nginx (`DashboardView` switcher, automatic `applicationhost.config` generation for `localhost` & all `*.test` projects, one-click portable MSI extraction in **PHP & Package Hub**, and system IIS Express detection).
- **New ASP.NET Quick App Templates:** Added **ASP.NET (`.aspx`)** (`Default.aspx` + `web.config`) and **ASP.NET Core (`.NET`)** templates to Quick App.

## v1.9.1
- **NSIS Native Silent Update & Auto-Relaunch:** Replaced the PowerShell wrapper with direct `cmd /c start "" "<setup>" /S` (without broken `/D=` quotes) and added `IfSilent` auto-relaunch directly inside `build/installer.nsh` (`customInstall`), ensuring silent updates install cleanly and reopen `LamasCanyon.exe`.

## v1.9.0
- **Services Toolbar Database & Terminal Fix:** Fixed **Terminal** button on the Services toolbar by launching a visible PowerShell console via `cmd.exe /c start` with dynamic `PATH` (PHP, MySQL, Composer, Node, Python), and updated **Database** button to open HeidiSQL if installed or navigate directly to **Database & Mail** when HeidiSQL is not present.

## v1.8.9
- **Reliable Silent Auto-Update & Temp Cleanup:** Updater now waits for `LamasCanyon.exe` PID to exit cleanly before launching `/S /D=<installDir>`, cleans up old `lamascanyon-update-*.exe` files from `%TEMP%`, and falls back to interactive Setup if silent exit code is non-zero.

## v1.8.8
- **Visible Update Progress Dialog:** During silent auto-updates (`/S`), LamasCanyon now displays a clean centered **"LamasCanyon Güncelleniyor..."** progress window until installation finishes and the updated app automatically reopens.

## v1.8.7
- **Footer Dedication:** Added `© Arhan ❤️` to the bottom-right corner of the desktop status bar.

## v1.8.6
- **Zero-Wizard Silent Auto-Update:** In-app updates now run the NSIS installer silently (`/S` with UAC elevation) without showing the fresh-install wizard steps, and automatically relaunch `LamasCanyon.exe` once the update finishes.

## v1.8.5
- **Quick App 100% Reliability Upgrade:** Auto-downloads `composer.phar` if missing and passes `-c php.ini` + non-interactive flags for Laravel/Symfony/CodeIgniter; uses direct `execFile` PowerShell extraction + auto-configured `wp-config.php` for WordPress; runs `npm install` automatically for Vite + React and Node Express; creates `.venv` and installs Flask for Python Flask; and rolls back partial project folders on failure.

## v1.8.4
- **Windows System Theme Sync:** LamasCanyon now defaults to `System` theme mode, automatically matching Windows Dark/Light mode to **Akdeniz Gecesi** or **Akdeniz Yazı** (including live switching via `prefers-color-scheme` and `nativeTheme.shouldUseDarkColors` startup background), while still allowing manual cycling in the status bar.

## v1.8.3
- **Apache `SCRIPT_FILENAME` & phpMyAdmin 6 `sodium` Fix:** Added `ProxyFCGISetEnvIf` in `ServiceManager.writeApacheConfig` to strip leading `/` / `proxy:fcgi://` prefixes from Windows `SCRIPT_FILENAME` (fixing `No input file specified.` on `http://localhost/` and `/phpmyadmin/`), and enabled `extension=sodium` by default in `php.ini` (required by phpMyAdmin 6).

## v1.8.2
- **Apache `http://localhost/` `403 Forbidden` Fix:** Added an explicit default `<VirtualHost *:80>` for `localhost` / `127.0.0.1` before `sites-enabled/*.conf` in `ServiceManager.writeApacheConfig` so `http://localhost/` always serves `C:\LamasCanyon\www\index.php` instead of falling back to the first `*.test` vhost, and cleared stale `sites-enabled/*.conf` files during `C:\laragon` migration.

## v1.8.1
- **CI Apache URL Regex Fix:** Joined `curl.exe` array output to a scalar string before `-match` in `.github/workflows/release.yml` so `$Matches[1]` resolves cleanly (with fallback URL).

## v1.8.0
- **Pre-Installed Apache HTTP & `www/index.php` Welcome Page:** Bundled the latest Apache 2.4 Win64 in the installer alongside PHP, Nginx, MariaDB 11.4, Composer, Mailpit, and phpMyAdmin 6; automatically creates a modern `C:\LamasCanyon\www\index.php` welcome & diagnostics page on first setup.
- **`/phpmyadmin/public/` (phpMyAdmin 6) Routing Fix:** Updated Nginx `location ^~ /phpmyadmin` to use `root` + `try_files` instead of nested `alias` and updated `isPhpMyAdminInstalled()` to detect `public/index.php`, so both phpMyAdmin 5 and phpMyAdmin 6 open cleanly on Apache and Nginx.

## v1.7.9
- **MariaDB 11.4 LTS Bundled Database & `403` Fix:** Replaced `dev.mysql.com` (which returned `403` on CI runners) with **MariaDB 11.4.4 LTS** (`archive.mariadb.org`) in `bundled-bin` and `PackageManager`, and added `mariadb-install-db.exe` / `mysql_install_db.exe` initialization support in `ServiceManager`.

## v1.7.8
- **CI Release Pipeline Fix:** Switched bundled runtime downloads in `.github/workflows/release.yml` to `curl.exe -fsSL --retry 3` with size verification so large archives (PHP, MySQL 8.4, Nginx, Mailpit, phpMyAdmin 6) download reliably on Windows runners.

## v1.7.7
- **Pre-Installed Core Services in Installer:** The Windows installer now bundles the latest **PHP (NTS)**, **Nginx 1.26.2**, **MySQL 8.4 LTS**, **Composer**, **Mailpit 1.21.8**, and **phpMyAdmin 6** in `resources/bundled-bin` and extracts them automatically on first launch into `C:\LamasCanyon\bin` with zero internet download required.
- **Nginx `fastcgi_params` & Web Server Card Fix:** `ServiceManager.writeNginxConfig` now copies `fastcgi_params` into `etc/nginx/fastcgi_params` so Nginx virtual hosts start cleanly without `Exited with code 1`, `ConfigManager.update` syncs `enabledServices` when switching Apache/Nginx, and `DashboardView` hides inactive error cards for the unselected web server.

## v1.7.6
- **Live Service Refresh & Stack Status Fix:** Installing packages or built-in services in **PHP & Package Hub** now immediately refreshes active service statuses in the **Services** tab without restarting the app, and hides the **Install Built-in Services** button once all core services are installed (showing a `Yerleşik Servisler Kurulu` status badge instead).

## v1.7.5
- **Built-in Core Services Setup (`Yerleşik Servisleri Kur`):** Added one-click MySQL 8.4 LTS installation and a **Built-in Core Stack Installer** (PHP NTS + Nginx 1.26.2 + MySQL 8.4 LTS + Composer + Mailpit + phpMyAdmin 6) into `C:\LamasCanyon\bin` directly inside the First-Run Onboarding Wizard and **PHP & Package Hub → Core Tools** with live progress tracking.

## v1.7.4
- **Independent `C:\LamasCanyon` Root Migration:** Automatically migrates any legacy `C:\laragon\*` root paths (`binRoot`, `wwwRoot`, `dataRoot`, `etcRoot`) in existing user configs to `C:\LamasCanyon\*` so LamasCanyon runs 100% independently in its own directory.

## v1.7.3
- **phpMyAdmin 5 & 6 in Package Hub:** Moved phpMyAdmin 5 (`5.2.3`) and phpMyAdmin 6 (`6.0-dev` for PHP 8.4/8.5) one-click installers into **PHP & Package Hub → Core Tools**, keeping the quick-open button in **Database & Mail**.
- **SSL Root CA OpenSSL Verification Fix:** `SslManager.findOpenSsl()` now verifies each `openssl.exe` candidate with `openssl version` so a broken Apache `openssl.exe` automatically falls back to working Git/system OpenSSL, and ensures `etc/ssl` exists.

## v1.7.2
- **Freely Resizable Sidebar:** Added a drag-to-resize handle on the right edge of the sidebar (`160px–440px`, persisted in `localStorage`) and removed the redundant bottom collapse button (keeping the titlebar toggle).

## v1.7.1
- **Apache FastCGI `/phpmyadmin` Fix:** Added `ProxyFCGIBackendType GENERIC` to `httpd.localforge.conf` so `php-cgi.exe` on Windows resolves aliased paths (`/phpmyadmin/`) cleanly instead of returning `404 No input file specified.`.

## v1.7.0
- **phpMyAdmin 6 Support & Hardened Package Downloads:** Added one-click **phpMyAdmin 6** installation for PHP 8.4/8.5 and upgraded `PackageManager.downloadAndExtract` to Node `fetch` + strict `Expand-Archive` error handling.
- **Collapsible Sidebar:** Added sidebar collapse/expand toggle with icon-only mode and tooltip labels.

## v1.6.9
- **Native Windows Desktop Shell:** Replaced the default OS window frame with a custom draggable titlebar (Minimize / Maximize / Close, active tab breadcrumb, live service pill), a bottom status bar (active services, PHP/Web status, updates, theme & language switcher), desktop typography (`14.5px`), and `user-select: none` on UI chrome.
- **Project Delete, phpMyAdmin FCGI & WordPress Quick App Fixes:** Added project deletion in **Sites & Projects** (stops services, deletes project folder + matching database + vhost/hosts), fixed Apache `proxy:fcgi://127.0.0.1:9000/` trailing slash, and switched WordPress Quick App download to Node `fetch`.

## v1.6.8
- **Replica Double-Click Fullscreen & Website Showcase:** Double-clicking the Window Replica preview now toggles fullscreen (`Escape` to exit), and Window Replica screenshots & full documentation were added to the website, docs, and GitHub READMEs.

## v1.6.7
- **Full OnTopReplica Feature Parity:** Added Saved Crop Regions (`localStorage`), 4-Corner Screen Snap (`↖ ↗ ↙ ↘`), Size Presets (`S / M / L / 📱`), Compact/Borderless Mode (`Ctrl+H`), Snapshot to Clipboard (`📸`), Focus Source Window (`ExternalLink`), and keyboard shortcuts (`Ctrl+T`, `Ctrl+G`, `Esc`).

## v1.6.6
- **Modern Window Replica (OnTopReplica Integration):** Added a native Electron `desktopCapturer` live floating preview (`ReplicaView` + `ReplicaOverlayWindow`) with Always-on-Top (`Pin`), Opacity slider (`30%–100%`), interactive Region Crop (`Crop`), hover-safe Click-Through mode (`EyeOff`), and quick mobile resize (`375×667`).

## v1.6.5
- **Ultra-Low RAM Optimization & Accurate Reporting:** Added `in-process-gpu`, capped disk cache (`10 MB`) and V8 heap (`192 MB`), and switched Task Manager metrics to true `privateBytes` / `PrivateMemorySize64` so shared Windows/Chromium DLLs are not double-counted.

## v1.6.4
- **Major RAM Reduction (~117 MB+ saved):** Disabled Electron hardware GPU process (`app.disableHardwareAcceleration()`), tuned `my.localforge.ini` (`performance_schema=OFF`, `innodb_buffer_pool_size=64M`, `table_open_cache=128`), and scoped Task Manager process tracking strictly to LamasCanyon's own managed PIDs and child processes.

## v1.6.3
- **Remote Announcements System (`docs/announcements.json`):** Added an in-app announcement banner fetched from GitHub Pages (zero API rate limit) to notify specific version ranges and provide direct manual download links if needed.
- **Manual Download Error Fallback:** Added a direct **Manuel İndir** button whenever an update check or install encounters an error.
- **Lamas Canyon Origin Story:** Added the full story of Lamas Canyon (Kayacı Valley), the 130 km Lamos River, 15 km Roman aqueducts (7 rock tunnels), and Lamas Lemon across the app, README, and 6-language website.

## v1.6.2
- **Updater HTTP 403 Bypass:** Added automatic `github.com/releases/latest` web-redirect fallback when `api.github.com` hits the 60/hr IP rate limit (`HTTP 403`).
- **Multilingual Website (6 Languages):** Added Turkish, English, German, Spanish, French, and Russian translations with auto-detection to `docs/index.html`, plus polished technology marquee.

## v1.6.1
- **Global Persistent Update Bar:** Moved update checking and live download percentage (`%`) to the always-visible sidebar footer so switching tabs never hides download progress.
- **Pastel Theme Palette:** Softened Night and Summer theme surfaces, borders, and action buttons for comfortable long sessions.
- **Modernized About View & Real Screenshots:** Redesigned `AboutView` with stack summary cards and added real app screenshots + Back-to-Top button on the website and documentation pages.

## v1.6.0
- **Resource & Memory Optimizations:** Cached tray icons (`trayIconCache`), capped V8 heap (`--max-old-space-size=256`), enabled `backgroundThrottling` and disabled Chromium `spellcheck`, skipped redundant log IPC when hidden, capped `LogManager.readFileTail` reads to 128 KB, and skipped redundant TCP port checks for already-running services.
- **Clean Uninstaller (`build/installer.nsh`):** Stops all managed server processes, removes `# BEGIN LamasCanyon` hosts blocks, deletes `AppData`/`LocalAppData`/`Registry` entries, and prompts to remove `C:\LamasCanyon`.
- **Factory Reset (`Settings -> Tüm Ayarları Sıfırla`):** Stops all services, resets config/SSL/vhosts and onboarding state with a clear confirmation modal while preserving user projects in `C:\LamasCanyon\www`.

## v1.5.10
- Fixed in-app updater launch reliability by restoring `shell.openPath` (`ShellExecuteEx` with UAC) while preserving remembered installer language via `HKCU\Software\LamasCanyon\Installer Language`.

## v1.5.9
- Added **Task Manager & Resource Monitor** (`TaskManagerView` + `system:getResourceStats`) showing live RAM (MB), CPU, and PID usage for Electron processes and all running server services with one-click stop/kill actions.

## v1.5.8
- Added **PostgreSQL (v17.2)** and **MongoDB (v8.0.4)** one-click installation, service management, automatic cluster initialization (`initdb`), port settings, and terminal `PATH` integration.
- Added **Python Flask** Quick App template.
- Added **Silent In-App Updates (`/S`)** with automatic relaunch and remembered NSIS installer language (`build/installer.nsh`) so updates never prompt for language again.
- Added official **Documentation & Getting Started** site (`docs/docs/`), SEO structured data (`sitemap.xml`, `robots.txt`, JSON-LD), `1280x640` Social Preview, and GitHub Community files (`FUNDING.yml`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, Issue/PR templates).

## v1.5.7
- Fixed and synchronized Release Notes & Changelog across the app (`AboutView` in all 6 languages), `README.md`, `docs/index.html`, and `CHANGELOG.md`.

## v1.5.6
- Shortened background update polling interval from 4 hours to **30 minutes**.

## v1.5.5
- Added **One-Click Backup Restore** (`databases/*.sql`, `www/`, `etc/`) directly from the Backup Archives list.

## v1.5.4
- Fixed recursive copy error in `BackupManager` by moving temporary staging to `os.tmpdir()`.

## v1.5.3
- Added **Buy Me a Coffee** (`https://buymeacoffee.com/ugurarkn`) support button and localized messages across all 6 languages.

## v1.5.0 – v1.5.2
- Added **Auto-Reload** for active Apache/Nginx after Vhost sync or Quick App creation.
- Added **Mobile Test QR Code** modal using local LAN IP.
- Added **Built-in Config Editor** (`httpd.localforge.conf`, `nginx.localforge.conf`, `my.localforge.ini`, `php.ini`, `hosts`).
- Added **Symfony**, **CodeIgniter 4**, and **Tailwind HTML** Quick App templates.
- Added in-app **Ngrok Authtoken** setup & user guide.

## v1.4.0 – v1.4.5
- Added **Scheduled Full Backup System** (Daily / Weekly / Monthly / Custom + retention).
- Standardized installation to `C:\LamasCanyon` and NSIS Setup (`perMachine: true`, single language prompt, UAC-safe `shell.openPath` updater).
- Fixed **Port Conflict Killer** via PowerShell `Get-NetTCPConnection` + UAC elevation fallback.
- Fixed **Quick App** (`composer.phar`, `vite -y`, WordPress cross-drive copy).

## v1.0.0 – v1.3.6
- Initial **LamasCanyon** release: Multi-service orchestrator, auto `*.test` Virtual Hosts & Root CA SSL, 6-language UI (`TR`, `EN`, `DE`, `ES`, `FR`, `RU`), dynamic Tray status dot, Package Hub (PHP, phpMyAdmin, Adminer, Composer, Nginx, Redis, Mailpit), and interactive onboarding tour.
