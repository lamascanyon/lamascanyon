import fs from 'node:fs';
import path from 'node:path';
import type { AppConfig } from '../../shared/types';

export class ConfigManager {
  private baseDataDir: string;
  private configPath: string;
  private config: AppConfig;

  constructor(baseDataDir: string) {
    this.baseDataDir = baseDataDir;
    if (!fs.existsSync(baseDataDir)) {
      fs.mkdirSync(baseDataDir, { recursive: true });
    }
    this.configPath = path.join(baseDataDir, 'localforge.json');
    this.config = this.loadOrCreate(baseDataDir);
    this.ensureDirectories();
  }

  private loadOrCreate(baseDataDir: string): AppConfig {
    let fixedRoot = 'C:\\LamasCanyon';
    try {
      if (!fs.existsSync(fixedRoot)) {
        fs.mkdirSync(fixedRoot, { recursive: true });
      }
    } catch {
      fixedRoot = baseDataDir;
    }

    const defaultBinRoot = path.join(fixedRoot, 'bin');
    const defaultWwwRoot = path.join(fixedRoot, 'www');
    const defaultDataRoot = path.join(fixedRoot, 'data');
    const defaultEtcRoot = path.join(fixedRoot, 'etc');

    const defaults: AppConfig = {
      binRoot: defaultBinRoot,
      wwwRoot: defaultWwwRoot,
      dataRoot: defaultDataRoot,
      etcRoot: defaultEtcRoot,
      webServer: 'apache',
      domainSuffix: '.test',
      autoVhost: true,
      sslEnabled: true,
      runAtStartup: false,
      startMinimized: false,
      autoStartServices: false,
      minimizeToTray: true,
      onboardingCompleted: false,
      enabledServices: {
        apache: true,
        nginx: false,
        iisexpress: false,
        mysql: true,
        postgresql: false,
        mongodb: false,
        redis: true,
        memcached: false,
        mailpit: true,
      },
      activeVersions: {
        apache: '',
        nginx: '',
        iisexpress: '',
        php: '',
        mysql: '',
        postgresql: '',
        mongodb: '',
        redis: '',
        memcached: '',
        mailpit: '',
        nodejs: '',
        python: '',
      },
      ports: {
        http: 80,
        https: 443,
        phpCgi: 9000,
        mysql: 3306,
        postgresql: 5432,
        mongodb: 27017,
        redis: 6379,
        memcached: 11211,
        mailpitSmtp: 1025,
        mailpitUi: 8025,
      },
      backupSchedule: {
        enabled: false,
        frequency: 'daily',
        time: '03:00',
        daysOfWeek: [1, 3, 5],
        dayOfMonth: 1,
        intervalDays: 3,
        backupDir: path.join(defaultDataRoot, 'backups'),
        includeDatabases: true,
        includeWww: true,
        includeConfig: true,
        keepLast: 7,
        lastBackupAt: null,
        lastBackupStatus: null,
      },
    };

    if (fs.existsSync(this.configPath)) {
      try {
        const raw = fs.readFileSync(this.configPath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<AppConfig>;
        const isLegacyLaragon = (p?: string) =>
          typeof p === 'string' && /^c:[\\/]laragon([\\/]|$)/i.test(p.trim());

        const migrated =
          isLegacyLaragon(parsed.binRoot) ||
          isLegacyLaragon(parsed.wwwRoot) ||
          isLegacyLaragon(parsed.dataRoot) ||
          isLegacyLaragon(parsed.etcRoot);

        const merged: AppConfig = {
          ...defaults,
          ...parsed,
          binRoot: isLegacyLaragon(parsed.binRoot) ? defaults.binRoot : (parsed.binRoot || defaults.binRoot),
          wwwRoot: isLegacyLaragon(parsed.wwwRoot) ? defaults.wwwRoot : (parsed.wwwRoot || defaults.wwwRoot),
          dataRoot: isLegacyLaragon(parsed.dataRoot) ? defaults.dataRoot : (parsed.dataRoot || defaults.dataRoot),
          etcRoot: isLegacyLaragon(parsed.etcRoot) ? defaults.etcRoot : (parsed.etcRoot || defaults.etcRoot),
          onboardingCompleted: parsed.onboardingCompleted ?? true,
          enabledServices: { ...defaults.enabledServices, ...(parsed.enabledServices ?? {}) },
          activeVersions: { ...defaults.activeVersions, ...(parsed.activeVersions ?? {}) },
          ports: { ...defaults.ports, ...(parsed.ports ?? {}) },
          backupSchedule: { ...defaults.backupSchedule, ...(parsed.backupSchedule ?? {}) },
        };

        if (migrated) {
          fs.writeFileSync(this.configPath, JSON.stringify(merged, null, 2), 'utf8');
          for (const sub of ['apache2', 'nginx']) {
            const se = path.join(merged.etcRoot, sub, 'sites-enabled');
            if (fs.existsSync(se)) {
              for (const f of fs.readdirSync(se)) {
                if (f.endsWith('.conf')) {
                  try { fs.rmSync(path.join(se, f), { force: true }); } catch {}
                }
              }
            }
          }
        }
        return merged;
      } catch {
        // Fallback to defaults if corrupted
      }
    }

    fs.writeFileSync(this.configPath, JSON.stringify(defaults, null, 2), 'utf8');
    return defaults;
  }

  ensureDirectories(): void {
    const dirs = [
      this.config.binRoot,
      this.config.wwwRoot,
      this.config.dataRoot,
      this.config.etcRoot,
      path.join(this.config.etcRoot, 'apache2'),
      path.join(this.config.etcRoot, 'apache2', 'sites-enabled'),
      path.join(this.config.etcRoot, 'nginx'),
      path.join(this.config.etcRoot, 'nginx', 'sites-enabled'),
      path.join(this.config.etcRoot, 'iisexpress'),
      path.join(this.config.etcRoot, 'mysql'),
      path.join(this.config.etcRoot, 'ssl'),
      path.join(this.config.etcRoot, 'logs'),
      path.join(this.config.etcRoot, 'tmp'),
    ];

    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    const welcomeIndex = path.join(this.config.wwwRoot, 'index.php');
    if (!fs.existsSync(welcomeIndex)) {
      const welcomeHtml = `<?php
if (isset($_GET['phpinfo'])) {
    phpinfo();
    exit;
}
$phpVer = PHP_VERSION;
$srv = $_SERVER['SERVER_SOFTWARE'] ?? 'LamasCanyon Web Server';
$docRoot = $_SERVER['DOCUMENT_ROOT'] ?? __DIR__;
?>
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LamasCanyon — Localhost Hazır</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      font-family: 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif;
      background: radial-gradient(circle at top right, #16304d, #0b1522 65%);
      color: #e6edf5;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 680px;
      background: rgba(17, 28, 43, 0.9);
      border: 1px solid #263c56;
      border-radius: 14px;
      padding: 28px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.35);
      color: #6ee7b7;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 14px;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; }
    h1 { font-size: 26px; font-weight: 800; color: #ebd47a; margin-bottom: 8px; }
    p.sub { color: #a7bad0; font-size: 14px; line-height: 1.55; margin-bottom: 20px; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .box {
      background: #0d1624;
      border: 1px solid #22354c;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .label { font-size: 11px; color: #7e97b4; text-transform: uppercase; letter-spacing: .04em; }
    .val { font-family: Consolas, monospace; font-size: 13px; color: #e2ebf5; margin-top: 4px; word-break: break-all; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
    .btn {
      text-decoration: none;
      padding: 9px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid #2f4b6c;
      background: #17283d;
      color: #e2ebf5;
    }
    .btn:hover { background: #1f3550; border-color: #4b8cb8; }
    .btn.primary { background: #2f8566; border-color: #399674; color: #fff; }
    .btn.primary:hover { background: #399674; }
    .tip {
      font-size: 12px;
      color: #9bb0c9;
      background: #0d1624;
      border-left: 3px solid #4b8cb8;
      padding: 10px 12px;
      border-radius: 6px;
    }
    code { color: #7cc4e8; font-family: Consolas, monospace; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge"><span class="dot"></span> Sistem Düzgün Çalışıyor</div>
    <h1>LamasCanyon</h1>
    <p class="sub">Yerel geliştirme sunucunuz hazır. Web sunucusu ve PHP başarıyla çalışıyor.</p>
    <div class="grid">
      <div class="box"><div class="label">PHP Sürümü</div><div class="val"><?= htmlspecialchars($phpVer) ?></div></div>
      <div class="box"><div class="label">Web Sunucusu</div><div class="val"><?= htmlspecialchars($srv) ?></div></div>
      <div class="box"><div class="label">Document Root</div><div class="val"><?= htmlspecialchars($docRoot) ?></div></div>
    </div>
    <div class="actions">
      <a class="btn primary" href="/phpmyadmin/">phpMyAdmin</a>
      <a class="btn" href="?phpinfo=1">phpinfo() Görüntüle</a>
    </div>
    <div class="tip">
      Yeni bir proje oluşturmak için <code><?= htmlspecialchars($docRoot) ?>\\proje-adi</code> klasörü açın veya uygulamadan <strong>Siteler &amp; Projeler &rarr; + Yeni Proje (Quick App)</strong> kullanın.
    </div>
  </div>
</body>
</html>
`;
      try {
        fs.writeFileSync(welcomeIndex, welcomeHtml, 'utf8');
      } catch {
        // ignore if wwwRoot is not writable
      }
    }
  }

  get(): AppConfig {
    return JSON.parse(JSON.stringify(this.config)) as AppConfig;
  }

  update(patch: Partial<AppConfig>): AppConfig {
    const webSync =
      patch.webServer !== undefined
        ? {
            apache: patch.webServer === 'apache',
            nginx: patch.webServer === 'nginx',
            iisexpress: patch.webServer === 'iisexpress',
          }
        : {};
    this.config = {
      ...this.config,
      ...patch,
      enabledServices: {
        ...this.config.enabledServices,
        ...webSync,
        ...(patch.enabledServices ?? {}),
      },
      activeVersions: {
        ...this.config.activeVersions,
        ...(patch.activeVersions ?? {}),
      },
      ports: {
        ...this.config.ports,
        ...(patch.ports ?? {}),
      },
      backupSchedule: {
        ...this.config.backupSchedule,
        ...(patch.backupSchedule ?? {}),
      },
    };
    this.ensureDirectories();
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
    return this.get();
  }

  resetToDefaults(): AppConfig {
    if (fs.existsSync(this.configPath)) {
      fs.unlinkSync(this.configPath);
    }
    const cleanDirs = ['apache2', 'nginx', 'mysql', 'ssl', 'tmp'];
    for (const sub of cleanDirs) {
      const target = path.join(this.config.etcRoot, sub);
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true });
      }
    }
    this.config = this.loadOrCreate(this.baseDataDir);
    this.ensureDirectories();
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
    return this.get();
  }
}
