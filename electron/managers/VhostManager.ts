import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { VirtualHost } from '../../shared/types';
import type { ConfigManager } from './ConfigManager';
import type { LogManager } from './LogManager';
import type { SslManager } from './SslManager';

const HOSTS_PATH = 'C:\\Windows\\System32\\drivers\\etc\\hosts';
const MARKER_START = '# >>> LocalForge Managed Hosts >>>';
const MARKER_END = '# <<< LocalForge Managed Hosts <<<';

export class VhostManager {
  constructor(
    private configManager: ConfigManager,
    private sslManager: SslManager,
    private logManager: LogManager
  ) {}

  private detectFramework(projectPath: string): { framework: string; documentRoot: string } {
    const publicDir = path.join(projectPath, 'public');
    const webDir = path.join(projectPath, 'web');

    let framework = 'PHP / Static';
    if (fs.existsSync(path.join(projectPath, 'artisan'))) framework = 'Laravel';
    else if (fs.existsSync(path.join(projectPath, 'wp-content'))) framework = 'WordPress';
    else if (fs.existsSync(path.join(projectPath, 'bin', 'console'))) framework = 'Symfony';
    else if (fs.existsSync(path.join(projectPath, 'package.json'))) framework = 'Node / Frontend';

    let documentRoot = projectPath;
    if (fs.existsSync(path.join(publicDir, 'index.php')) || fs.existsSync(path.join(publicDir, 'index.html'))) {
      documentRoot = publicDir;
    } else if (fs.existsSync(path.join(webDir, 'index.php'))) {
      documentRoot = webDir;
    }

    return { framework, documentRoot };
  }

  private readHostsDomains(): Set<string> {
    const set = new Set<string>();
    try {
      const content = fs.readFileSync(HOSTS_PATH, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const cleaned = line.replace(/#.*$/, '').trim();
        if (!cleaned) continue;
        const parts = cleaned.split(/\s+/);
        if (parts.length >= 2 && (parts[0] === '127.0.0.1' || parts[0] === '::1')) {
          for (let i = 1; i < parts.length; i++) {
            set.add(parts[i].toLowerCase());
          }
        }
      }
    } catch {
      // ignore
    }
    return set;
  }

  listSites(): VirtualHost[] {
    const config = this.configManager.get();
    if (!fs.existsSync(config.wwwRoot)) return [];

    const hostsSet = this.readHostsDomains();
    const apacheDir = path.join(config.etcRoot, 'apache2', 'sites-enabled');
    const nginxDir = path.join(config.etcRoot, 'nginx', 'sites-enabled');
    const sslDir = path.join(config.etcRoot, 'ssl');

    const entries = fs.readdirSync(config.wwwRoot, { withFileTypes: true });
    const sites: VirtualHost[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('.') || entry.name === 'localforge') continue;

      const rootPath = path.join(config.wwwRoot, entry.name);
      const { framework, documentRoot } = this.detectFramework(rootPath);
      const suffix = config.domainSuffix.startsWith('.') ? config.domainSuffix : `.${config.domainSuffix}`;
      const domain = `${entry.name.toLowerCase()}${suffix}`;

      const hasApacheConf = fs.existsSync(path.join(apacheDir, `${entry.name}.conf`));
      const hasNginxConf = fs.existsSync(path.join(nginxDir, `${entry.name}.conf`));
      const sslEnabled = fs.existsSync(path.join(sslDir, `${domain}.crt`));

      sites.push({
        name: entry.name,
        domain,
        rootPath,
        documentRoot,
        framework,
        sslEnabled,
        inHosts: hostsSet.has(domain),
        hasApacheConf,
        hasNginxConf,
      });
    }

    return sites.sort((a, b) => a.name.localeCompare(b.name));
  }

  private toPosix(p: string): string {
    return p.replace(/\\/g, '/');
  }

  async syncAll(updateHosts = true): Promise<VirtualHost[]> {
    const config = this.configManager.get();
    const sites = this.listSites();
    const apacheDir = path.join(config.etcRoot, 'apache2', 'sites-enabled');
    const nginxDir = path.join(config.etcRoot, 'nginx', 'sites-enabled');

    if (config.sslEnabled) {
      try {
        await this.sslManager.ensureDefaultLocalhostCert();
      } catch (err) {
        this.logManager.add('vhost', 'warn', `Could not generate default SSL cert: ${String(err)}`);
      }
    }

    for (const site of sites) {
      let certPath = '';
      let keyPath = '';
      if (config.sslEnabled) {
        try {
          const cert = await this.sslManager.ensureDomainCert(site.domain);
          certPath = cert.certPath;
          keyPath = cert.keyPath;
        } catch {
          // skip SSL if openssl missing
        }
      }

      const docRootPosix = this.toPosix(site.documentRoot);
      const apacheConf = `<VirtualHost *:${config.ports.http}>
    DocumentRoot "${docRootPosix}"
    ServerName ${site.domain}
    ServerAlias *.${site.domain}
    <Directory "${docRootPosix}">
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
${
  certPath && keyPath
    ? `<VirtualHost *:${config.ports.https}>
    DocumentRoot "${docRootPosix}"
    ServerName ${site.domain}
    ServerAlias *.${site.domain}
    SSLEngine on
    SSLCertificateFile "${this.toPosix(certPath)}"
    SSLCertificateKeyFile "${this.toPosix(keyPath)}"
    <Directory "${docRootPosix}">
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>`
    : ''
}
`;
      fs.writeFileSync(path.join(apacheDir, `${site.name}.conf`), apacheConf, 'utf8');

      const nginxConf = `server {
    listen ${config.ports.http};
    server_name ${site.domain} *.${site.domain};
    root "${docRootPosix}";
    index index.php index.html index.htm;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \\.php$ {
        fastcgi_pass 127.0.0.1:${config.ports.phpCgi};
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
}
${
  certPath && keyPath
    ? `server {
    listen ${config.ports.https} ssl;
    server_name ${site.domain} *.${site.domain};
    ssl_certificate "${this.toPosix(certPath)}";
    ssl_certificate_key "${this.toPosix(keyPath)}";
    ssl_protocols TLSv1.2 TLSv1.3;
    root "${docRootPosix}";
    index index.php index.html index.htm;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \\.php$ {
        fastcgi_pass 127.0.0.1:${config.ports.phpCgi};
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
}`
    : ''
}
`;
      fs.writeFileSync(path.join(nginxDir, `${site.name}.conf`), nginxConf, 'utf8');
    }

    if (updateHosts) {
      await this.updateWindowsHosts(sites.map((s) => s.domain));
    }

    this.logManager.add('vhost', 'info', `Synced ${sites.length} virtual host(s)`);
    return this.listSites();
  }

  async updateWindowsHosts(domains: string[]): Promise<void> {
    let existing = '';
    try {
      existing = fs.readFileSync(HOSTS_PATH, 'utf8');
    } catch {
      existing = '';
    }

    const blockRegex = new RegExp(`${MARKER_START}[\\s\\S]*?${MARKER_END}\\r?\\n?`, 'g');
    const cleaned = existing.replace(blockRegex, '').trimEnd();

    const lines = domains.map((d) => `127.0.0.1 ${d}`);
    const newBlock =
      lines.length > 0
        ? `\n\n${MARKER_START}\n${lines.join('\n')}\n${MARKER_END}\n`
        : '\n';

    const nextContent = `${cleaned}${newBlock}`;

    try {
      fs.writeFileSync(HOSTS_PATH, nextContent, 'utf8');
      this.logManager.add('hosts', 'info', `Updated Windows hosts with ${domains.length} domain(s)`);
    } catch {
      // Request UAC elevation via PowerShell to write hosts file
      const tempFile = path.join(this.configManager.get().etcRoot, 'tmp', 'hosts.tmp');
      fs.writeFileSync(tempFile, nextContent, 'utf8');
      await new Promise<void>((resolve, reject) => {
        const psCmd = `Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile','-Command',"Copy-Item -Force '${tempFile}' '${HOSTS_PATH}'"`;
        execFile('powershell.exe', ['-NoProfile', '-Command', psCmd], { windowsHide: true }, (err) => {
          if (err) {
            reject(new Error(`Failed to update hosts file: ${err.message}`));
            return;
          }
          this.logManager.add('hosts', 'info', `Updated Windows hosts (elevated) with ${domains.length} domain(s)`);
          resolve();
        });
      });
    }
  }

  readSiteEnv(rootPath: string): { exists: boolean; content: string } {
    const envPath = path.join(rootPath, '.env');
    if (fs.existsSync(envPath)) {
      return { exists: true, content: fs.readFileSync(envPath, 'utf8') };
    }
    const examplePath = path.join(rootPath, '.env.example');
    if (fs.existsSync(examplePath)) {
      return { exists: false, content: fs.readFileSync(examplePath, 'utf8') };
    }
    return { exists: false, content: '' };
  }

  writeSiteEnv(rootPath: string, content: string): void {
    const envPath = path.join(rootPath, '.env');
    fs.writeFileSync(envPath, content, 'utf8');
    this.logManager.add('env', 'info', `Saved ${envPath}`);
  }
}
