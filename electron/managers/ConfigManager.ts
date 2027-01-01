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
