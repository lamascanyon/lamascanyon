# Changelog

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
