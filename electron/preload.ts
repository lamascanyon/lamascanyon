import { contextBridge, ipcRenderer } from 'electron';
import type {
  AppConfig,
  BackupFileInfo,
  BinaryCategory,
  BinaryVersion,
  LogEntry,
  MailpitMessage,
  PhpExtension,
  PhpIniSettings,
  PhpReleaseOption,
  QuickAppRequest,
  ServiceId,
  ServiceInfo,
  SystemResourceReport,
  ToolPackageOption,
  TunnelInfo,
  UpdateCheckResult,
  AnnouncementInfo,
  ReplicaSource,
  ReplicaOpenOptions,
  VirtualHost,
} from '../shared/types';

export interface LocalForgeApi {
  app: {
    getVersion: () => Promise<string>;
  };
  config: {
    get: () => Promise<AppConfig>;
    update: (patch: Partial<AppConfig>) => Promise<AppConfig>;
    resetAll: () => Promise<AppConfig>;
    pickDirectory: (title: string) => Promise<string | null>;
    pickZipFile: (title: string) => Promise<string | null>;
    listConfigFiles: () => Promise<Array<{ label: string; path: string }>>;
    readTextFile: (filePath: string) => Promise<string>;
    writeTextFile: (filePath: string, content: string) => Promise<void>;
  };
  network: {
    getLanIp: () => Promise<string>;
  };
  system: {
    getResourceStats: () => Promise<SystemResourceReport>;
  };
  binaries: {
    scanAll: () => Promise<Record<BinaryCategory, BinaryVersion[]>>;
  };
  services: {
    getStatuses: () => Promise<ServiceInfo[]>;
    start: (id: ServiceId) => Promise<void>;
    stop: (id: ServiceId) => Promise<void>;
    restart: (id: ServiceId) => Promise<void>;
    startAll: () => Promise<void>;
    stopAll: () => Promise<void>;
    killPortOwner: (pid: number) => Promise<void>;
    onStatusChanged: (cb: (statuses: ServiceInfo[]) => void) => () => void;
  };
  vhosts: {
    list: () => Promise<VirtualHost[]>;
    syncAll: (updateHosts?: boolean) => Promise<VirtualHost[]>;
    readEnv: (rootPath: string) => Promise<{ exists: boolean; content: string }>;
    writeEnv: (rootPath: string, content: string) => Promise<void>;
    deleteProject: (siteName: string) => Promise<VirtualHost[]>;
  };
  ssl: {
    trustRootCA: () => Promise<string>;
  };
  php: {
    getExtensions: () => Promise<PhpExtension[]>;
    toggleExtension: (name: string, enable: boolean) => Promise<boolean>;
    getSettings: () => Promise<PhpIniSettings>;
    updateSettings: (settings: PhpIniSettings) => Promise<boolean>;
    openIni: () => Promise<void>;
    getXdebugStatus: () => Promise<{ available: boolean; enabled: boolean }>;
    toggleXdebug: (enable: boolean) => Promise<boolean>;
  };
  db: {
    listDatabases: () => Promise<string[]>;
    createDatabase: (name: string) => Promise<void>;
    dropDatabase: (name: string) => Promise<void>;
    runQuery: (sql: string, database?: string) => Promise<string>;
    openHeidiSql: () => Promise<boolean>;
    exportDatabase: (name: string) => Promise<string | null>;
    importDatabase: (name: string) => Promise<string | null>;
  };
  quickapp: {
    create: (req: QuickAppRequest) => Promise<{ projectPath: string; domain: string }>;
  };
  terminal: {
    openExternal: (cwd?: string) => Promise<void>;
    runCommand: (command: string, cwd?: string) => Promise<{ stdout: string; stderr: string; code: number }>;
    getPathSegments: () => Promise<string[]>;
    isInUserPath: () => Promise<boolean>;
    addToUserPath: () => Promise<string[]>;
    removeFromUserPath: () => Promise<void>;
  };
  tunnel: {
    getStatus: () => Promise<TunnelInfo>;
    start: (port: number, domain: string) => Promise<TunnelInfo>;
    stop: () => Promise<void>;
    setAuthtoken: (token: string) => Promise<void>;
  };
  logs: {
    getAll: () => Promise<LogEntry[]>;
    clear: () => Promise<void>;
    listFiles: () => Promise<Array<{ name: string; path: string; size: number }>>;
    readFileTail: (filePath: string) => Promise<string>;
    onLog: (cb: (entry: LogEntry) => void) => () => void;
  };
  mailpit: {
    getMessages: () => Promise<MailpitMessage[]>;
  };
  packages: {
    listPhpReleases: () => Promise<PhpReleaseOption[]>;
    installPhp: (url: string) => Promise<string>;
    isPhpMyAdminInstalled: () => Promise<boolean>;
    installPhpMyAdmin: (version?: '5' | '6') => Promise<string>;
    listToolPackages: () => Promise<ToolPackageOption[]>;
    installToolPackage: (id: ToolPackageOption['id']) => Promise<string>;
    isDefaultStackInstalled: () => Promise<boolean>;
    installDefaultStack: () => Promise<void>;
    onStackProgress: (cb: (info: { step: string; percent: number }) => void) => () => void;
    importLocalRuntime: (
      category: 'php' | 'apache' | 'nginx' | 'mysql' | 'nodejs' | 'python' | 'redis',
      sourcePath: string
    ) => Promise<string>;
  };
  updates: {
    check: () => Promise<UpdateCheckResult>;
    install: (downloadUrl: string) => Promise<void>;
    getAnnouncement: () => Promise<AnnouncementInfo | null>;
    onAvailable: (cb: (info: UpdateCheckResult) => void) => () => void;
    onChecked: (cb: (info: UpdateCheckResult) => void) => () => void;
    onProgress: (cb: (percent: number) => void) => () => void;
  };
  backup: {
    runNow: () => Promise<string>;
    list: () => Promise<BackupFileInfo[]>;
    deleteFile: (filePath: string) => Promise<void>;
    restore: (filePath: string) => Promise<{ databasesRestored: number; wwwRestored: boolean; etcRestored: boolean }>;
  };
  replica: {
    listSources: () => Promise<ReplicaSource[]>;
    open: (opts: ReplicaOpenOptions) => Promise<boolean>;
    setAlwaysOnTop: (flag: boolean) => Promise<void>;
    setOpacity: (opacity: number) => Promise<void>;
    setClickThrough: (flag: boolean) => Promise<void>;
    resize: (width: number, height: number) => Promise<void>;
    toggleFullscreen: () => Promise<boolean>;
    snapCorner: (corner: 'tl' | 'tr' | 'bl' | 'br') => Promise<void>;
    focusTarget: (title: string) => Promise<void>;
    copySnapshot: (dataUrl: string) => Promise<boolean>;
    grabFrame: (sourceId: string) => Promise<string | null>;
    close: () => Promise<void>;
    closeAll: () => Promise<void>;
  };
  shell: {
    openExternal: (url: string) => Promise<void>;
    openPath: (targetPath: string) => Promise<void>;
    openInVsCode: (targetPath: string) => Promise<void>;
  };
  windowCtrl: {
    minimize: () => Promise<void>;
    maximizeToggle: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    setMiniMode: (mini: boolean) => Promise<void>;
    onMaximizedChanged: (cb: (maximized: boolean) => void) => () => void;
  };
  languages: {
    list: () => Promise<Array<{ code: string; name: string; translations: Record<string, string> }>>;
    save: (payload: { code: string; name: string; translations: Record<string, string> }) => Promise<string>;
    exportFile: (payload: { code: string; name: string; translations: Record<string, string> }) => Promise<boolean>;
    importFile: () => Promise<{ code: string; name: string; translations: Record<string, string> } | null>;
  };
}

const api: LocalForgeApi = {
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
  },
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    update: (patch) => ipcRenderer.invoke('config:update', patch),
    resetAll: () => ipcRenderer.invoke('config:resetAll'),
    pickDirectory: (title) => ipcRenderer.invoke('config:pickDirectory', title),
    pickZipFile: (title) => ipcRenderer.invoke('config:pickZipFile', title),
    listConfigFiles: () => ipcRenderer.invoke('config:listConfigFiles'),
    readTextFile: (filePath) => ipcRenderer.invoke('config:readTextFile', filePath),
    writeTextFile: (filePath, content) => ipcRenderer.invoke('config:writeTextFile', filePath, content),
  },
  network: {
    getLanIp: () => ipcRenderer.invoke('network:getLanIp'),
  },
  system: {
    getResourceStats: () => ipcRenderer.invoke('system:getResourceStats'),
  },
  binaries: {
    scanAll: () => ipcRenderer.invoke('binaries:scanAll'),
  },
  services: {
    getStatuses: () => ipcRenderer.invoke('services:getStatuses'),
    start: (id) => ipcRenderer.invoke('services:start', id),
    stop: (id) => ipcRenderer.invoke('services:stop', id),
    restart: (id) => ipcRenderer.invoke('services:restart', id),
    startAll: () => ipcRenderer.invoke('services:startAll'),
    stopAll: () => ipcRenderer.invoke('services:stopAll'),
    killPortOwner: (pid) => ipcRenderer.invoke('services:killPortOwner', pid),
    onStatusChanged: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, statuses: ServiceInfo[]) => cb(statuses);
      ipcRenderer.on('services:statusChanged', listener);
      return () => ipcRenderer.removeListener('services:statusChanged', listener);
    },
  },
  vhosts: {
    list: () => ipcRenderer.invoke('vhosts:list'),
    syncAll: (updateHosts = true) => ipcRenderer.invoke('vhosts:syncAll', updateHosts),
    readEnv: (rootPath) => ipcRenderer.invoke('vhosts:readEnv', rootPath),
    writeEnv: (rootPath, content) => ipcRenderer.invoke('vhosts:writeEnv', rootPath, content),
    deleteProject: (siteName) => ipcRenderer.invoke('vhosts:deleteProject', siteName),
  },
  ssl: {
    trustRootCA: () => ipcRenderer.invoke('ssl:trustRootCA'),
  },
  php: {
    getExtensions: () => ipcRenderer.invoke('php:getExtensions'),
    toggleExtension: (name, enable) => ipcRenderer.invoke('php:toggleExtension', name, enable),
    getSettings: () => ipcRenderer.invoke('php:getSettings'),
    updateSettings: (settings) => ipcRenderer.invoke('php:updateSettings', settings),
    openIni: () => ipcRenderer.invoke('php:openIni'),
    getXdebugStatus: () => ipcRenderer.invoke('php:getXdebugStatus'),
    toggleXdebug: (enable) => ipcRenderer.invoke('php:toggleXdebug', enable),
  },
  db: {
    listDatabases: () => ipcRenderer.invoke('db:listDatabases'),
    createDatabase: (name) => ipcRenderer.invoke('db:createDatabase', name),
    dropDatabase: (name) => ipcRenderer.invoke('db:dropDatabase', name),
    runQuery: (sql, database) => ipcRenderer.invoke('db:runQuery', sql, database),
    openHeidiSql: () => ipcRenderer.invoke('db:openHeidiSql'),
    exportDatabase: (name) => ipcRenderer.invoke('db:exportDatabase', name),
    importDatabase: (name) => ipcRenderer.invoke('db:importDatabase', name),
  },
  quickapp: {
    create: (req) => ipcRenderer.invoke('quickapp:create', req),
  },
  terminal: {
    openExternal: (cwd) => ipcRenderer.invoke('terminal:openExternal', cwd),
    runCommand: (command, cwd) => ipcRenderer.invoke('terminal:runCommand', command, cwd),
    getPathSegments: () => ipcRenderer.invoke('terminal:getPathSegments'),
    isInUserPath: () => ipcRenderer.invoke('terminal:isInUserPath'),
    addToUserPath: () => ipcRenderer.invoke('terminal:addToUserPath'),
    removeFromUserPath: () => ipcRenderer.invoke('terminal:removeFromUserPath'),
  },
  tunnel: {
    getStatus: () => ipcRenderer.invoke('tunnel:getStatus'),
    start: (port, domain) => ipcRenderer.invoke('tunnel:start', port, domain),
    stop: () => ipcRenderer.invoke('tunnel:stop'),
    setAuthtoken: (token) => ipcRenderer.invoke('tunnel:setAuthtoken', token),
  },
  logs: {
    getAll: () => ipcRenderer.invoke('logs:getAll'),
    clear: () => ipcRenderer.invoke('logs:clear'),
    listFiles: () => ipcRenderer.invoke('logs:listFiles'),
    readFileTail: (filePath) => ipcRenderer.invoke('logs:readFileTail', filePath),
    onLog: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, entry: LogEntry) => cb(entry);
      ipcRenderer.on('logs:entry', listener);
      return () => ipcRenderer.removeListener('logs:entry', listener);
    },
  },
  mailpit: {
    getMessages: () => ipcRenderer.invoke('mailpit:getMessages'),
  },
  packages: {
    listPhpReleases: () => ipcRenderer.invoke('packages:listPhpReleases'),
    installPhp: (url) => ipcRenderer.invoke('packages:installPhp', url),
    isPhpMyAdminInstalled: () => ipcRenderer.invoke('packages:isPhpMyAdminInstalled'),
    installPhpMyAdmin: (version = '5') => ipcRenderer.invoke('packages:installPhpMyAdmin', version),
    listToolPackages: () => ipcRenderer.invoke('packages:listToolPackages'),
    installToolPackage: (id) => ipcRenderer.invoke('packages:installToolPackage', id),
    isDefaultStackInstalled: () => ipcRenderer.invoke('packages:isDefaultStackInstalled'),
    installDefaultStack: () => ipcRenderer.invoke('packages:installDefaultStack'),
    onStackProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, info: { step: string; percent: number }) => cb(info);
      ipcRenderer.on('packages:stackProgress', listener);
      return () => ipcRenderer.removeListener('packages:stackProgress', listener);
    },
    importLocalRuntime: (category, sourcePath) =>
      ipcRenderer.invoke('packages:importLocalRuntime', category, sourcePath),
  },
  updates: {
    check: () => ipcRenderer.invoke('updates:check'),
    install: (downloadUrl) => ipcRenderer.invoke('updates:install', downloadUrl),
    getAnnouncement: () => ipcRenderer.invoke('updates:getAnnouncement'),
    onAvailable: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, info: UpdateCheckResult) => cb(info);
      ipcRenderer.on('updates:available', listener);
      return () => ipcRenderer.removeListener('updates:available', listener);
    },
    onChecked: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, info: UpdateCheckResult) => cb(info);
      ipcRenderer.on('updates:checked', listener);
      return () => ipcRenderer.removeListener('updates:checked', listener);
    },
    onProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, percent: number) => cb(percent);
      ipcRenderer.on('updates:progress', listener);
      return () => ipcRenderer.removeListener('updates:progress', listener);
    },
  },
  backup: {
    runNow: () => ipcRenderer.invoke('backup:runNow'),
    list: () => ipcRenderer.invoke('backup:list'),
    deleteFile: (filePath) => ipcRenderer.invoke('backup:delete', filePath),
    restore: (filePath) => ipcRenderer.invoke('backup:restore', filePath),
  },
  replica: {
    listSources: () => ipcRenderer.invoke('replica:listSources'),
    open: (opts) => ipcRenderer.invoke('replica:open', opts),
    setAlwaysOnTop: (flag) => ipcRenderer.invoke('replica:setAlwaysOnTop', flag),
    setOpacity: (opacity) => ipcRenderer.invoke('replica:setOpacity', opacity),
    setClickThrough: (flag) => ipcRenderer.invoke('replica:setClickThrough', flag),
    resize: (width, height) => ipcRenderer.invoke('replica:resize', width, height),
    toggleFullscreen: () => ipcRenderer.invoke('replica:toggleFullscreen'),
    snapCorner: (corner) => ipcRenderer.invoke('replica:snapCorner', corner),
    focusTarget: (title) => ipcRenderer.invoke('replica:focusTarget', title),
    copySnapshot: (dataUrl) => ipcRenderer.invoke('replica:copySnapshot', dataUrl),
    grabFrame: (sourceId) => ipcRenderer.invoke('replica:grabFrame', sourceId),
    close: () => ipcRenderer.invoke('replica:close'),
    closeAll: () => ipcRenderer.invoke('replica:closeAll'),
  },
  shell: {
    openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
    openPath: (targetPath) => ipcRenderer.invoke('shell:openPath', targetPath),
    openInVsCode: (targetPath) => ipcRenderer.invoke('shell:openInVsCode', targetPath),
  },
  windowCtrl: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximizeToggle: () => ipcRenderer.invoke('window:maximizeToggle'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    setMiniMode: (mini) => ipcRenderer.invoke('window:setMiniMode', mini),
    onMaximizedChanged: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, maximized: boolean) => cb(maximized);
      ipcRenderer.on('window:maximized', listener);
      return () => ipcRenderer.removeListener('window:maximized', listener);
    },
  },
  languages: {
    list: () => ipcRenderer.invoke('lang:list'),
    save: (payload) => ipcRenderer.invoke('lang:save', payload),
    exportFile: (payload) => ipcRenderer.invoke('lang:export', payload),
    importFile: () => ipcRenderer.invoke('lang:import'),
  },
};

contextBridge.exposeInMainWorld('localforge', api);
