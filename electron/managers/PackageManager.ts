import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';
import type { LogManager } from './LogManager';

export interface PhpReleaseOption {
  version: string;
  variant: 'nts' | 'ts';
  arch: 'x64';
  filename: string;
  url: string;
  installed: boolean;
}

export interface ToolPackageOption {
  id: 'composer' | 'adminer' | 'phpmyadmin' | 'phpmyadmin6' | 'apache' | 'nginx' | 'iisexpress' | 'mysql' | 'redis' | 'mailpit' | 'postgresql' | 'mongodb' | 'cmder';
  name: string;
  description: string;
  version: string;
  installed: boolean;
}

interface PhpReleasesJsonEntry {
  version?: string;
  'nts-vs17-x64'?: { zip?: { path?: string } };
  'ts-vs17-x64'?: { zip?: { path?: string } };
  'nts-vs16-x64'?: { zip?: { path?: string } };
  'ts-vs16-x64'?: { zip?: { path?: string } };
}

export class PackageManager {
  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager,
    private logManager: LogManager
  ) {}

  async listAvailablePhpReleases(): Promise<PhpReleaseOption[]> {
    const installed = this.binaryManager.scanCategory('php').map((b) => b.name.toLowerCase());
    const results: PhpReleaseOption[] = [];

    try {
      const res = await fetch('https://windows.php.net/downloads/releases/releases.json', {
        headers: { 'User-Agent': 'LocalForge/1.0' },
      });
      if (res.ok) {
        const data = (await res.json()) as Record<string, PhpReleasesJsonEntry>;
        for (const entry of Object.values(data)) {
          if (!entry.version) continue;
          const ntsZip = entry['nts-vs17-x64']?.zip?.path ?? entry['nts-vs16-x64']?.zip?.path;
          const tsZip = entry['ts-vs17-x64']?.zip?.path ?? entry['ts-vs16-x64']?.zip?.path;

          if (ntsZip) {
            const filename = path.basename(ntsZip);
            const folderName = filename.replace(/\.zip$/i, '').toLowerCase();
            results.push({
              version: entry.version,
              variant: 'nts',
              arch: 'x64',
              filename,
              url: `https://windows.php.net/downloads/releases/${ntsZip}`,
              installed: installed.some((n) => n.includes(entry.version!) && n.includes('nts')) || installed.includes(folderName),
            });
          }
          if (tsZip) {
            const filename = path.basename(tsZip);
            const folderName = filename.replace(/\.zip$/i, '').toLowerCase();
            results.push({
              version: entry.version,
              variant: 'ts',
              arch: 'x64',
              filename,
              url: `https://windows.php.net/downloads/releases/${tsZip}`,
              installed: installed.some((n) => n.includes(entry.version!) && !n.includes('nts')) || installed.includes(folderName),
            });
          }
        }
      }
    } catch (err) {
      this.logManager.add('package', 'warn', `Could not fetch PHP releases.json: ${String(err)}`);
    }

    return results.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
  }

  private async downloadAndExtract(url: string, destDir: string, zipName: string): Promise<void> {
    const { etcRoot } = this.configManager.get();
    const tmpDir = path.join(etcRoot, 'tmp');
    const tmpZip = path.join(tmpDir, zipName);
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
      throw new Error(`İndirme başarısız (${res.status} ${res.statusText}): ${url}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(tmpZip, buf);

    const psScript = `
      $ErrorActionPreference = 'Stop';
      $ProgressPreference = 'SilentlyContinue';
      Expand-Archive -LiteralPath '${tmpZip.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force;
      Remove-Item -LiteralPath '${tmpZip.replace(/'/g, "''")}' -Force -ErrorAction SilentlyContinue;
    `.trim();

    return new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', psScript],
        { windowsHide: true },
        (err, _stdout, stderr) => {
          if (err) {
            reject(new Error(stderr || err.message));
            return;
          }
          resolve();
        }
      );
    });
  }

  async installPhpFromUrl(url: string): Promise<string> {
    const { binRoot } = this.configManager.get();
    const filename = path.basename(new URL(url).pathname) || `php-${Date.now()}.zip`;
    const folderName = filename.replace(/\.zip$/i, '');
    const targetDir = path.join(binRoot, 'php', folderName);

    this.logManager.add('package', 'info', `Downloading PHP from ${url}...`);
    await this.downloadAndExtract(url, targetDir, filename);

    // Initialize php.ini with common extensions enabled
    const iniPath = path.join(targetDir, 'php.ini');
    const devIni = path.join(targetDir, 'php.ini-development');
    if (!fs.existsSync(iniPath) && fs.existsSync(devIni)) {
      let content = fs.readFileSync(devIni, 'utf8');
      content = content.replace(/^;\s*extension_dir\s*=\s*"ext"/m, 'extension_dir = "ext"');
      const commonExts = ['curl', 'fileinfo', 'gd', 'intl', 'mbstring', 'mysqli', 'openssl', 'pdo_mysql', 'sodium', 'zip'];
      for (const ext of commonExts) {
        content = content.replace(new RegExp(`^;\\s*extension=${ext}\\b`, 'gm'), `extension=${ext}`);
      }
      fs.writeFileSync(iniPath, content, 'utf8');
    }

    this.logManager.add('package', 'info', `Installed PHP into ${targetDir}`);
    return folderName;
  }

  isPhpMyAdminInstalled(): boolean {
    const { binRoot } = this.configManager.get();
    return (
      fs.existsSync(path.join(binRoot, 'phpmyadmin', 'index.php')) ||
      fs.existsSync(path.join(binRoot, 'phpmyadmin', 'public', 'index.php'))
    );
  }

  private isPhpMyAdmin6Installed(): boolean {
    if (!this.isPhpMyAdminInstalled()) return false;
    const { binRoot } = this.configManager.get();
    try {
      const pkgPath = path.join(binRoot, 'phpmyadmin', 'package.json');
      if (fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
        return typeof pkg.version === 'string' && pkg.version.startsWith('6.');
      }
    } catch {
      // ignore parse errors
    }
    return false;
  }

  async installPhpMyAdmin(version: '5' | '6' = '5'): Promise<string> {
    const { binRoot, etcRoot } = this.configManager.get();
    const pmaDir = path.join(binRoot, 'phpmyadmin');
    const extractTmp = path.join(etcRoot, 'tmp', `pma-${Date.now()}`);
    const url =
      version === '6'
        ? 'https://files.phpmyadmin.net/snapshots/phpMyAdmin-6.0+snapshot-all-languages.zip'
        : 'https://www.phpmyadmin.net/downloads/phpMyAdmin-latest-all-languages.zip';

    this.logManager.add('package', 'info', `Downloading phpMyAdmin ${version}...`);
    await this.downloadAndExtract(url, extractTmp, `phpmyadmin-${version}.zip`);

    // Find extracted inner folder (e.g. phpMyAdmin-5.2.x-all-languages)
    const entries = fs.readdirSync(extractTmp, { withFileTypes: true });
    const inner = entries.find((e) => e.isDirectory() && e.name.toLowerCase().startsWith('phpmyadmin'));
    const sourceDir = inner ? path.join(extractTmp, inner.name) : extractTmp;

    if (fs.existsSync(pmaDir)) {
      fs.rmSync(pmaDir, { recursive: true, force: true });
    }
    fs.mkdirSync(pmaDir, { recursive: true });
    fs.cpSync(sourceDir, pmaDir, { recursive: true });
    fs.rmSync(extractTmp, { recursive: true, force: true });

    // Configure config.inc.php for passwordless local root login (Laragon style)
    const sampleConf = path.join(pmaDir, 'config.sample.inc.php');
    const targetConf = path.join(pmaDir, 'config.inc.php');
    if (fs.existsSync(sampleConf)) {
      let conf = fs.readFileSync(sampleConf, 'utf8');
      const secret = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      conf = conf.replace(/\$cfg\['blowfish_secret'\]\s*=\s*'';/, `$cfg['blowfish_secret'] = '${secret}';`);
      conf = conf.replace(
        /\$cfg\['Servers'\]\[\$i\]\['AllowNoPassword'\]\s*=\s*false;/,
        `$cfg['Servers'][$i]['AllowNoPassword'] = true;`
      );
      fs.writeFileSync(targetConf, conf, 'utf8');
    }

    this.logManager.add('package', 'info', `phpMyAdmin installed to ${pmaDir}`);
    return pmaDir;
  }

  listToolPackages(): ToolPackageOption[] {
    const { binRoot } = this.configManager.get();
    return [
      {
        id: 'composer',
        name: 'Composer',
        description: 'PHP bağımlılık yöneticisi (composer.phar + composer.bat)',
        version: 'latest',
        installed: fs.existsSync(path.join(binRoot, 'composer', 'composer.phar')),
      },
      {
        id: 'cmder',
        name: 'Cmder',
        description: 'Gelişmiş taşınabilir Windows konsol emülatörü (cmder.app)',
        version: '1.3.26',
        installed: this.binaryManager.scanCategory('cmder').length > 0,
      },
      {
        id: 'adminer',
        name: 'Adminer',
        description: 'Tek dosyalık hafif veritabanı yönetim arayüzü',
        version: '4.8.1',
        installed: fs.existsSync(path.join(binRoot, 'adminer', 'index.php')),
      },
      {
        id: 'apache',
        name: 'Apache HTTP',
        description: 'Klasik Apache 2.4 web sunucusu (Windows x64)',
        version: '2.4',
        installed: this.binaryManager.scanCategory('apache').length > 0,
      },
      {
        id: 'nginx',
        name: 'Nginx',
        description: 'Yüksek performanslı web sunucusu (Windows x64)',
        version: '1.26.2',
        installed: this.binaryManager.scanCategory('nginx').length > 0,
      },
      {
        id: 'iisexpress',
        name: 'IIS Express',
        description: 'Windows ASP.NET (.aspx) ve .NET web sunucusu (x64)',
        version: '10.0',
        installed: this.binaryManager.scanCategory('iisexpress').length > 0,
      },
      {
        id: 'mysql',
        name: 'MariaDB / MySQL',
        description: 'MySQL uyumlu MariaDB 11.4 LTS veritabanı sunucusu (Windows x64)',
        version: '11.4.4',
        installed: this.binaryManager.scanCategory('mysql').length > 0,
      },
      {
        id: 'redis',
        name: 'Redis',
        description: 'Bellek içi önbellek ve kuyruk sunucusu (Windows x64)',
        version: '5.0.14.1',
        installed: this.binaryManager.scanCategory('redis').length > 0,
      },
      {
        id: 'mailpit',
        name: 'Mailpit',
        description: 'Yerel SMTP e-posta yakalayıcı ve web arayüzü',
        version: '1.21.8',
        installed: this.binaryManager.scanCategory('mailpit').length > 0,
      },
      {
        id: 'postgresql',
        name: 'PostgreSQL',
        description: 'Kurumsal düzeyde açık kaynak ilişkisel veritabanı (Windows x64)',
        version: '17.2',
        installed: this.binaryManager.scanCategory('postgresql').length > 0,
      },
      {
        id: 'mongodb',
        name: 'MongoDB',
        description: 'Modern NoSQL doküman tabanlı veritabanı (Windows x64)',
        version: '8.0.4',
        installed: this.binaryManager.scanCategory('mongodb').length > 0,
      },
      {
        id: 'phpmyadmin',
        name: 'phpMyAdmin 5',
        description: 'Web tabanlı MySQL / MariaDB yönetim arayüzü (klasik 5.2)',
        version: '5.2.3',
        installed: this.isPhpMyAdminInstalled() && !this.isPhpMyAdmin6Installed(),
      },
      {
        id: 'phpmyadmin6',
        name: 'phpMyAdmin 6',
        description: 'PHP 8.4 / 8.5 uyumlu yeni nesil phpMyAdmin',
        version: '6.0-dev',
        installed: this.isPhpMyAdmin6Installed(),
      },
    ];
  }

  async installToolPackage(id: ToolPackageOption['id']): Promise<string> {
    const { binRoot } = this.configManager.get();

    if (id === 'phpmyadmin') {
      return this.installPhpMyAdmin('5');
    }

    if (id === 'phpmyadmin6') {
      return this.installPhpMyAdmin('6');
    }

    if (id === 'composer') {
      const dir = path.join(binRoot, 'composer');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const pharPath = path.join(dir, 'composer.phar');
      await this.downloadFile('https://getcomposer.org/composer-stable.phar', pharPath);
      fs.writeFileSync(path.join(dir, 'composer.bat'), '@php "%~dp0composer.phar" %*\r\n', 'utf8');
      this.logManager.add('package', 'info', 'Installed Composer');
      return dir;
    }

    if (id === 'adminer') {
      const dir = path.join(binRoot, 'adminer');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      await this.downloadFile(
        'https://github.com/vrana/adminer/releases/download/v4.8.1/adminer-4.8.1.php',
        path.join(dir, 'index.php')
      );
      this.logManager.add('package', 'info', 'Installed Adminer');
      return dir;
    }

    if (id === 'apache') {
      const target = path.join(binRoot, 'apache');
      let apacheUrl = 'https://www.apachelounge.com/download/VS18/binaries/httpd-2.4.72-261209-Win64-VS18.zip';
      try {
        const res = await fetch('https://www.apachelounge.com/download/', {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        });
        if (res.ok) {
          const html = await res.text();
          const m = html.match(/href="(\/download\/VS\d+\/binaries\/httpd-2\.4\.\d+-\d+-Win64-VS\d+\.zip)"/i);
          if (m?.[1]) apacheUrl = `https://www.apachelounge.com${m[1]}`;
        }
      } catch {
        // use fallback URL
      }
      await this.downloadAndExtract(apacheUrl, target, 'apache-win64.zip');
      this.logManager.add('package', 'info', 'Installed Apache HTTP');
      return target;
    }

    if (id === 'nginx') {
      const target = path.join(binRoot, 'nginx');
      await this.downloadAndExtract(
        'https://nginx.org/download/nginx-1.26.2.zip',
        target,
        'nginx-1.26.2.zip'
      );
      this.logManager.add('package', 'info', 'Installed Nginx 1.26.2');
      return target;
    }

    if (id === 'iisexpress') {
      const { etcRoot } = this.configManager.get();
      const tmpDir = path.join(etcRoot, 'tmp');
      const msiPath = path.join(tmpDir, 'iisexpress.msi');
      const extractDir = path.join(tmpDir, `iis-${Date.now()}`);
      const target = path.join(binRoot, 'iisexpress');
      if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

      const res = await fetch(
        'https://download.microsoft.com/download/C/E/8/CE8D18F5-D4C0-45B5-B531-ADECD637A1AA/iisexpress_amd64_en-US.msi',
        { redirect: 'follow' }
      );
      if (!res.ok) throw new Error(`IIS Express indirilemedi (HTTP ${res.status})`);
      fs.writeFileSync(msiPath, Buffer.from(await res.arrayBuffer()));

      await new Promise<void>((resolve, reject) => {
        execFile(
          'msiexec.exe',
          ['/a', msiPath, '/qn', `TARGETDIR=${extractDir}`],
          { windowsHide: true },
          (err, _s, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve();
          }
        );
      });

      const candidates = [
        path.join(extractDir, 'IIS Express'),
        path.join(extractDir, 'Program Files', 'IIS Express'),
        path.join(extractDir, 'PFiles64', 'IIS Express'),
      ];
      const sourceDir = candidates.find((c) => fs.existsSync(path.join(c, 'iisexpress.exe')));
      if (!sourceDir) {
        throw new Error('IIS Express dosyaları MSI paketinden çıkarılamadı.');
      }
      if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
      fs.mkdirSync(target, { recursive: true });
      fs.cpSync(sourceDir, target, { recursive: true });
      fs.rmSync(extractDir, { recursive: true, force: true });
      fs.rmSync(msiPath, { force: true });
      this.logManager.add('package', 'info', 'Installed IIS Express 10.0');
      return target;
    }

    if (id === 'mysql') {
      const target = path.join(binRoot, 'mysql');
      await this.downloadAndExtract(
        'https://archive.mariadb.org/mariadb-11.4.4/winx64-packages/mariadb-11.4.4-winx64.zip',
        target,
        'mariadb-11.4.4-winx64.zip'
      );
      this.logManager.add('package', 'info', 'Installed MariaDB 11.4.4');
      return target;
    }

    if (id === 'redis') {
      const target = path.join(binRoot, 'redis', 'redis-x64-5.0.14.1');
      await this.downloadAndExtract(
        'https://github.com/tporadowski/redis/releases/download/v5.0.14.1/Redis-x64-5.0.14.1.zip',
        target,
        'redis-5.0.14.1.zip'
      );
      this.logManager.add('package', 'info', 'Installed Redis 5.0.14.1');
      return target;
    }

    if (id === 'mailpit') {
      const target = path.join(binRoot, 'mailpit', '1.21.8');
      await this.downloadAndExtract(
        'https://github.com/axllent/mailpit/releases/download/v1.21.8/mailpit-windows-amd64.zip',
        target,
        'mailpit-1.21.8.zip'
      );
      this.logManager.add('package', 'info', 'Installed Mailpit 1.21.8');
      return target;
    }

    if (id === 'postgresql') {
      const target = path.join(binRoot, 'postgresql', '17.2');
      await this.downloadAndExtract(
        'https://get.enterprisedb.com/postgresql/postgresql-17.2-1-windows-x64-binaries.zip',
        target,
        'postgresql-17.2-win-x64.zip'
      );
      this.logManager.add('package', 'info', 'Installed PostgreSQL 17.2');
      return target;
    }

    if (id === 'mongodb') {
      const target = path.join(binRoot, 'mongodb');
      await this.downloadAndExtract(
        'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.4.zip',
        target,
        'mongodb-8.0.4-win-x64.zip'
      );
      this.logManager.add('package', 'info', 'Installed MongoDB 8.0.4');
      return target;
    }

    if (id === 'cmder') {
      const target = path.join(binRoot, 'cmder');
      await this.downloadAndExtract(
        'https://github.com/cmderdev/cmder/releases/download/v1.3.26/cmder_mini.zip',
        target,
        'cmder_mini-1.3.26.zip'
      );
      this.logManager.add('package', 'info', 'Installed Cmder 1.3.26');
      return target;
    }

    throw new Error(`Unknown package: ${id}`);
  }

  isDefaultStackInstalled(): boolean {
    const { binRoot } = this.configManager.get();
    const hasPhp = this.binaryManager.scanCategory('php').length > 0;
    const hasWeb =
      this.binaryManager.scanCategory('nginx').length > 0 ||
      this.binaryManager.scanCategory('apache').length > 0;
    const hasMysql = this.binaryManager.scanCategory('mysql').length > 0;
    const hasComposer = fs.existsSync(path.join(binRoot, 'composer', 'composer.phar'));
    const hasMailpit = this.binaryManager.scanCategory('mailpit').length > 0;
    const hasPma = this.isPhpMyAdminInstalled();
    const hasCmder = this.binaryManager.scanCategory('cmder').length > 0;
    return hasPhp && hasWeb && hasMysql && hasComposer && hasMailpit && hasPma && hasCmder;
  }

  private getBundledBinDir(): string | null {
    const candidates = [
      path.join(process.resourcesPath || '', 'bundled-bin'),
      path.join(process.cwd(), 'bundled-bin'),
    ];
    for (const dir of candidates) {
      if (dir && fs.existsSync(dir)) return dir;
    }
    return null;
  }

  hasBundledBinaries(): boolean {
    const dir = this.getBundledBinDir();
    if (!dir) return false;
    return fs.existsSync(path.join(dir, 'php.zip')) || fs.existsSync(path.join(dir, 'nginx.zip'));
  }

  private extractLocalZip(zipPath: string, destDir: string): Promise<void> {
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    const psScript = `
      $ErrorActionPreference = 'Stop';
      $ProgressPreference = 'SilentlyContinue';
      Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force;
    `.trim();
    return new Promise((resolve, reject) => {
      execFile('powershell.exe', ['-NoProfile', '-Command', psScript], { windowsHide: true }, (err, _s, stderr) => {
        if (err) reject(new Error(stderr || err.message));
        else resolve();
      });
    });
  }

  private configurePhpIni(targetDir: string): void {
    const iniPath = path.join(targetDir, 'php.ini');
    const devIni = path.join(targetDir, 'php.ini-development');
    if (!fs.existsSync(iniPath) && fs.existsSync(devIni)) {
      let ini = fs.readFileSync(devIni, 'utf8');
      ini = ini.replace(/^;\s*extension_dir\s*=\s*"ext"/m, 'extension_dir = "ext"');
      const commonExts = ['curl', 'fileinfo', 'gd', 'intl', 'mbstring', 'mysqli', 'openssl', 'pdo_mysql', 'sodium', 'zip'];
      for (const ext of commonExts) {
        ini = ini.replace(new RegExp(`^;\\s*extension=${ext}`, 'm'), `extension=${ext}`);
      }
      fs.writeFileSync(iniPath, ini, 'utf8');
    }
  }

  private configurePhpMyAdminIni(pmaDir: string): void {
    const sampleConf = path.join(pmaDir, 'config.sample.inc.php');
    const targetConf = path.join(pmaDir, 'config.inc.php');
    if (fs.existsSync(sampleConf)) {
      let conf = fs.readFileSync(sampleConf, 'utf8');
      const secret = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      conf = conf.replace(/\$cfg\['blowfish_secret'\]\s*=\s*'';/, `$cfg['blowfish_secret'] = '${secret}';`);
      conf = conf.replace(
        /\$cfg\['Servers'\]\[\$i\]\['AllowNoPassword'\]\s*=\s*false;/,
        `$cfg['Servers'][$i]['AllowNoPassword'] = true;`
      );
      fs.writeFileSync(targetConf, conf, 'utf8');
    }
  }

  async installDefaultStack(onProgress?: (step: string, percent: number) => void): Promise<void> {
    const { binRoot, etcRoot } = this.configManager.get();
    const bundled = this.getBundledBinDir();
    const tasks: Array<{ label: string; run: () => Promise<void> }> = [];

    if (this.binaryManager.scanCategory('php').length === 0) {
      tasks.push({
        label: 'PHP (NTS)',
        run: async () => {
          const bundledPhp = bundled ? path.join(bundled, 'php.zip') : '';
          if (bundledPhp && fs.existsSync(bundledPhp)) {
            const nameFile = path.join(bundled!, 'php-name.txt');
            const folderName = fs.existsSync(nameFile)
              ? fs.readFileSync(nameFile, 'utf8').trim() || 'php-latest-nts'
              : 'php-latest-nts';
            const targetDir = path.join(binRoot, 'php', folderName);
            await this.extractLocalZip(bundledPhp, targetDir);
            this.configurePhpIni(targetDir);
          } else {
            const releases = await this.listAvailablePhpReleases();
            const nts = releases.find((r) => r.variant === 'nts' && !r.installed) || releases.find((r) => !r.installed);
            if (nts) await this.installPhpFromUrl(nts.url);
          }
        },
      });
    }

    if (this.binaryManager.scanCategory('apache').length === 0) {
      tasks.push({
        label: 'Apache HTTP',
        run: async () => {
          const bundledApache = bundled ? path.join(bundled, 'apache.zip') : '';
          if (bundledApache && fs.existsSync(bundledApache)) {
            await this.extractLocalZip(bundledApache, path.join(binRoot, 'apache'));
          } else {
            await this.installToolPackage('apache');
          }
          this.configManager.update({ webServer: 'apache' });
        },
      });
    }

    if (this.binaryManager.scanCategory('nginx').length === 0) {
      tasks.push({
        label: 'Nginx 1.26.2',
        run: async () => {
          const bundledNginx = bundled ? path.join(bundled, 'nginx.zip') : '';
          if (bundledNginx && fs.existsSync(bundledNginx)) {
            await this.extractLocalZip(bundledNginx, path.join(binRoot, 'nginx'));
          } else {
            await this.installToolPackage('nginx');
          }
        },
      });
    }

    if (this.binaryManager.scanCategory('mysql').length === 0) {
      tasks.push({
        label: 'MySQL 8.4 LTS',
        run: async () => {
          const bundledMysql = bundled ? path.join(bundled, 'mysql.zip') : '';
          if (bundledMysql && fs.existsSync(bundledMysql)) {
            await this.extractLocalZip(bundledMysql, path.join(binRoot, 'mysql'));
          } else {
            await this.installToolPackage('mysql');
          }
        },
      });
    }

    if (!fs.existsSync(path.join(binRoot, 'composer', 'composer.phar'))) {
      tasks.push({
        label: 'Composer',
        run: async () => {
          const bundledComposer = bundled ? path.join(bundled, 'composer.phar') : '';
          if (bundledComposer && fs.existsSync(bundledComposer)) {
            const dir = path.join(binRoot, 'composer');
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            fs.copyFileSync(bundledComposer, path.join(dir, 'composer.phar'));
            fs.writeFileSync(path.join(dir, 'composer.bat'), '@php "%~dp0composer.phar" %*\r\n', 'utf8');
          } else {
            await this.installToolPackage('composer');
          }
        },
      });
    }

    if (this.binaryManager.scanCategory('mailpit').length === 0) {
      tasks.push({
        label: 'Mailpit',
        run: async () => {
          const bundledMailpit = bundled ? path.join(bundled, 'mailpit.zip') : '';
          if (bundledMailpit && fs.existsSync(bundledMailpit)) {
            await this.extractLocalZip(bundledMailpit, path.join(binRoot, 'mailpit', '1.21.8'));
          } else {
            await this.installToolPackage('mailpit');
          }
        },
      });
    }

    if (!this.isPhpMyAdminInstalled()) {
      tasks.push({
        label: 'phpMyAdmin 6',
        run: async () => {
          const bundledPma = bundled ? path.join(bundled, 'phpmyadmin.zip') : '';
          if (bundledPma && fs.existsSync(bundledPma)) {
            const pmaDir = path.join(binRoot, 'phpmyadmin');
            const extractTmp = path.join(etcRoot, 'tmp', `pma-${Date.now()}`);
            await this.extractLocalZip(bundledPma, extractTmp);
            const entries = fs.readdirSync(extractTmp, { withFileTypes: true });
            const inner = entries.find((e) => e.isDirectory() && e.name.toLowerCase().startsWith('phpmyadmin'));
            const sourceDir = inner ? path.join(extractTmp, inner.name) : extractTmp;
            if (fs.existsSync(pmaDir)) fs.rmSync(pmaDir, { recursive: true, force: true });
            fs.mkdirSync(pmaDir, { recursive: true });
            fs.cpSync(sourceDir, pmaDir, { recursive: true });
            fs.rmSync(extractTmp, { recursive: true, force: true });
            this.configurePhpMyAdminIni(pmaDir);
          } else {
            await this.installPhpMyAdmin('6');
          }
        },
      });
    }

    if (this.binaryManager.scanCategory('cmder').length === 0) {
      tasks.push({
        label: 'Cmder Terminal',
        run: async () => {
          const bundledCmder = bundled ? path.join(bundled, 'cmder.zip') : '';
          if (bundledCmder && fs.existsSync(bundledCmder)) {
            await this.extractLocalZip(bundledCmder, path.join(binRoot, 'cmder'));
          } else {
            await this.installToolPackage('cmder');
          }
        },
      });
    }

    if (tasks.length === 0) {
      onProgress?.('Hazır', 100);
      return;
    }

    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      const pct = Math.round((i / tasks.length) * 100);
      onProgress?.(t.label, pct);
      await t.run();
    }

    this.binaryManager.scanAll();
    onProgress?.('Tamamlandı', 100);
  }

  private downloadFile(url: string, destPath: string): Promise<void> {
    const psScript = `
      $ProgressPreference = 'SilentlyContinue';
      [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12;
      Invoke-WebRequest -Uri '${url}' -OutFile '${destPath}' -UseBasicParsing;
    `.trim();

    return new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', psScript],
        { windowsHide: true },
        (err, _stdout, stderr) => {
          if (err) reject(new Error(stderr || err.message));
          else resolve();
        }
      );
    });
  }

  async importLocalRuntime(
    category: 'php' | 'apache' | 'nginx' | 'mysql' | 'nodejs' | 'python' | 'redis',
    sourcePath: string
  ): Promise<string> {
    const { binRoot } = this.configManager.get();
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Source not found: ${sourcePath}`);
    }

    const stat = fs.statSync(sourcePath);
    const baseName = path.basename(sourcePath, path.extname(sourcePath));
    const targetDir = path.join(binRoot, category, baseName);

    if (stat.isDirectory()) {
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
      fs.cpSync(sourcePath, targetDir, { recursive: true });
      this.logManager.add('package', 'info', `Imported ${category} folder to ${targetDir}`);
      return baseName;
    }

    if (sourcePath.toLowerCase().endsWith('.zip')) {
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
      await new Promise<void>((resolve, reject) => {
        execFile(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            `Expand-Archive -Path '${sourcePath}' -DestinationPath '${targetDir}' -Force`,
          ],
          { windowsHide: true },
          (err, _stdout, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve();
          }
        );
      });
      this.logManager.add('package', 'info', `Extracted ${category} archive to ${targetDir}`);
      return baseName;
    }

    throw new Error('Please select a directory or a .zip archive.');
  }
}
