<p align="center">
  <img src="public/logo.png" alt="LamasCanyon Logo" width="96" />
</p>

# LamasCanyon (v1.2.0)

> **Akdeniz'in İncisi Mersin & Erdemli'den ilham alan, Limon ve Yaz temalı taşınabilir Windows localhost stüdyosu.**
> Portable Windows localhost development studio — built with Electron, React, TypeScript, and Tailwind CSS.

Named after **Lamas Canyon** (*Lamas Kanyonu* in Erdemli, Mersin), its ancient Mediterranean aqueducts, and the world-famous geographical-indication *Lamas Lemon*, **LamasCanyon** is an open-source local server manager for Windows. It orchestrates **Apache, Nginx, PHP (NTS & TS), MySQL/MariaDB, Redis, Memcached, and Mailpit** from a portable `bin/` directory, with automatic virtual hosts (`*.test`), local Root CA HTTPS certificates, one-click installers, and developer productivity tools.

## Features

- **Multi-Service Orchestrator**: Start/stop/restart Apache, Nginx, PHP FastCGI, MySQL/MariaDB, Redis, Memcached, and Mailpit with live log streaming and System Tray support.
- **Port Conflict Resolver**: Automatically detects which process (name & PID) occupies a conflicting port (e.g., `80` or `3306`) and lets you terminate it with one click.
- **Multi-Version Runtime Switcher**: Switch between multiple PHP, Apache, Nginx, MySQL, Node.js, Python, and Redis versions on the fly.
- **One-Click PHP & Package Hub**: Download official Windows PHP (`NTS`/`TS`) builds from `windows.php.net`, plus **phpMyAdmin**, **Adminer**, **Composer**, **Nginx**, **Redis**, and **Mailpit** directly from the UI.
- **Auto Virtual Hosts (`*.test`) & Local SSL**: Scans your `www/` folder, generates Apache & Nginx vhost configs (with Laravel `public/` & Symfony `web/` detection), updates Windows `hosts`, and issues local SAN SSL certificates trusted via Windows Root CA.
- **Per-Site `.env` Editor**: Edit `.env` files visually and auto-fill `APP_URL`, MySQL, and Mailpit settings in one click.
- **PHP Extensions & Xdebug**: Toggle `php.ini` extensions, tweak limits, and switch Xdebug (port `9003`) on/off in one click.
- **Database Manager & Mailpit**: List/create/drop databases, export/import `.sql` backups (`mysqldump` / `mysql`), launch HeidiSQL or `/phpmyadmin`, and inspect caught local emails.
- **Quick App & Dynamic Terminal**: Scaffold Blank PHP, Laravel, WordPress, Vite + React, or Node Express projects, and open terminals with your active runtimes injected into `PATH`.
- **Ngrok Tunneling**: Share any local `.test` site publicly over HTTPS.

## Development Setup

```bash
git clone https://github.com/<your-username>/lamascanyon.git
cd lamascanyon
npm install
npm run dev
```

## Build & Package (Windows `.exe`)

```bash
npm run typecheck
npm run build
```

To package a Windows installer and portable `.exe` (requires `electron-builder` installed as a devDependency):

```bash
npm install -D electron-builder
npm run dist
```

## Tech Stack

- **Desktop Shell**: Electron + TypeScript
- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Architecture**: Modular IPC-bridged managers (`ServiceManager`, `BinaryManager`, `VhostManager`, `SslManager`, `PackageManager`, `PhpIniManager`, `DatabaseManager`, `QuickAppManager`, `TerminalManager`, `TunnelManager`)

## Author & Publisher

**Uğur ARIKAN** — Erdemli, Mersin
- Website: https://www.ugurarikan.com.tr
- Email: mektup@ugurarikan.com.tr

## License

[MIT](LICENSE)
