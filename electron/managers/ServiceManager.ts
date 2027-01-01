import { spawn, exec, execFileSync, type ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { ServiceId, ServiceInfo, ServiceState } from '../../shared/types';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';
import type { LogManager } from './LogManager';
import type { SslManager } from './SslManager';

interface ManagedProcess {
  proc: ChildProcess | null;
  status: ServiceState;
  pid: number | null;
  startedAt: number | null;
  lastError: string | null;
}

const SERVICE_NAMES: Record<ServiceId, string> = {
  apache: 'Apache HTTP',
  nginx: 'Nginx',
  iisexpress: 'IIS Express (ASPX)',
  'php-cgi': 'PHP FastCGI',
  mysql: 'MySQL / MariaDB',
  postgresql: 'PostgreSQL',
  mongodb: 'MongoDB',
  redis: 'Redis',
  memcached: 'Memcached',
  mailpit: 'Mailpit',
};

export class ServiceManager extends EventEmitter {
  private processes = new Map<ServiceId, ManagedProcess>();

  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager,
    private logManager: LogManager,
    private sslManager?: SslManager
  ) {
    super();
    (Object.keys(SERVICE_NAMES) as ServiceId[]).forEach((id) => {
      this.processes.set(id, {
        proc: null,
        status: 'stopped',
        pid: null,
        startedAt: null,
        lastError: null,
      });
    });
  }

  private getPortForService(id: ServiceId): number {
    const { ports } = this.configManager.get();
    switch (id) {
      case 'apache':
      case 'nginx':
      case 'iisexpress':
        return ports.http;
      case 'php-cgi':
        return ports.phpCgi;
      case 'mysql':
        return ports.mysql;
      case 'postgresql':
        return ports.postgresql;
      case 'mongodb':
        return ports.mongodb;
      case 'redis':
        return ports.redis;
      case 'memcached':
        return ports.memcached;
      case 'mailpit':
        return ports.mailpitUi;
    }
  }

  isPortOpen(port: number, host = '127.0.0.1'): Promise<boolean> {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(350);
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });
      socket.connect(port, host);
    });
  }

  async getStatuses(): Promise<ServiceInfo[]> {
    const ids = Object.keys(SERVICE_NAMES) as ServiceId[];
    return Promise.all(
      ids.map(async (id) => {
        const state = this.processes.get(id)!;
        const port = this.getPortForService(id);
        const binCat = id === 'php-cgi' ? 'php' : id;
        const bin = this.binaryManager.getActiveBinary(binCat);
        const portOpen = state.status === 'running' ? true : await this.isPortOpen(port);
        const portBusyByOther = state.status !== 'running' && portOpen;
        const portOwner = portBusyByOther ? await this.getPortOwner(port) : null;

        return {
          id,
          name: SERVICE_NAMES[id],
          status: state.status,
          pid: state.pid,
          port,
          portBusyByOther,
          portOwner,
          version: bin?.version ?? 'N/A',
          startedAt: state.startedAt,
          lastError: state.lastError,
        };
      })
    );
  }

  private getPortOwner(port: number): Promise<{ pid: number; name: string } | null> {
    return new Promise((resolve) => {
      const psCmd = `$c = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; Write-Output "$($c.OwningProcess)|$($p.ProcessName)" }`;
      exec(`powershell.exe -NoProfile -Command "${psCmd}"`, { windowsHide: true }, (err, stdout) => {
        const line = stdout?.trim();
        if (!err && line && line.includes('|')) {
          const [pidStr, name] = line.split('|');
          const pid = Number(pidStr);
          if (pid > 0) {
            resolve({ pid, name: name || 'System' });
            return;
          }
        }
        // Fallback to netstat
        exec(`netstat -ano -p TCP`, { windowsHide: true }, (nErr, nOut) => {
          if (nErr || !nOut) {
            resolve(null);
            return;
          }
          const regex = new RegExp(`:${port}\\s+[^\\s]+\\s+LISTENING\\s+(\\d+)`, 'i');
          const match = nOut.match(regex);
          if (!match) {
            resolve(null);
            return;
          }
          resolve({ pid: Number(match[1]), name: 'Process' });
        });
      });
    });
  }

  killPortOwner(pid: number): Promise<void> {
    return new Promise((resolve, reject) => {
      exec(`taskkill /F /T /PID ${pid}`, { windowsHide: true }, (err) => {
        if (!err) {
          for (const s of this.processes.values()) {
            if (s.status === 'error') {
              s.status = 'stopped';
              s.lastError = null;
            }
          }
          this.logManager.add('port', 'info', `Killed process PID ${pid}`);
          this.emitStatusChange();
          resolve();
          return;
        }
        // Retry with UAC elevation for SYSTEM / Windows Service processes
        const psCmd = `Start-Process cmd -Verb RunAs -Wait -ArgumentList '/c','taskkill /F /T /PID ${pid}'`;
        exec(`powershell.exe -NoProfile -Command "${psCmd}"`, { windowsHide: true }, (elevErr, _o, elevStderr) => {
          if (elevErr) {
            reject(new Error(elevStderr || elevErr.message));
            return;
          }
          for (const s of this.processes.values()) {
            if (s.status === 'error') {
              s.status = 'stopped';
              s.lastError = null;
            }
          }
          this.logManager.add('port', 'info', `Killed process PID ${pid} (elevated)`);
          this.emitStatusChange();
          resolve();
        });
      });
    });
  }

  private emitStatusChange(): void {
    this.emit('status-changed');
  }

  async startService(id: ServiceId): Promise<void> {
    const current = this.processes.get(id)!;
    if (current.status === 'running' || current.status === 'starting') return;

    if (id === 'apache' || id === 'nginx' || id === 'iisexpress') {
      for (const other of ['apache', 'nginx', 'iisexpress'] as ServiceId[]) {
        if (other !== id && this.processes.get(other)?.status === 'running') {
          await this.stopService(other);
        }
      }
    }

    let port = this.getPortForService(id);
    if (id === 'php-cgi' && (await this.isPortOpen(port))) {
      // Avoid Xdebug / external port 9000 conflicts automatically (like Laragon 8.6+)
      for (const fallback of [10987, 20987]) {
        if (!(await this.isPortOpen(fallback))) {
          const cfg = this.configManager.get();
          this.configManager.update({ ports: { ...cfg.ports, phpCgi: fallback } });
          port = fallback;
          this.logManager.add(id, 'warn', `Port ${cfg.ports.phpCgi} busy (e.g. Xdebug); switched PHP FastCGI to port ${fallback}.`);
          break;
        }
      }
    }
    if (await this.isPortOpen(port)) {
      const msg = `Port ${port} is already in use by another process.`;
      current.status = 'error';
      current.lastError = msg;
      this.logManager.add(id, 'error', msg);
      this.emitStatusChange();
      return;
    }

    current.status = 'starting';
    current.lastError = null;
    this.emitStatusChange();

    if ((id === 'apache' || id === 'nginx') && this.configManager.get().sslEnabled && this.sslManager) {
      try {
        await this.sslManager.ensureDefaultLocalhostCert();
      } catch (err) {
        this.logManager.add(id, 'warn', `Could not prepare default SSL cert: ${String(err)}`);
      }
    }

    try {
      const { exePath, args, cwd, env } = this.prepareSpawnSpec(id);
      this.logManager.add(id, 'info', `Starting ${SERVICE_NAMES[id]}: ${exePath} ${args.join(' ')}`);

      const child = spawn(exePath, args, {
        cwd,
        env: { ...process.env, ...env },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      current.proc = child;
      current.pid = child.pid ?? null;
      current.startedAt = Date.now();
      current.status = 'running';
      this.emitStatusChange();

      child.stdout?.on('data', (chunk: Buffer) => {
        this.logManager.add(id, 'info', chunk.toString('utf8'));
      });
      child.stderr?.on('data', (chunk: Buffer) => {
        this.logManager.add(id, 'warn', chunk.toString('utf8'));
      });
      child.on('error', (err) => {
        current.status = 'error';
        current.lastError = err.message;
        current.proc = null;
        current.pid = null;
        current.startedAt = null;
        this.logManager.add(id, 'error', `Process error: ${err.message}`);
        this.emitStatusChange();
      });
      child.on('exit', (code, signal) => {
        const wasRunning = current.status === 'running' || current.status === 'starting';
        current.proc = null;
        current.pid = null;
        current.startedAt = null;
        if (wasRunning && code !== 0 && code !== null) {
          current.status = 'error';
          current.lastError = `Exited with code ${code}`;
          this.logManager.add(id, 'error', `Exited unexpectedly (code=${code}, signal=${signal})`);
        } else {
          current.status = 'stopped';
          this.logManager.add(id, 'info', `Stopped (code=${code ?? 0})`);
        }
        this.emitStatusChange();
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      current.status = 'error';
      current.lastError = msg;
      current.proc = null;
      current.pid = null;
      this.logManager.add(id, 'error', msg);
      this.emitStatusChange();
    }
  }

  async stopService(id: ServiceId): Promise<void> {
    const current = this.processes.get(id)!;
    if (!current.proc || !current.pid) {
      current.status = 'stopped';
      current.pid = null;
      current.startedAt = null;
      this.emitStatusChange();
      return;
    }

    const pid = current.pid;
    current.status = 'stopped';
    current.proc = null;
    current.pid = null;
    current.startedAt = null;

    await new Promise<void>((resolve) => {
      exec(`taskkill /F /T /PID ${pid}`, () => {
        resolve();
      });
    });

    this.logManager.add(id, 'info', `Stopped PID ${pid}`);
    this.emitStatusChange();
  }

  async restartService(id: ServiceId): Promise<void> {
    await this.stopService(id);
    await new Promise((r) => setTimeout(r, 400));
    await this.startService(id);
  }

  async startAll(): Promise<void> {
    const config = this.configManager.get();
    const toStart: ServiceId[] = [config.webServer];
    if (config.webServer === 'nginx' || (config.webServer === 'apache' && this.isActivePhpNts())) {
      toStart.push('php-cgi');
    }
    if (config.enabledServices.mysql && this.binaryManager.getActiveBinary('mysql')) {
      toStart.push('mysql');
    }
    if (config.enabledServices.postgresql && this.binaryManager.getActiveBinary('postgresql')) {
      toStart.push('postgresql');
    }
    if (config.enabledServices.mongodb && this.binaryManager.getActiveBinary('mongodb')) {
      toStart.push('mongodb');
    }
    if (config.enabledServices.redis && this.binaryManager.getActiveBinary('redis')) {
      toStart.push('redis');
    }
    if (config.enabledServices.memcached && this.binaryManager.getActiveBinary('memcached')) {
      toStart.push('memcached');
    }
    if (config.enabledServices.mailpit && this.binaryManager.getActiveBinary('mailpit')) {
      toStart.push('mailpit');
    }

    for (const id of toStart) {
      await this.startService(id);
    }
  }

  async stopAll(): Promise<void> {
    const runningIds = (Object.keys(SERVICE_NAMES) as ServiceId[]).filter((id) => {
      const state = this.processes.get(id);
      return Boolean(state && (state.status === 'running' || state.status === 'starting'));
    });
    await Promise.allSettled(runningIds.map((id) => this.stopService(id)));
  }

  private isActivePhpNts(): boolean {
    const php = this.binaryManager.getActiveBinary('php');
    if (!php) return false;
    return !fs.existsSync(path.join(php.dirPath, 'php8apache2_4.dll'));
  }

  private prepareSpawnSpec(id: ServiceId): {
    exePath: string;
    args: string[];
    cwd: string;
    env: Record<string, string>;
  } {
    const config = this.configManager.get();

    if (id === 'apache') {
      const apache = this.binaryManager.getActiveBinary('apache');
      if (!apache) throw new Error('Apache binary not found in binRoot/apache');
      const confPath = this.writeApacheConfig(apache.dirPath);
      return {
        exePath: apache.exePath,
        args: ['-f', confPath],
        cwd: apache.dirPath,
        env: {},
      };
    }

    if (id === 'nginx') {
      const nginx = this.binaryManager.getActiveBinary('nginx');
      if (!nginx) throw new Error('Nginx binary not found in binRoot/nginx');
      const confPath = this.writeNginxConfig(nginx.dirPath);
      return {
        exePath: nginx.exePath,
        args: ['-p', nginx.dirPath, '-c', confPath],
        cwd: nginx.dirPath,
        env: {},
      };
    }

    if (id === 'iisexpress') {
      const iis = this.binaryManager.getActiveBinary('iisexpress');
      if (!iis) throw new Error('IIS Express bulunamadı. PHP & Paketler -> Temel Araçlar üzerinden IIS Express kurun.');
      const port = config.ports.http;
      // Register http.sys URL ACL if port < 1024 so non-elevated IIS Express can bind port 80
      if (port < 1024) {
        try {
          const check = execFileSync('netsh', ['http', 'show', 'urlacl', `url=http://*:${port}/`], {
            windowsHide: true,
            encoding: 'utf8',
          });
          if (!check.includes(`http://*:${port}/`)) {
            throw new Error('missing urlacl');
          }
        } catch {
          try {
            execFileSync(
              'powershell.exe',
              [
                '-NoProfile',
                '-Command',
                `Start-Process -FilePath 'netsh' -ArgumentList 'http','add','urlacl','url=http://*:${port}/','user=Everyone' -Verb RunAs -Wait -WindowStyle Hidden`,
              ],
              { windowsHide: true }
            );
          } catch {
            // User declined UAC or netsh failed; IIS Express will report if port is restricted
          }
        }
      }
      const confPath = this.writeIisExpressConfig(iis.dirPath);
      return {
        exePath: iis.exePath,
        args: [`/config:${confPath}`, '/systray:false'],
        cwd: iis.dirPath,
        env: {},
      };
    }

    if (id === 'php-cgi') {
      const php = this.binaryManager.getActiveBinary('php');
      if (!php) throw new Error('PHP binary not found in binRoot/php');
      const phpCgiExe = path.join(php.dirPath, 'php-cgi.exe');
      if (!fs.existsSync(phpCgiExe)) {
        throw new Error(`php-cgi.exe not found in ${php.dirPath}`);
      }
      const phpIni = path.join(php.dirPath, 'php.ini');
      const args = ['-b', `127.0.0.1:${config.ports.phpCgi}`];
      if (fs.existsSync(phpIni)) {
        args.push('-c', phpIni);
      }
      return {
        exePath: phpCgiExe,
        args,
        cwd: php.dirPath,
        env: { PHP_FCGI_MAX_REQUESTS: '1000' },
      };
    }

    if (id === 'mysql') {
      const mysql = this.binaryManager.getActiveBinary('mysql');
      if (!mysql) throw new Error('MySQL binary not found in binRoot/mysql');
      const iniPath = this.writeMysqlConfig(mysql.dirPath, mysql.exePath, mysql.version);
      return {
        exePath: mysql.exePath,
        args: [`--defaults-file=${iniPath}`, '--console'],
        cwd: mysql.dirPath,
        env: {},
      };
    }

    if (id === 'postgresql') {
      const pg = this.binaryManager.getActiveBinary('postgresql');
      if (!pg) throw new Error('PostgreSQL binary not found in binRoot/postgresql');
      const pgBinDir = path.dirname(pg.exePath);
      const pgDataDir = path.join(config.dataRoot, 'postgresql');
      if (!fs.existsSync(pgDataDir)) {
        fs.mkdirSync(pgDataDir, { recursive: true });
      }
      if (!fs.existsSync(path.join(pgDataDir, 'PG_VERSION'))) {
        const initdbExe = path.join(pgBinDir, 'initdb.exe');
        if (fs.existsSync(initdbExe)) {
          this.logManager.add('postgresql', 'info', `Initializing PostgreSQL cluster in ${pgDataDir}...`);
          execFileSync(
            initdbExe,
            ['-D', pgDataDir, '-U', 'postgres', '--encoding=UTF8', '--locale=C', '-A', 'trust'],
            { cwd: pgBinDir, windowsHide: true, timeout: 60000 }
          );
        }
      }
      return {
        exePath: pg.exePath,
        args: ['-D', pgDataDir, '-p', String(config.ports.postgresql)],
        cwd: pgBinDir,
        env: {},
      };
    }

    if (id === 'mongodb') {
      const mongo = this.binaryManager.getActiveBinary('mongodb');
      if (!mongo) throw new Error('MongoDB binary not found in binRoot/mongodb');
      const mongoDataDir = path.join(config.dataRoot, 'mongodb');
      if (!fs.existsSync(mongoDataDir)) {
        fs.mkdirSync(mongoDataDir, { recursive: true });
      }
      return {
        exePath: mongo.exePath,
        args: ['--dbpath', mongoDataDir, '--port', String(config.ports.mongodb), '--bind_ip', '127.0.0.1'],
        cwd: path.dirname(mongo.exePath),
        env: {},
      };
    }

    if (id === 'redis') {
      const redis = this.binaryManager.getActiveBinary('redis');
      if (!redis) throw new Error('Redis binary not found in binRoot/redis');
      return {
        exePath: redis.exePath,
        args: ['--port', String(config.ports.redis)],
        cwd: redis.dirPath,
        env: {},
      };
    }

    if (id === 'memcached') {
      const memcached = this.binaryManager.getActiveBinary('memcached');
      if (!memcached) throw new Error('Memcached binary not found in binRoot/memcached');
      return {
        exePath: memcached.exePath,
        args: ['-p', String(config.ports.memcached)],
        cwd: memcached.dirPath,
        env: {},
      };
    }

    if (id === 'mailpit') {
      const mailpit = this.binaryManager.getActiveBinary('mailpit');
      if (!mailpit) throw new Error('Mailpit binary not found in binRoot/mailpit');
      return {
        exePath: mailpit.exePath,
        args: [
          '--smtp',
          `127.0.0.1:${config.ports.mailpitSmtp}`,
          '--listen',
          `127.0.0.1:${config.ports.mailpitUi}`,
        ],
        cwd: mailpit.dirPath,
        env: {},
      };
    }

    throw new Error(`Unsupported service: ${id}`);
  }

  private toPosix(p: string): string {
    return p.replace(/\\/g, '/');
  }

  private writeApacheConfig(apacheDir: string): string {
    const config = this.configManager.get();
    const srvRoot = this.toPosix(apacheDir);
    const docRoot = this.toPosix(config.wwwRoot);
    const logsDir = this.toPosix(path.join(config.etcRoot, 'logs'));
    const sitesGlob = this.toPosix(path.join(config.etcRoot, 'apache2', 'sites-enabled', '*.conf'));
    const confPath = path.join(config.etcRoot, 'apache2', 'httpd.localforge.conf');

    const php = this.binaryManager.getActiveBinary('php');
    const phpApacheDll = php ? path.join(php.dirPath, 'php8apache2_4.dll') : '';
    const hasTsPhp = Boolean(php && fs.existsSync(phpApacheDll));

    const phpBlock = hasTsPhp && php
      ? `LoadModule php_module "${this.toPosix(phpApacheDll)}"
PHPIniDir "${this.toPosix(php.dirPath)}"
<FilesMatch \\.php$>
    SetHandler application/x-httpd-php
</FilesMatch>`
      : `LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_fcgi_module modules/mod_proxy_fcgi.so
ProxyFCGIBackendType GENERIC
ProxyFCGISetEnvIf "reqenv('SCRIPT_FILENAME') =~ m|^(?:proxy:fcgi://[^/]+)?/+([A-Za-z]:/.*)$|" SCRIPT_FILENAME "$1"
<FilesMatch \\.php$>
    SetHandler "proxy:fcgi://127.0.0.1:${config.ports.phpCgi}/"
</FilesMatch>`;

    const sslCert = this.toPosix(path.join(config.etcRoot, 'ssl', 'localforge.crt'));
    const sslKey = this.toPosix(path.join(config.etcRoot, 'ssl', 'localforge.key'));
    const hasDefaultCert =
      config.sslEnabled && fs.existsSync(sslCert) && fs.existsSync(sslKey);

    const sslListen = hasDefaultCert
      ? `LoadModule ssl_module modules/mod_ssl.so
Listen ${config.ports.https}
<VirtualHost *:${config.ports.https}>
    DocumentRoot "${docRoot}"
    ServerName localhost
    ServerAlias 127.0.0.1
    SSLEngine on
    SSLCertificateFile "${sslCert}"
    SSLCertificateKeyFile "${sslKey}"
    <Directory "${docRoot}">
        Options Indexes FollowSymLinks Includes ExecCGI
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>`
      : '';

    const content = `# Generated by LocalForge
Define SRVROOT "${srvRoot}"
ServerRoot "\${SRVROOT}"
PidFile "${this.toPosix(path.join(config.etcRoot, 'tmp', 'httpd.pid'))}"
Listen ${config.ports.http}

LoadModule access_compat_module modules/mod_access_compat.so
LoadModule alias_module modules/mod_alias.so
LoadModule authz_core_module modules/mod_authz_core.so
LoadModule authz_host_module modules/mod_authz_host.so
LoadModule autoindex_module modules/mod_autoindex.so
LoadModule dir_module modules/mod_dir.so
LoadModule env_module modules/mod_env.so
LoadModule headers_module modules/mod_headers.so
LoadModule log_config_module modules/mod_log_config.so
LoadModule mime_module modules/mod_mime.so
LoadModule rewrite_module modules/mod_rewrite.so
LoadModule setenvif_module modules/mod_setenvif.so

ServerAdmin admin@localhost
ServerName localhost:${config.ports.http}
DocumentRoot "${docRoot}"

<Directory />
    AllowOverride none
    Require all denied
</Directory>

<Directory "${docRoot}">
    Options Indexes FollowSymLinks Includes ExecCGI
    AllowOverride All
    Require all granted
</Directory>

DirectoryIndex index.php index.html index.htm
TypesConfig conf/mime.types
ErrorLog "${logsDir}/apache_error.log"
CustomLog "${logsDir}/apache_access.log" common
LogLevel warn

${phpBlock}

${sslListen}

${
  fs.existsSync(path.join(config.binRoot, 'phpmyadmin', 'index.php')) ||
  fs.existsSync(path.join(config.binRoot, 'phpmyadmin', 'public', 'index.php'))
    ? `Alias /phpmyadmin "${this.toPosix(path.join(config.binRoot, 'phpmyadmin'))}"
<Directory "${this.toPosix(path.join(config.binRoot, 'phpmyadmin'))}">
    Options Indexes FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>`
    : ''
}

${
  fs.existsSync(path.join(config.binRoot, 'adminer', 'index.php'))
    ? `Alias /adminer "${this.toPosix(path.join(config.binRoot, 'adminer'))}"
<Directory "${this.toPosix(path.join(config.binRoot, 'adminer'))}">
    Options Indexes FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>`
    : ''
}

<VirtualHost *:${config.ports.http}>
    DocumentRoot "${docRoot}"
    ServerName localhost
    ServerAlias 127.0.0.1
    <Directory "${docRoot}">
        Options Indexes FollowSymLinks Includes ExecCGI
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>

IncludeOptional "${sitesGlob}"
`;

    fs.writeFileSync(confPath, content, 'utf8');
    return confPath;
  }

  private writeNginxConfig(nginxDir: string): string {
    const config = this.configManager.get();
    const docRoot = this.toPosix(config.wwwRoot);
    const logsDir = this.toPosix(path.join(config.etcRoot, 'logs'));
    const sitesGlob = this.toPosix(path.join(config.etcRoot, 'nginx', 'sites-enabled', '*.conf'));
    const mimeTypes = this.toPosix(path.join(nginxDir, 'conf', 'mime.types'));
    const confPath = path.join(config.etcRoot, 'nginx', 'nginx.localforge.conf');

    const srcFastcgiParams = path.join(nginxDir, 'conf', 'fastcgi_params');
    const dstFastcgiParams = path.join(config.etcRoot, 'nginx', 'fastcgi_params');
    if (fs.existsSync(srcFastcgiParams)) {
      fs.copyFileSync(srcFastcgiParams, dstFastcgiParams);
    }

    const sslCert = this.toPosix(path.join(config.etcRoot, 'ssl', 'localforge.crt'));
    const sslKey = this.toPosix(path.join(config.etcRoot, 'ssl', 'localforge.key'));
    const hasDefaultCert =
      config.sslEnabled && fs.existsSync(sslCert) && fs.existsSync(sslKey);

    const pmaNginxBlock =
      fs.existsSync(path.join(config.binRoot, 'phpmyadmin', 'index.php')) ||
      fs.existsSync(path.join(config.binRoot, 'phpmyadmin', 'public', 'index.php'))
        ? `        location ^~ /phpmyadmin {
            root "${this.toPosix(config.binRoot)}";
            index index.php index.html;
            try_files $uri $uri/ /phpmyadmin/index.php?$query_string;
            location ~ \\.php$ {
                fastcgi_pass 127.0.0.1:${config.ports.phpCgi};
                fastcgi_index index.php;
                fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
                include "${this.toPosix(path.join(nginxDir, 'conf', 'fastcgi_params'))}";
            }
        }`
        : '';

    const nginxHttpsServer = hasDefaultCert
      ? `
    server {
        listen ${config.ports.https} ssl;
        server_name localhost 127.0.0.1;
        ssl_certificate "${sslCert}";
        ssl_certificate_key "${sslKey}";
        ssl_protocols TLSv1.2 TLSv1.3;
        root "${docRoot}";
        index index.php index.html index.htm;

        location / {
            try_files $uri $uri/ /index.php?$query_string;
        }

${pmaNginxBlock}

        location ~ \\.php$ {
            fastcgi_pass 127.0.0.1:${config.ports.phpCgi};
            fastcgi_index index.php;
            fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
            include "${this.toPosix(path.join(nginxDir, 'conf', 'fastcgi_params'))}";
        }
    }`
      : '';

    const content = `# Generated by LocalForge
worker_processes 1;
pid "${this.toPosix(path.join(config.etcRoot, 'tmp', 'nginx.pid'))}";
error_log "${logsDir}/nginx_error.log";

events {
    worker_connections 1024;
}

http {
    include "${mimeTypes}";
    default_type application/octet-stream;
    access_log "${logsDir}/nginx_access.log";
    sendfile on;
    keepalive_timeout 65;
    client_max_body_size 128M;

    server {
        listen ${config.ports.http};
        server_name localhost 127.0.0.1;
        root "${docRoot}";
        index index.php index.html index.htm;

        location / {
            try_files $uri $uri/ /index.php?$query_string;
        }

${pmaNginxBlock}

        location ~ \\.php$ {
            fastcgi_pass 127.0.0.1:${config.ports.phpCgi};
            fastcgi_index index.php;
            fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
            include "${this.toPosix(path.join(nginxDir, 'conf', 'fastcgi_params'))}";
        }
    }
${nginxHttpsServer}

    include "${sitesGlob}";
}
`;
    fs.writeFileSync(confPath, content, 'utf8');
    return confPath;
  }

  private writeIisExpressConfig(iisDir: string): string {
    const config = this.configManager.get();
    const iisEtcDir = path.join(config.etcRoot, 'iisexpress');
    if (!fs.existsSync(iisEtcDir)) {
      fs.mkdirSync(iisEtcDir, { recursive: true });
    }
    const confPath = path.join(iisEtcDir, 'applicationhost.config');

    const templateCandidates = [
      path.join(iisDir, 'AppServer', 'applicationhost.config'),
      path.join(iisDir, 'config', 'templates', 'PersonalWebServer', 'applicationhost.config'),
    ];
    const baseTemplate = templateCandidates.find((p) => fs.existsSync(p));
    if (!baseTemplate) {
      throw new Error(`IIS Express applicationhost.config şablonu bulunamadı (${iisDir}).`);
    }

    let xml = fs.readFileSync(baseTemplate, 'utf8');
    const escapeXml = (v: string) =>
      v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const suffix = config.domainSuffix.startsWith('.') ? config.domainSuffix : `.${config.domainSuffix}`;
    const siteEntries: string[] = [
      `      <site name="LamasCanyonLocalhost" id="1" serverAutoStart="true">
        <application path="/" applicationPool="Clr4IntegratedAppPool">
          <virtualDirectory path="/" physicalPath="${escapeXml(config.wwwRoot)}" />
        </application>
        <bindings>
          <binding protocol="http" bindingInformation="*:${config.ports.http}:localhost" />
          <binding protocol="http" bindingInformation="*:${config.ports.http}:127.0.0.1" />
        </bindings>
      </site>`,
    ];

    if (fs.existsSync(config.wwwRoot)) {
      let siteId = 2;
      for (const entry of fs.readdirSync(config.wwwRoot, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const projPath = path.join(config.wwwRoot, entry.name);
        const domain = `${entry.name}${suffix}`;
        siteEntries.push(
          `      <site name="${escapeXml(entry.name)}" id="${siteId++}" serverAutoStart="true">
        <application path="/" applicationPool="Clr4IntegratedAppPool">
          <virtualDirectory path="/" physicalPath="${escapeXml(projPath)}" />
        </application>
        <bindings>
          <binding protocol="http" bindingInformation="*:${config.ports.http}:${escapeXml(domain)}" />
        </bindings>
      </site>`
        );
      }
    }

    const newSitesBlock = `<sites>\n${siteEntries.join('\n')}\n      <siteDefaults>\n        <logFile logFormat="W3C" directory="${escapeXml(path.join(config.etcRoot, 'logs'))}" />\n        <traceFailedRequestsLogging directory="${escapeXml(path.join(config.etcRoot, 'logs'))}" />\n      </siteDefaults>\n      <applicationDefaults applicationPool="Clr4IntegratedAppPool" />\n      <virtualDirectoryDefaults allowSubDirConfig="true" />\n    </sites>`;

    xml = xml.replace(/<sites>[\s\S]*?<\/sites>/i, newSitesBlock);
    xml = xml.replace(/<directoryBrowse\s+enabled="false"\s*\/>/i, '<directoryBrowse enabled="true" />');
    fs.writeFileSync(confPath, xml, 'utf8');

    const defaultAspx = path.join(config.wwwRoot, 'Default.aspx');
    const isOldLamasAspx =
      fs.existsSync(defaultAspx) &&
      (() => {
        const raw = fs.readFileSync(defaultAspx, 'utf8');
        return (
          raw.includes('LamasCanyon — IIS Express (.NET / ASPX) Hazır') &&
          (!raw.includes('ResponseEncoding="utf-8"') || raw.includes('CodePage="65001"'))
        );
      })();
    if (!fs.existsSync(defaultAspx) || isOldLamasAspx) {
      const aspxWelcome = `\uFEFF<%@ Page Language="C#" ResponseEncoding="utf-8" %>
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LamasCanyon — IIS Express (.NET / ASPX) Hazır</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{min-height:100vh;font-family:'Segoe UI Variable','Segoe UI',system-ui,sans-serif;background:radial-gradient(circle at top right,#16304d,#0b1522 65%);color:#e6edf5;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{width:100%;max-width:660px;background:rgba(17,28,43,.92);border:1px solid #263c56;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,.45)}
    .badge{display:inline-flex;align-items:center;gap:8px;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.35);color:#fde047;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;margin-bottom:14px}
    h1{font-size:25px;font-weight:800;color:#ebd47a;margin-bottom:8px}
    p.sub{color:#a7bad0;font-size:14px;line-height:1.55;margin-bottom:18px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
    .box{background:#0d1624;border:1px solid #22354c;border-radius:10px;padding:12px 14px}
    .label{font-size:11px;color:#7e97b4;text-transform:uppercase}
    .val{font-family:Consolas,monospace;font-size:13px;color:#e2ebf5;margin-top:4px;word-break:break-all}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Windows IIS Express · ASP.NET (.aspx)</div>
    <h1>LamasCanyon</h1>
    <p class="sub">Windows IIS Express ve ASP.NET (.aspx) çalışma ortamı başarıyla çalışıyor.</p>
    <div class="grid">
      <div class="box"><div class="label">.NET CLR</div><div class="val"><%= Environment.Version %></div></div>
      <div class="box"><div class="label">Sunucu</div><div class="val"><%= Request.ServerVariables["SERVER_SOFTWARE"] %></div></div>
      <div class="box"><div class="label">Zaman</div><div class="val"><%= DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") %></div></div>
    </div>
  </div>
</body>
</html>
`;
      try {
        fs.writeFileSync(defaultAspx, aspxWelcome, 'utf8');
      } catch {
        // ignore if wwwRoot is read-only
      }
    }

    return confPath;
  }

  private resolveMysqlDataDir(dataRoot: string, version: string): string {
    const parts = version.split('.');
    const majorMinor = parts.length >= 2 ? `${parts[0]}.${parts[1]}` : version;
    const major = parts[0] || '';

    const candidates = [
      path.join(dataRoot, `mysql-${majorMinor}`),
      path.join(dataRoot, `mysql-${major}`),
      path.join(dataRoot, 'mysql'),
      dataRoot,
    ];

    for (const c of candidates) {
      if (fs.existsSync(path.join(c, 'ibdata1'))) {
        return c;
      }
    }

    return majorMinor ? path.join(dataRoot, `mysql-${majorMinor}`) : path.join(dataRoot, 'mysql');
  }

  private writeMysqlConfig(mysqlDir: string, mysqlExe: string, version: string): string {
    const config = this.configManager.get();
    const dataDir = this.resolveMysqlDataDir(config.dataRoot, version);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    if (!fs.existsSync(path.join(dataDir, 'ibdata1'))) {
      this.logManager.add('mysql', 'info', `Initializing new MySQL/MariaDB data directory at ${dataDir}...`);
      const mariadbInstallDb = path.join(mysqlDir, 'bin', 'mariadb-install-db.exe');
      const mysqlInstallDb = path.join(mysqlDir, 'bin', 'mysql_install_db.exe');
      if (fs.existsSync(mariadbInstallDb)) {
        execFileSync(mariadbInstallDb, [`--datadir=${dataDir}`], { cwd: mysqlDir, windowsHide: true });
      } else if (fs.existsSync(mysqlInstallDb)) {
        execFileSync(mysqlInstallDb, [`--datadir=${dataDir}`], { cwd: mysqlDir, windowsHide: true });
      } else {
        execFileSync(
          mysqlExe,
          ['--initialize-insecure', `--basedir=${mysqlDir}`, `--datadir=${dataDir}`],
          { cwd: mysqlDir, windowsHide: true }
        );
      }
    }

    const iniPath = path.join(config.etcRoot, 'mysql', 'my.localforge.ini');
    const content = `[mysqld]
port=${config.ports.mysql}
basedir=${this.toPosix(mysqlDir)}
datadir=${this.toPosix(dataDir)}
log-error=${this.toPosix(path.join(config.etcRoot, 'logs', 'mysql_error.log'))}
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
performance_schema=OFF
innodb_buffer_pool_size=64M
table_open_cache=128
`;
    fs.writeFileSync(iniPath, content, 'utf8');
    return iniPath;
  }
}
