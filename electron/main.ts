import { app, BrowserWindow, clipboard, desktopCapturer, dialog, ipcMain, Menu, nativeImage, nativeTheme, Notification, screen, shell, Tray } from 'electron';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AppConfig,
  PhpIniSettings,
  QuickAppRequest,
  ServiceId,
  SystemProcessStat,
  SystemResourceReport,
  ToolPackageOption,
} from '../shared/types';
import { BinaryManager } from './managers/BinaryManager';
import { ConfigManager } from './managers/ConfigManager';
import { DatabaseManager } from './managers/DatabaseManager';
import { LogManager } from './managers/LogManager';
import { PhpIniManager } from './managers/PhpIniManager';
import { QuickAppManager } from './managers/QuickAppManager';
import { ServiceManager } from './managers/ServiceManager';
import { SslManager } from './managers/SslManager';
import { TerminalManager } from './managers/TerminalManager';
import { TunnelManager } from './managers/TunnelManager';
import { VhostManager } from './managers/VhostManager';
import { PackageManager } from './managers/PackageManager';
import { UpdateManager } from './managers/UpdateManager';
import { BackupManager } from './managers/BackupManager';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let savedNormalBounds: Electron.Rectangle | null = null;
const replicaWindows = new Set<BrowserWindow>();
const nativeReplicaProcs = new Set<ChildProcess>();

function getNativeReplicaExePath(): string | null {
  const candidates = [
    path.join(process.resourcesPath || '', 'LamasCanyonReplica.exe'),
    getAssetPath('LamasCanyonReplica.exe'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

const baseDataDir = path.join(app.getPath('appData'), 'LamasCanyon');
const logManager = new LogManager();
const configManager = new ConfigManager(baseDataDir);
const binaryManager = new BinaryManager(configManager);
const sslManager = new SslManager(configManager, binaryManager, logManager);
const serviceManager = new ServiceManager(configManager, binaryManager, logManager, sslManager);
const vhostManager = new VhostManager(configManager, sslManager, logManager);
const phpIniManager = new PhpIniManager(binaryManager);
const databaseManager = new DatabaseManager(configManager, binaryManager);
const quickAppManager = new QuickAppManager(
  configManager,
  binaryManager,
  databaseManager,
  vhostManager,
  logManager
);
const terminalManager = new TerminalManager(configManager, binaryManager);
const tunnelManager = new TunnelManager(binaryManager, logManager);
const packageManager = new PackageManager(configManager, binaryManager, logManager);
const updateManager = new UpdateManager(logManager);
const backupManager = new BackupManager(configManager, databaseManager, logManager);

function getAssetPath(filename: string): string {
  const candidate = path.join(__dirname, '..', '..', 'build', filename);
  return candidate;
}

type TrayDotColor = 'green' | 'yellow' | 'red';

const trayIconCache = new Map<TrayDotColor, Electron.NativeImage>();
let lastTrayDot: TrayDotColor | null = null;
let lastTrayTooltip = '';

// Keep Chromium / V8 memory footprint lean (no separate GPU process, small cache)
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('disk-cache-size', '10485760');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=192');

function createTrayIcon(dot: TrayDotColor = 'red') {
  const cached = trayIconCache.get(dot);
  if (cached) return cached;
  const trayPath = getAssetPath('tray-icon.png');
  let baseImg: Electron.NativeImage;
  if (fs.existsSync(trayPath)) {
    const img = nativeImage.createFromPath(trayPath);
    baseImg = !img.isEmpty() ? img.resize({ width: 32, height: 32 }) : nativeImage.createEmpty();
  } else {
    baseImg = nativeImage.createEmpty();
  }

  if (baseImg.isEmpty()) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#0ea5e9"/>
      <path d="M9 10h14v4H9zm2 6h10v4H11zm-2 6h14v3H9z" fill="#0f172a"/>
    </svg>`;
    baseImg = nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
  }

  const size = baseImg.getSize();
  const buf = Buffer.from(baseImg.toBitmap());
  const dotColors: Record<TrayDotColor, [number, number, number]> = {
    green: [16, 185, 129],
    yellow: [245, 158, 11],
    red: [239, 68, 68],
  };
  const [r, g, b] = dotColors[dot];
  const cx = size.width - 7;
  const cy = size.height - 7;
  const outerR = 6;
  const innerR = 4.5;

  for (let y = 0; y < size.height; y++) {
    for (let x = 0; x < size.width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= outerR) {
        const idx = (y * size.width + x) * 4;
        if (dist <= innerR) {
          buf[idx] = b;
          buf[idx + 1] = g;
          buf[idx + 2] = r;
          buf[idx + 3] = 255;
        } else {
          // Dark border around dot for crisp contrast
          buf[idx] = 15;
          buf[idx + 1] = 23;
          buf[idx + 2] = 42;
          buf[idx + 3] = 255;
        }
      }
    }
  }

  const iconImg = nativeImage.createFromBitmap(buf, size);
  trayIconCache.set(dot, iconImg);
  return iconImg;
}

function createWindow(): void {
  const iconPath = getAssetPath('icon.ico');
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d1624' : '#f4f6f8',
    title: 'LamasCanyon — Akdeniz Localhost Stüdyosu',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!configManager.get().startMinimized) {
      mainWindow?.show();
    } else if (Notification.isSupported()) {
      const notif = new Notification({
        title: 'LamasCanyon Arka Planda Çalışıyor',
        body: 'Sistem tepsisi simgesine tıklayarak pencereyi açabilirsiniz.',
      });
      notif.on('click', () => {
        mainWindow?.show();
        mainWindow?.focus();
      });
      notif.show();
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  if (!app.isPackaged) {
    mainWindow.loadURL(devUrl).catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'));
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false);
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting && configManager.get().minimizeToTray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray(): void {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('LamasCanyon — Akdeniz Localhost Stüdyosu');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'LamasCanyon Penceresini Aç',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Tüm Servisleri Başlat',
      click: () => {
        void serviceManager.startAll();
      },
    },
    {
      label: 'Tüm Servisleri Durdur',
      click: () => {
        void serviceManager.stopAll();
      },
    },
    { type: 'separator' },
    {
      label: 'WWW Klasörünü Aç',
      click: () => {
        void shell.openPath(configManager.get().wwwRoot);
      },
    },
    {
      label: 'Terminal Aç',
      click: () => {
        terminalManager.openExternalTerminal();
      },
    },
    { type: 'separator' },
    {
      label: 'Çıkış',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('config:get', () => configManager.get());
  ipcMain.handle('config:update', (_e, patch: Partial<AppConfig>) => {
    const updated = configManager.update(patch);
    if (typeof patch.runAtStartup === 'boolean' && app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: updated.runAtStartup });
    }
    return updated;
  });
  ipcMain.handle('config:resetAll', async () => {
    await serviceManager.stopAll();
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: false });
    }
    configManager.resetToDefaults();
    binaryManager.scanAll();
    return configManager.get();
  });
  ipcMain.handle('config:pickDirectory', async (_e, title: string) => {
    const res = await dialog.showOpenDialog({
      title,
      properties: ['openDirectory'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });
  ipcMain.handle('config:pickZipFile', async (_e, title: string) => {
    const res = await dialog.showOpenDialog({
      title,
      filters: [{ name: 'ZIP Archives', extensions: ['zip'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });
  ipcMain.handle('config:listConfigFiles', () => {
    const cfg = configManager.get();
    const phpIni = phpIniManager.getPhpIniPath();
    const candidates = [
      { label: 'Apache (httpd.localforge.conf)', path: path.join(cfg.etcRoot, 'apache2', 'httpd.localforge.conf') },
      { label: 'Nginx (nginx.localforge.conf)', path: path.join(cfg.etcRoot, 'nginx', 'nginx.localforge.conf') },
      { label: 'MySQL (my.localforge.ini)', path: path.join(cfg.etcRoot, 'mysql', 'my.localforge.ini') },
      ...(phpIni ? [{ label: 'PHP (php.ini)', path: phpIni }] : []),
      { label: 'Windows Hosts', path: 'C:\\Windows\\System32\\drivers\\etc\\hosts' },
    ];
    return candidates.filter((c) => fs.existsSync(c.path));
  });
  ipcMain.handle('config:readTextFile', (_e, filePath: string) => {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  });
  ipcMain.handle('config:writeTextFile', (_e, filePath: string, content: string) => {
    fs.writeFileSync(filePath, content, 'utf8');
  });
  ipcMain.handle('network:getLanIp', () => {
    const nets = os.networkInterfaces();
    for (const ifaces of Object.values(nets)) {
      for (const iface of ifaces ?? []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    return '127.0.0.1';
  });

  ipcMain.handle('system:getResourceStats', async (): Promise<SystemResourceReport> => {
    const metrics = app.getAppMetrics();
    const processes: SystemProcessStat[] = [];

    for (const m of metrics) {
      // Use privateBytes (actual unshared RAM per process) instead of workingSetSize
      const rawKb = m.memory?.privateBytes ?? m.memory?.workingSetSize ?? 0;
      const memMb = Math.round((rawKb / 1024) * 10) / 10;
      const cpuPct = Math.round((m.cpu?.percentCPUUsage ?? 0) * 10) / 10;
      processes.push({
        pid: m.pid,
        name: `LamasCanyon (${m.type})`,
        category: 'app',
        role: m.name || m.type,
        memoryMb: memMb,
        cpuSeconds: Math.round((m.cpu?.cumulativeCPUUsage ?? 0) * 10) / 10,
        cpuPercent: cpuPct,
      });
    }

    const statuses = await serviceManager.getStatuses();
    const pidToService = new Map<number, { id: ServiceId; name: string }>();
    for (const s of statuses) {
      if (s.status === 'running' && s.pid) {
        pidToService.set(s.pid, { id: s.id, name: s.name });
      }
    }

    const managedPids = [...pidToService.keys()];
    let serviceRows: string[] = [];
    if (managedPids.length > 0) {
      const pidList = managedPids.join(',');
      const psScript = `
        $roots = @(${pidList});
        $allPids = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
          Where-Object { $roots -contains $_.ProcessId -or $roots -contains $_.ParentProcessId } |
          Select-Object -ExpandProperty ProcessId;
        if ($allPids) {
          Get-Process -Id $allPids -ErrorAction SilentlyContinue | ForEach-Object {
            $mem = [math]::Round($_.PrivateMemorySize64 / 1MB, 1);
            $cpu = if ($_.CPU) { [math]::Round($_.CPU, 1) } else { 0 };
            "$($_.Id)|$($_.ProcessName)|$mem|$cpu"
          }
        }
      `.trim();

      serviceRows = await new Promise<string[]>((resolve) => {
        execFile('powershell.exe', ['-NoProfile', '-Command', psScript], { windowsHide: true, timeout: 4000 }, (err, stdout) => {
          if (err || !stdout) return resolve([]);
          resolve(
            stdout
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean)
          );
        });
      });
    }

    const procNameToServiceId: Record<string, ServiceId | 'ngrok'> = {
      httpd: 'apache',
      nginx: 'nginx',
      'php-cgi': 'php-cgi',
      mysqld: 'mysql',
      postgres: 'postgresql',
      mongod: 'mongodb',
      'redis-server': 'redis',
      memcached: 'memcached',
      mailpit: 'mailpit',
      ngrok: 'ngrok',
    };

    for (const line of serviceRows) {
      const [pidStr, procName, memStr, cpuStr] = line.split('|');
      const pid = Number(pidStr);
      if (!pid || Number.isNaN(pid)) continue;
      const matchedSvc = pidToService.get(pid);
      const inferredId = matchedSvc?.id ?? procNameToServiceId[procName];
      processes.push({
        pid,
        name: procName,
        category: 'service',
        serviceId: inferredId,
        role: matchedSvc?.name ?? `${procName}.exe`,
        memoryMb: Number(memStr) || 0,
        cpuSeconds: Number(cpuStr) || 0,
        cpuPercent: 0,
      });
    }

    const totalMemMb = Math.round(os.totalmem() / 1024 / 1024);
    const freeMemMb = Math.round(os.freemem() / 1024 / 1024);
    const usedMemMb = Math.max(0, totalMemMb - freeMemMb);
    const appTotalMemMb = Math.round(processes.reduce((sum, p) => sum + p.memoryMb, 0) * 10) / 10;
    const appTotalCpuPercent = Math.round(processes.reduce((sum, p) => sum + p.cpuPercent, 0) * 10) / 10;
    const cpus = os.cpus();

    return {
      timestamp: Date.now(),
      system: {
        totalMemMb,
        freeMemMb,
        usedMemMb,
        cpuCount: cpus.length,
        cpuModel: cpus[0]?.model?.trim() ?? 'CPU',
        uptimeSec: Math.round(os.uptime()),
      },
      appTotalMemMb,
      appTotalCpuPercent,
      processes: processes.sort((a, b) => b.memoryMb - a.memoryMb),
    };
  });

  ipcMain.handle('binaries:scanAll', () => binaryManager.scanAll());

  ipcMain.handle('services:getStatuses', () => serviceManager.getStatuses());
  ipcMain.handle('services:start', (_e, id: ServiceId) => serviceManager.startService(id));
  ipcMain.handle('services:stop', (_e, id: ServiceId) => serviceManager.stopService(id));
  ipcMain.handle('services:restart', (_e, id: ServiceId) => serviceManager.restartService(id));
  ipcMain.handle('services:startAll', () => serviceManager.startAll());
  ipcMain.handle('services:stopAll', () => serviceManager.stopAll());
  ipcMain.handle('services:killPortOwner', (_e, pid: number) => serviceManager.killPortOwner(pid));

  ipcMain.handle('vhosts:list', () => vhostManager.listSites());
  ipcMain.handle('vhosts:syncAll', async (_e, updateHosts = true) => {
    const sites = await vhostManager.syncAll(updateHosts);
    const cfg = configManager.get();
    const statuses = await serviceManager.getStatuses();
    const activeWeb = statuses.find((s) => s.id === cfg.webServer);
    if (activeWeb?.status === 'running') {
      await serviceManager.restartService(cfg.webServer);
    }
    return sites;
  });
  ipcMain.handle('vhosts:readEnv', (_e, rootPath: string) => vhostManager.readSiteEnv(rootPath));
  ipcMain.handle('vhosts:writeEnv', (_e, rootPath: string, content: string) =>
    vhostManager.writeSiteEnv(rootPath, content)
  );
  ipcMain.handle('vhosts:deleteProject', async (_e, siteName: string) => {
    const cfg = configManager.get();
    const safeName = path.basename(siteName || '');
    if (!safeName || safeName === '.' || safeName === '..') {
      throw new Error('Geçersiz proje adı.');
    }
    const resolvedRoot = path.resolve(cfg.wwwRoot);
    const targetDir = path.resolve(resolvedRoot, safeName);
    if (!targetDir.startsWith(resolvedRoot + path.sep)) {
      throw new Error('Geçersiz proje yolu.');
    }

    const dbCandidates = new Set<string>([safeName.replace(/[^a-zA-Z0-9_]/g, '_')]);
    try {
      const env = vhostManager.readSiteEnv(targetDir);
      if (env.exists) {
        const match = env.content.match(/^\s*DB_DATABASE\s*=\s*["']?([^\r\n"']+)["']?/m);
        if (match?.[1]?.trim()) {
          dbCandidates.add(match[1].trim());
        }
      }
    } catch {
      // ignore .env read errors
    }

    const statuses = await serviceManager.getStatuses();
    const mysqlRunning = statuses.find((s) => s.id === 'mysql')?.status === 'running';
    if (mysqlRunning) {
      for (const dbName of dbCandidates) {
        if (!dbName) continue;
        try {
          await databaseManager.dropDatabase(dbName);
        } catch {
          // ignore if system db or already absent
        }
      }
    }

    await serviceManager.stopAll();

    if (fs.existsSync(targetDir)) {
      await fs.promises.rm(targetDir, { recursive: true, force: true });
    }

    return vhostManager.syncAll(true);
  });

  ipcMain.handle('ssl:trustRootCA', () => sslManager.trustRootCA());

  ipcMain.handle('php:getExtensions', () => phpIniManager.getExtensions());
  ipcMain.handle('php:toggleExtension', (_e, name: string, enable: boolean) =>
    phpIniManager.toggleExtension(name, enable)
  );
  ipcMain.handle('php:getSettings', () => phpIniManager.getSettings());
  ipcMain.handle('php:updateSettings', (_e, settings: PhpIniSettings) =>
    phpIniManager.updateSettings(settings)
  );
  ipcMain.handle('php:openIni', async () => {
    const ini = phpIniManager.getPhpIniPath();
    if (ini) await shell.openPath(ini);
  });
  ipcMain.handle('php:getXdebugStatus', () => phpIniManager.getXdebugStatus());
  ipcMain.handle('php:toggleXdebug', (_e, enable: boolean) => phpIniManager.toggleXdebug(enable));

  ipcMain.handle('db:listDatabases', () => databaseManager.listDatabases());
  ipcMain.handle('db:createDatabase', (_e, name: string) => databaseManager.createDatabase(name));
  ipcMain.handle('db:dropDatabase', (_e, name: string) => databaseManager.dropDatabase(name));
  ipcMain.handle('db:runQuery', (_e, sql: string, db?: string) => databaseManager.runQuery(sql, db));
  ipcMain.handle('db:openHeidiSql', () => databaseManager.openHeidiSql());
  ipcMain.handle('db:exportDatabase', async (_e, name: string) => {
    const res = await dialog.showSaveDialog({
      title: `${name} Veritabanını Dışa Aktar`,
      defaultPath: `${name}.sql`,
      filters: [{ name: 'SQL Files', extensions: ['sql'] }],
    });
    if (res.canceled || !res.filePath) return null;
    await databaseManager.exportDatabase(name, res.filePath);
    return res.filePath;
  });
  ipcMain.handle('db:importDatabase', async (_e, name: string) => {
    const res = await dialog.showOpenDialog({
      title: `${name} Veritabanına SQL İçe Aktar`,
      filters: [{ name: 'SQL Files', extensions: ['sql'] }],
      properties: ['openFile'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    await databaseManager.importDatabase(name, res.filePaths[0]);
    return res.filePaths[0];
  });

  ipcMain.handle('quickapp:create', async (_e, req: QuickAppRequest) => {
    const result = await quickAppManager.createApp(req);
    const cfg = configManager.get();
    if (cfg.autoVhost) {
      const statuses = await serviceManager.getStatuses();
      const activeWeb = statuses.find((s) => s.id === cfg.webServer);
      if (activeWeb?.status === 'running') {
        await serviceManager.restartService(cfg.webServer);
      }
    }
    return result;
  });

  ipcMain.handle('terminal:openExternal', (_e, cwd?: string) =>
    terminalManager.openExternalTerminal(cwd)
  );
  ipcMain.handle('terminal:runCommand', (_e, command: string, cwd?: string) =>
    terminalManager.runCommand(command, cwd)
  );
  ipcMain.handle('terminal:getPathSegments', () => terminalManager.getDynamicPathSegments());
  ipcMain.handle('terminal:isInUserPath', () => terminalManager.isInUserPath());
  ipcMain.handle('terminal:addToUserPath', () => terminalManager.addToUserPath());
  ipcMain.handle('terminal:removeFromUserPath', () => terminalManager.removeFromUserPath());

  ipcMain.handle('tunnel:getStatus', () => tunnelManager.getStatus());
  ipcMain.handle('tunnel:start', (_e, port: number, domain: string) =>
    tunnelManager.start(port, domain)
  );
  ipcMain.handle('tunnel:stop', () => tunnelManager.stop());
  ipcMain.handle('tunnel:setAuthtoken', (_e, token: string) => tunnelManager.setAuthtoken(token));

  ipcMain.handle('logs:getAll', () => logManager.getAll());
  ipcMain.handle('logs:clear', () => logManager.clear());
  ipcMain.handle('logs:listFiles', () => logManager.listLogFiles(configManager.get().etcRoot));
  ipcMain.handle('logs:readFileTail', (_e, filePath: string) => logManager.readFileTail(filePath));

  ipcMain.handle('mailpit:getMessages', async () => {
    const { ports } = configManager.get();
    try {
      const res = await fetch(`http://127.0.0.1:${ports.mailpitUi}/api/v1/messages`);
      if (!res.ok) return [];
      const data = (await res.json()) as { messages?: unknown[] };
      return data.messages ?? [];
    } catch {
      return [];
    }
  });

  ipcMain.handle('packages:listPhpReleases', () => packageManager.listAvailablePhpReleases());
  ipcMain.handle('packages:installPhp', (_e, url: string) => packageManager.installPhpFromUrl(url));
  ipcMain.handle('packages:isPhpMyAdminInstalled', () => packageManager.isPhpMyAdminInstalled());
  ipcMain.handle('packages:installPhpMyAdmin', (_e, version: '5' | '6' = '5') =>
    packageManager.installPhpMyAdmin(version)
  );
  ipcMain.handle('packages:listToolPackages', () => packageManager.listToolPackages());
  ipcMain.handle('packages:installToolPackage', (_e, id: ToolPackageOption['id']) =>
    packageManager.installToolPackage(id)
  );
  ipcMain.handle('packages:isDefaultStackInstalled', () =>
    packageManager.isDefaultStackInstalled()
  );
  ipcMain.handle('packages:installDefaultStack', async () => {
    await packageManager.installDefaultStack((step, percent) => {
      mainWindow?.webContents.send('packages:stackProgress', { step, percent });
    });
  });
  ipcMain.handle(
    'packages:importLocalRuntime',
    (
      _e,
      category: 'php' | 'apache' | 'nginx' | 'mysql' | 'nodejs' | 'python' | 'redis',
      sourcePath: string
    ) => packageManager.importLocalRuntime(category, sourcePath)
  );
  ipcMain.handle('updates:check', () => updateManager.checkForUpdates(false));
  ipcMain.handle('updates:getAnnouncement', () => updateManager.fetchAnnouncement());

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });
  ipcMain.handle('window:maximizeToggle', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    return mainWindow.isMaximized();
  });
  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });
  ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false);
  ipcMain.handle('window:setMiniMode', (_e, mini: boolean) => {
    if (!mainWindow) return;
    if (mini) {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      savedNormalBounds = mainWindow.getBounds();
      mainWindow.setMinimumSize(480, 280);
      mainWindow.setSize(520, 320, true);
    } else {
      mainWindow.setMinimumSize(960, 640);
      if (savedNormalBounds) {
        mainWindow.setBounds(savedNormalBounds, true);
      } else {
        mainWindow.setSize(1240, 820, true);
      }
    }
  });

  ipcMain.handle('replica:listSources', async () => {
    const sources = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: false,
    });
    return sources
      .filter((s) => s.name && !s.name.startsWith('LamasCanyon Replica'))
      .map((s) => ({
        id: s.id,
        name: s.name,
        thumbnailDataUrl: s.thumbnail.toDataURL(),
        isScreen: s.id.startsWith('screen:'),
      }));
  });

  ipcMain.handle('replica:open', (_e, opts: { sourceId: string; title: string; width?: number; height?: number; opacity?: number; alwaysOnTop?: boolean }) => {
    // Use native Windows DWM Thumbnail API for window sources (true 60-144 FPS GPU compositing, 0% CPU)
    if (opts.sourceId.startsWith('window:')) {
      const hwnd = opts.sourceId.split(':')[1];
      const replicaExe = getNativeReplicaExePath();
      if (hwnd && /^\d+$/.test(hwnd) && replicaExe) {
        const proc = spawn(
          replicaExe,
          [
            '--hwnd',
            hwnd,
            '--title',
            opts.title,
            '--width',
            String(opts.width ?? 520),
            '--height',
            String(opts.height ?? 320),
            '--opacity',
            String(opts.opacity ?? 0.95),
            '--topmost',
            opts.alwaysOnTop === false ? '0' : '1',
          ],
          { windowsHide: false, stdio: 'ignore' }
        );
        nativeReplicaProcs.add(proc);
        proc.on('exit', () => nativeReplicaProcs.delete(proc));
        proc.on('error', () => nativeReplicaProcs.delete(proc));
        return true;
      }
    }

    const win = new BrowserWindow({
      width: opts.width ?? 480,
      height: opts.height ?? 300,
      minWidth: 220,
      minHeight: 150,
      frame: false,
      alwaysOnTop: opts.alwaysOnTop ?? true,
      backgroundColor: '#0d1624',
      title: `LamasCanyon Replica — ${opts.title}`,
      icon: fs.existsSync(getAssetPath('icon.ico')) ? getAssetPath('icon.ico') : undefined,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false,
        spellcheck: false,
      },
    });

    if (opts.alwaysOnTop ?? true) {
      win.setAlwaysOnTop(true, 'screen-saver');
    }

    if (typeof opts.opacity === 'number') {
      win.setOpacity(Math.min(1, Math.max(0.25, opts.opacity)));
    }

    replicaWindows.add(win);
    win.on('closed', () => {
      replicaWindows.delete(win);
    });

    const query = `replica=1&sourceId=${encodeURIComponent(opts.sourceId)}&title=${encodeURIComponent(opts.title)}`;
    if (!app.isPackaged) {
      const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
      void win.loadURL(`${devUrl}/?${query}`);
    } else {
      void win.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'), {
        search: `?${query}`,
      });
    }
    return true;
  });

  ipcMain.handle('replica:setAlwaysOnTop', (e, flag: boolean) => {
    BrowserWindow.fromWebContents(e.sender)?.setAlwaysOnTop(flag, 'screen-saver');
  });

  ipcMain.handle('replica:setOpacity', (e, opacity: number) => {
    BrowserWindow.fromWebContents(e.sender)?.setOpacity(Math.min(1, Math.max(0.25, opacity)));
  });

  ipcMain.handle('replica:setClickThrough', (e, flag: boolean) => {
    BrowserWindow.fromWebContents(e.sender)?.setIgnoreMouseEvents(flag, { forward: true });
  });

  ipcMain.handle('replica:resize', (e, width: number, height: number) => {
    BrowserWindow.fromWebContents(e.sender)?.setSize(Math.round(width), Math.round(height));
  });

  ipcMain.handle('replica:toggleFullscreen', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win) return false;
    const next = !win.isFullScreen();
    win.setFullScreen(next);
    return next;
  });

  ipcMain.handle('replica:snapCorner', (e, corner: 'tl' | 'tr' | 'bl' | 'br') => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win) return;
    const bounds = win.getBounds();
    const { workArea } = screen.getDisplayMatching(bounds);
    const pad = 16;
    const x = corner === 'tl' || corner === 'bl' ? workArea.x + pad : workArea.x + workArea.width - bounds.width - pad;
    const y = corner === 'tl' || corner === 'tr' ? workArea.y + pad : workArea.y + workArea.height - bounds.height - pad;
    win.setPosition(Math.round(x), Math.round(y));
  });

  ipcMain.handle('replica:focusTarget', (_e, targetTitle: string) => {
    const escaped = targetTitle.replace(/'/g, "''");
    const cmd = `(New-Object -ComObject WScript.Shell).AppActivate('${escaped}') | Out-Null`;
    execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', cmd], { windowsHide: true });
  });

  ipcMain.handle('replica:copySnapshot', (_e, dataUrl: string) => {
    const img = nativeImage.createFromDataURL(dataUrl);
    if (!img.isEmpty()) {
      clipboard.writeImage(img);
      return true;
    }
    return false;
  });

  ipcMain.handle('replica:grabFrame', async (_e, sourceId: string) => {
    const type = sourceId.startsWith('screen:') ? 'screen' : 'window';
    const sources = await desktopCapturer.getSources({
      types: [type],
      thumbnailSize: { width: 960, height: 540 },
      fetchWindowIcons: false,
    });
    const match = sources.find((s) => s.id === sourceId);
    if (!match || match.thumbnail.isEmpty()) return null;
    return `data:image/jpeg;base64,${match.thumbnail.toJPEG(72).toString('base64')}`;
  });

  ipcMain.handle('replica:close', (e) => {
    BrowserWindow.fromWebContents(e.sender)?.close();
  });

  ipcMain.handle('replica:closeAll', () => {
    for (const w of replicaWindows) {
      if (!w.isDestroyed()) w.close();
    }
    replicaWindows.clear();
    for (const p of nativeReplicaProcs) {
      try {
        p.kill();
      } catch {
        // ignore
      }
    }
    nativeReplicaProcs.clear();
  });
  ipcMain.handle('updates:install', async (_e, downloadUrl: string) => {
    await updateManager.downloadAndInstall(downloadUrl, async () => {
      isQuitting = true;
      await tunnelManager.stop();
      await serviceManager.stopAll();
    });
  });
  ipcMain.handle('backup:runNow', () => backupManager.runFullBackup());
  ipcMain.handle('backup:list', () => backupManager.listBackups());
  ipcMain.handle('backup:delete', (_e, filePath: string) => backupManager.deleteBackup(filePath));
  ipcMain.handle('backup:restore', (_e, filePath: string) => backupManager.restoreBackup(filePath));

  ipcMain.handle('shell:openExternal', (_e, url: string) => shell.openExternal(url));
  ipcMain.handle('shell:openPath', (_e, targetPath: string) => shell.openPath(targetPath));
  ipcMain.handle('shell:openInVsCode', (_e, targetPath: string) => {
    const child = spawn('cmd.exe', ['/c', 'code', targetPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.on('error', () => {});
    child.unref();
  });

  serviceManager.on('status-changed', async () => {
    const statuses = await serviceManager.getStatuses();
    const running = statuses.filter((s) => s.status === 'running');
    const startingOrConflict = statuses.filter(
      (s) => s.status === 'starting' || s.portBusyByOther
    );
    const errors = statuses.filter((s) => s.status === 'error');

    if (tray) {
      let dot: TrayDotColor = 'red';
      let tooltip = 'LamasCanyon — Tüm servisler durduruldu';

      if (errors.length > 0 && running.length === 0) {
        dot = 'red';
        tooltip = `LamasCanyon — Hata: ${errors.map((e) => e.name).join(', ')}`;
      } else if (startingOrConflict.length > 0 || (running.length > 0 && errors.length > 0)) {
        dot = 'yellow';
        const parts: string[] = [];
        if (running.length > 0) parts.push(`Aktif: ${running.map((r) => r.name).join(', ')}`);
        if (startingOrConflict.length > 0) {
          parts.push(`Uyarı: ${startingOrConflict.map((s) => s.name).join(', ')}`);
        }
        tooltip = `LamasCanyon — ${parts.join(' | ')}`;
      } else if (running.length > 0) {
        dot = 'green';
        tooltip = `LamasCanyon — ${running.length} servis aktif (${running.map((r) => r.name).join(', ')})`;
      }

      const clippedTip = tooltip.slice(0, 127);
      if (dot !== lastTrayDot) {
        lastTrayDot = dot;
        tray.setImage(createTrayIcon(dot));
      }
      if (clippedTip !== lastTrayTooltip) {
        lastTrayTooltip = clippedTip;
        tray.setToolTip(clippedTip);
      }
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('services:statusChanged', statuses);
    }
  });

  logManager.on('log', (entry) => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
      mainWindow.webContents.send('logs:entry', entry);
    }
  });

  updateManager.on('progress', (percent: number) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updates:progress', percent);
    }
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });

  app.whenReady().then(async () => {
    binaryManager.scanAll();
    if (packageManager.hasBundledBinaries() && !packageManager.isDefaultStackInstalled()) {
      try {
        await packageManager.installDefaultStack();
      } catch (err) {
        logManager.add('package', 'warn', `Auto-extract bundled stack failed: ${String(err)}`);
      }
    }

    if (configManager.get().sslEnabled) {
      sslManager.ensureDefaultLocalhostCert().catch((err) => {
        logManager.add('ssl', 'warn', `Auto SSL init skipped: ${String(err)}`);
      });
    }

    registerIpcHandlers();
    createWindow();
    createTray();
    backupManager.startScheduler();

    if (configManager.get().autoStartServices) {
      await serviceManager.startAll();
    }

    // Silent startup update check + periodic 4-hour background check
    const runBackgroundUpdateCheck = async (emitUpToDate: boolean) => {
      const info = await updateManager.checkForUpdates(true);
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (emitUpToDate || info.hasUpdate) {
          mainWindow.webContents.send('updates:checked', info);
        }
        if (info.hasUpdate) {
          mainWindow.webContents.send('updates:available', info);
        }
      }
    };

    setTimeout(() => void runBackgroundUpdateCheck(true), 2500);
    setInterval(() => void runBackgroundUpdateCheck(false), 30 * 60 * 1000);
  });
}

// Custom User Language Files (preserved in userData/languages across updates)
const getLangDir = () => path.join(app.getPath('userData'), 'languages');

ipcMain.handle('lang:list', async () => {
  const dir = getLangDir();
  try {
    if (!fs.existsSync(dir)) return [];
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
    const out: Array<{ code: string; name: string; translations: Record<string, string> }> = [];
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
        const parsed = JSON.parse(raw);
        const code = path.basename(file, '.json');
        out.push({
          code,
          name: typeof parsed._name === 'string' && parsed._name ? parsed._name : code.toUpperCase(),
          translations: parsed.translations && typeof parsed.translations === 'object' ? parsed.translations : {},
        });
      } catch {
        // skip malformed file
      }
    }
    return out;
  } catch {
    return [];
  }
});

ipcMain.handle('lang:save', async (_e, payload: { code: string; name: string; translations: Record<string, string> }) => {
  const dir = getLangDir();
  fs.mkdirSync(dir, { recursive: true });
  const safeCode = (payload.code || 'custom').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'custom';
  const target = path.join(dir, `${safeCode}.json`);
  fs.writeFileSync(
    target,
    JSON.stringify(
      {
        _name: payload.name || safeCode.toUpperCase(),
        _version: app.getVersion(),
        translations: payload.translations || {},
      },
      null,
      2
    ),
    'utf-8'
  );
  return safeCode;
});

ipcMain.handle('lang:export', async (_e, payload: { code: string; name: string; translations: Record<string, string> }) => {
  const res = await dialog.showSaveDialog(mainWindow!, {
    title: 'Export Language File',
    defaultPath: `${payload.code || 'custom'}.json`,
    filters: [{ name: 'LamasCanyon Language (*.json)', extensions: ['json'] }],
  });
  if (res.canceled || !res.filePath) return false;
  fs.writeFileSync(
    res.filePath,
    JSON.stringify(
      {
        _name: payload.name || payload.code,
        _version: app.getVersion(),
        translations: payload.translations || {},
      },
      null,
      2
    ),
    'utf-8'
  );
  return true;
});

ipcMain.handle('lang:import', async () => {
  const res = await dialog.showOpenDialog(mainWindow!, {
    title: 'Import Language File',
    properties: ['openFile'],
    filters: [{ name: 'LamasCanyon Language (*.json)', extensions: ['json'] }],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  const filePath = res.filePaths[0];
  const raw = fs.readFileSync(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  const code = path.basename(filePath, '.json').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'custom';
  return {
    code,
    name: typeof parsed._name === 'string' && parsed._name ? parsed._name : code.toUpperCase(),
    translations: parsed.translations && typeof parsed.translations === 'object' ? parsed.translations : {},
  };
});

app.on('before-quit', async (e) => {
  if (!isQuitting) {
    isQuitting = true;
    e.preventDefault();
    backupManager.stopScheduler();
    const shutdown = Promise.allSettled([tunnelManager.stop(), serviceManager.stopAll()]);
    const timeout = new Promise((resolve) => setTimeout(resolve, 4500));
    await Promise.race([shutdown, timeout]);
    app.exit(0);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
