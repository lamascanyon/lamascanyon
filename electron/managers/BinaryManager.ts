import fs from 'node:fs';
import path from 'node:path';
import type { BinaryCategory, BinaryVersion } from '../../shared/types';
import type { ConfigManager } from './ConfigManager';

interface CategorySpec {
  folder: string;
  exeRelPaths: string[];
}

const CATEGORY_SPECS: Record<BinaryCategory, CategorySpec> = {
  apache: { folder: 'apache', exeRelPaths: ['bin/httpd.exe', 'httpd.exe'] },
  nginx: { folder: 'nginx', exeRelPaths: ['nginx.exe'] },
  iisexpress: { folder: 'iisexpress', exeRelPaths: ['iisexpress.exe', 'IIS Express/iisexpress.exe'] },
  php: { folder: 'php', exeRelPaths: ['php.exe'] },
  mysql: { folder: 'mysql', exeRelPaths: ['bin/mysqld.exe', 'mysqld.exe'] },
  postgresql: { folder: 'postgresql', exeRelPaths: ['pgsql/bin/postgres.exe', 'bin/postgres.exe', 'postgres.exe'] },
  mongodb: { folder: 'mongodb', exeRelPaths: ['bin/mongod.exe', 'mongod.exe'] },
  redis: { folder: 'redis', exeRelPaths: ['redis-server.exe'] },
  memcached: { folder: 'memcached', exeRelPaths: ['memcached.exe'] },
  mailpit: { folder: 'mailpit', exeRelPaths: ['mailpit.exe'] },
  nodejs: { folder: 'nodejs', exeRelPaths: ['node.exe'] },
  python: { folder: 'python', exeRelPaths: ['python.exe'] },
  composer: { folder: 'composer', exeRelPaths: ['composer.bat', 'composer.phar'] },
  git: { folder: 'git', exeRelPaths: ['cmd/git.exe', 'bin/git.exe'] },
  heidisql: { folder: 'heidisql', exeRelPaths: ['heidisql.exe'] },
  ngrok: { folder: 'ngrok', exeRelPaths: ['ngrok.exe'] },
  cmder: { folder: 'cmder', exeRelPaths: ['Cmder.exe'] },
};

export class BinaryManager {
  constructor(private configManager: ConfigManager) {}

  scanAll(): Record<BinaryCategory, BinaryVersion[]> {
    const config = this.configManager.get();
    const result = {} as Record<BinaryCategory, BinaryVersion[]>;

    (Object.keys(CATEGORY_SPECS) as BinaryCategory[]).forEach((category) => {
      result[category] = this.scanCategory(category, config.binRoot);
    });

    this.ensureDefaultActiveVersions(result);
    return result;
  }

  scanCategory(category: BinaryCategory, binRoot?: string): BinaryVersion[] {
    const root = binRoot ?? this.configManager.get().binRoot;
    const spec = CATEGORY_SPECS[category];
    const catDir = path.join(root, spec.folder);
    const versions: BinaryVersion[] = [];

    if (!fs.existsSync(catDir)) {
      if (category === 'iisexpress') {
        for (const sysExe of [
          'C:\\Program Files\\IIS Express\\iisexpress.exe',
          'C:\\Program Files (x86)\\IIS Express\\iisexpress.exe',
        ]) {
          if (fs.existsSync(sysExe)) {
            versions.push({
              id: 'iisexpress:system',
              category: 'iisexpress',
              name: 'IIS Express (System)',
              version: '10.0',
              dirPath: path.dirname(sysExe),
              exePath: sysExe,
            });
            break;
          }
        }
      }
      return versions;
    }

    // Some tools (composer, git, heidisql, ngrok, cmder) sit directly inside bin/<tool>/
    for (const rel of spec.exeRelPaths) {
      const directExe = path.join(catDir, rel);
      if (fs.existsSync(directExe)) {
        versions.push({
          id: `${category}:default`,
          category,
          name: category,
          version: 'default',
          dirPath: catDir,
          exePath: directExe,
        });
        return versions;
      }
    }

    // Versioned subdirectories: bin/<category>/<version-folder>/...
    try {
      const entries = fs.readdirSync(catDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const subDir = path.join(catDir, entry.name);
        for (const rel of spec.exeRelPaths) {
          const candidate = path.join(subDir, rel);
          if (fs.existsSync(candidate)) {
            versions.push({
              id: `${category}:${entry.name}`,
              category,
              name: entry.name,
              version: this.extractVersionLabel(entry.name),
              dirPath: subDir,
              exePath: candidate,
            });
            break;
          }
        }
      }
    } catch {
      // ignore read errors
    }

    return versions.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }

  private extractVersionLabel(folderName: string): string {
    const match = folderName.match(/(\d+\.\d+(?:\.\d+)?)/);
    return match ? match[1] : folderName;
  }

  private ensureDefaultActiveVersions(scanned: Record<BinaryCategory, BinaryVersion[]>): void {
    const config = this.configManager.get();
    const active = { ...config.activeVersions };
    let changed = false;

    const tracked: Array<keyof typeof active> = [
      'apache',
      'nginx',
      'iisexpress',
      'php',
      'mysql',
      'postgresql',
      'mongodb',
      'redis',
      'memcached',
      'mailpit',
      'nodejs',
      'python',
    ];

    for (const key of tracked) {
      const list = scanned[key] ?? [];
      if (list.length === 0) continue;
      const exists = list.some((v) => v.name === active[key]);
      if (!active[key] || !exists) {
        active[key] = list[0].name;
        changed = true;
      }
    }

    if (changed) {
      this.configManager.update({ activeVersions: active });
    }
  }

  getActiveBinary(category: BinaryCategory): BinaryVersion | null {
    const config = this.configManager.get();
    const versions = this.scanCategory(category, config.binRoot);
    if (versions.length === 0) return null;

    const activeName = (config.activeVersions as unknown as Record<string, string>)[category];
    if (activeName) {
      const match = versions.find((v) => v.name === activeName);
      if (match) return match;
    }
    return versions[0];
  }
}
