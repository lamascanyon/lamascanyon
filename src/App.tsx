import React, { useEffect, useState } from 'react';
import {
  Server,
  Globe,
  Sliders,
  Database,
  Terminal,
  Settings,
  Info,
  Sun,
  Moon,
  Download,
  CheckCircle2,
  X,
} from 'lucide-react';
import type {
  AppConfig,
  BinaryCategory,
  BinaryVersion,
  LogEntry,
  ServiceId,
  ServiceInfo,
  TunnelInfo,
  UpdateCheckResult,
  VirtualHost,
  WebServerType,
} from '../shared/types';
import { DashboardView } from './components/DashboardView';
import { SitesView } from './components/SitesView';
import { PhpView } from './components/PhpView';
import { ToolsView } from './components/ToolsView';
import { TerminalLogsView } from './components/TerminalLogsView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';

type TabId = 'dashboard' | 'sites' | 'php' | 'tools' | 'terminal' | 'settings' | 'about';

export function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [services, setServices] = useState<ServiceInfo[]>([]);
  const [binaries, setBinaries] = useState<Record<BinaryCategory, BinaryVersion[]>>(
    {} as Record<BinaryCategory, BinaryVersion[]>
  );
  const [sites, setSites] = useState<VirtualHost[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [tunnel, setTunnel] = useState<TunnelInfo>({
    domain: 'localhost',
    port: 80,
    publicUrl: null,
    status: 'stopped',
  });
  const [busy, setBusy] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [upToDateBanner, setUpToDateBanner] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [summerMode, setSummerMode] = useState<boolean>(() => {
    return localStorage.getItem('lamas-theme') === 'summer';
  });

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (summerMode) {
      root.classList.add('summer');
      localStorage.setItem('lamas-theme', 'summer');
    } else {
      root.classList.remove('summer');
      localStorage.setItem('lamas-theme', 'night');
    }
  }, [summerMode]);

  const loadAll = async () => {
    const [cfg, svcs, bins, vhosts, allLogs, tun] = await Promise.all([
      window.localforge.config.get(),
      window.localforge.services.getStatuses(),
      window.localforge.binaries.scanAll(),
      window.localforge.vhosts.list(),
      window.localforge.logs.getAll(),
      window.localforge.tunnel.getStatus(),
    ]);
    setConfig(cfg);
    setServices(svcs);
    setBinaries(bins);
    setSites(vhosts);
    setLogs(allLogs);
    setTunnel(tun);
  };

  useEffect(() => {
    void loadAll();
    const unsubStatus = window.localforge.services.onStatusChanged(setServices);
    const unsubLog = window.localforge.logs.onLog((entry) => {
      setLogs((prev) => [...prev.slice(-400), entry]);
    });
    const unsubUpdate = window.localforge.updates.onAvailable(setUpdateInfo);
    const unsubChecked = window.localforge.updates.onChecked((info) => {
      setUpdateInfo(info);
      if (!info.hasUpdate && !info.error) {
        setUpToDateBanner(`LamasCanyon güncel (v${info.currentVersion})`);
        setTimeout(() => setUpToDateBanner(null), 5000);
      }
    });
    const unsubProgress = window.localforge.updates.onProgress(setUpdateProgress);
    return () => {
      unsubStatus();
      unsubLog();
      unsubUpdate();
      unsubChecked();
      unsubProgress();
    };
  }, []);

  if (!config || !splashDone) {
    return (
      <div className="lamas-shell flex h-screen flex-col items-center justify-center gap-5 px-6">
        <div className="relative flex items-center justify-center">
          <img
            src="./logo.png"
            alt="LamasCanyon"
            className="relative h-24 w-24 rounded-2xl border border-sky-500/30 shadow-lg"
          />
        </div>
        <div className="text-center">
          <h1 className="lamas-sidebar-brand text-2xl font-extrabold tracking-tight">
            LamasCanyon
          </h1>
          <p className="lamas-sidebar-sub mt-1 text-xs font-medium">
            v1.2.7 · Erdemli, Akdeniz
          </p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-sky-500" />
        </div>
        <span className="text-[11px] text-slate-400">Servisler ve ikili dosyalar hazırlanıyor...</span>
      </div>
    );
  }

  const runningCount = services.filter((s) => s.status === 'running').length;

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Servisler', icon: <Server className="h-4 w-4" /> },
    { id: 'sites', label: 'Siteler & Projeler', icon: <Globe className="h-4 w-4" /> },
    { id: 'php', label: 'PHP & Paketler', icon: <Sliders className="h-4 w-4" /> },
    { id: 'tools', label: 'Veritabanı & Mail', icon: <Database className="h-4 w-4" /> },
    { id: 'terminal', label: 'Terminal & Loglar', icon: <Terminal className="h-4 w-4" /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings className="h-4 w-4" /> },
    { id: 'about', label: 'Hakkında', icon: <Info className="h-4 w-4" /> },
  ];

  const handleStartAll = async () => {
    setBusy(true);
    try {
      await window.localforge.services.startAll();
      setServices(await window.localforge.services.getStatuses());
    } finally {
      setBusy(false);
    }
  };

  const handleStopAll = async () => {
    setBusy(true);
    try {
      await window.localforge.services.stopAll();
      setServices(await window.localforge.services.getStatuses());
    } finally {
      setBusy(false);
    }
  };

  const handleServiceAction = async (id: ServiceId, action: 'start' | 'stop' | 'restart') => {
    if (action === 'start') await window.localforge.services.start(id);
    else if (action === 'stop') await window.localforge.services.stop(id);
    else await window.localforge.services.restart(id);
    setServices(await window.localforge.services.getStatuses());
  };

  const handleVersionChange = async (
    category: keyof AppConfig['activeVersions'],
    versionName: string
  ) => {
    const next = await window.localforge.config.update({
      activeVersions: { ...config.activeVersions, [category]: versionName },
    });
    setConfig(next);
    setServices(await window.localforge.services.getStatuses());
  };

  const handleWebServerChange = async (webServer: WebServerType) => {
    const next = await window.localforge.config.update({ webServer });
    setConfig(next);
  };

  const handleSaveSettings = async (patch: Partial<AppConfig>) => {
    const next = await window.localforge.config.update(patch);
    setConfig(next);
    setBinaries(await window.localforge.binaries.scanAll());
    setSites(await window.localforge.vhosts.list());
  };

  return (
    <div className="lamas-shell flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="lamas-sidebar flex w-60 shrink-0 flex-col border-r">
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-5 py-4">
          <img
            src="./logo.png"
            alt="LamasCanyon"
            className="h-10 w-10 rounded-xl"
          />
          <div>
            <div className="lamas-sidebar-brand text-base font-extrabold tracking-tight">
              LamasCanyon
            </div>
            <div className="lamas-sidebar-sub text-[11px]">
              {runningCount > 0 ? (
                <span className="text-emerald-400">{runningCount} servis aktif</span>
              ) : (
                'v1.2.7 · Erdemli'
              )}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                tab === item.id
                  ? 'lamas-nav-active'
                  : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="space-y-2 border-t border-slate-800 p-3 text-[11px] text-slate-400">
          <button
            onClick={() => setSummerMode((prev) => !prev)}
            className="lamas-theme-btn flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition"
          >
            <span className="flex items-center gap-1.5">
              {summerMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-yellow-300" />
              )}
              {summerMode ? 'Akdeniz Yazı' : 'Akdeniz Gecesi'}
            </span>
            <span className="text-[10px] text-slate-400">Değiştir</span>
          </button>
          <div className="truncate font-mono">PHP: {config.activeVersions.php || '—'}</div>
          <div className="truncate font-mono">
            Web: {config.webServer.toUpperCase()} (:{config.ports.http})
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-y-auto p-6">
        {upToDateBanner && !updateInfo?.hasUpdate && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{upToDateBanner}</span>
            </div>
            <button
              onClick={() => setUpToDateBanner(null)}
              className="rounded p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {updateInfo?.hasUpdate && (
          <div className="lamas-update-banner mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <Download className="h-4 w-4 shrink-0" />
              <span>
                LamasCanyon <strong>v{updateInfo.latestVersion}</strong> yayınlandı! (Mevcut: v
                {updateInfo.currentVersion})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {updateError && <span className="text-rose-400">{updateError}</span>}
              {updateProgress !== null ? (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${updateProgress}%` }}
                    />
                  </div>
                  <span className="font-mono font-semibold text-amber-300">
                    %{updateProgress}
                  </span>
                </div>
              ) : (
                <button
                  onClick={async () => {
                    if (updateInfo.downloadUrl) {
                      setUpdateError(null);
                      setUpdateProgress(0);
                      try {
                        await window.localforge.updates.install(updateInfo.downloadUrl);
                      } catch (err) {
                        setUpdateProgress(null);
                        setUpdateError(err instanceof Error ? err.message : String(err));
                      }
                    } else {
                      void window.localforge.shell.openExternal(updateInfo.releaseUrl);
                    }
                  }}
                  className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Şimdi Güncelle
                </button>
              )}
              <button
                onClick={() => setUpdateInfo(null)}
                className="rounded p-1 text-slate-400 hover:text-white"
                title="Kapat"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1">
        {tab === 'dashboard' && (
          <DashboardView
            config={config}
            services={services}
            binaries={binaries}
            busy={busy}
            onStartAll={handleStartAll}
            onStopAll={handleStopAll}
            onServiceAction={handleServiceAction}
            onVersionChange={handleVersionChange}
            onWebServerChange={handleWebServerChange}
            onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
            onOpenPath={(p) => window.localforge.shell.openPath(p)}
            onOpenTerminal={() => window.localforge.terminal.openExternal()}
            onOpenHeidiSql={() => window.localforge.db.openHeidiSql()}
            onKillPortOwner={async (pid) => {
              await window.localforge.services.killPortOwner(pid);
              setServices(await window.localforge.services.getStatuses());
            }}
          />
        )}

        {tab === 'sites' && (
          <SitesView
            config={config}
            sites={sites}
            tunnel={tunnel}
            onSyncAll={async (updateHosts) => {
              const updated = await window.localforge.vhosts.syncAll(updateHosts);
              setSites(updated);
            }}
            onTrustCA={async () => {
              await window.localforge.ssl.trustRootCA();
            }}
            onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
            onOpenPath={(p) => window.localforge.shell.openPath(p)}
            onStartTunnel={async (port, domain) => {
              const res = await window.localforge.tunnel.start(port, domain);
              setTunnel(res);
            }}
            onStopTunnel={async () => {
              await window.localforge.tunnel.stop();
              setTunnel(await window.localforge.tunnel.getStatus());
            }}
            onCreateApp={async (req) => {
              const res = await window.localforge.quickapp.create(req);
              if (config.autoVhost) {
                setSites(await window.localforge.vhosts.syncAll(true));
              } else {
                setSites(await window.localforge.vhosts.list());
              }
              return res;
            }}
          />
        )}

        {tab === 'php' && (
          <PhpView
            onBinariesChanged={async () => {
              setBinaries(await window.localforge.binaries.scanAll());
              setConfig(await window.localforge.config.get());
            }}
            onRestartWebServer={async () => {
              await window.localforge.services.restart(config.webServer);
              setServices(await window.localforge.services.getStatuses());
            }}
          />
        )}

        {tab === 'tools' && (
          <ToolsView
            config={config}
            onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
          />
        )}

        {tab === 'terminal' && (
          <TerminalLogsView
            logs={logs}
            onClearLogs={() => {
              void window.localforge.logs.clear();
              setLogs([]);
            }}
            onOpenExternalTerminal={() => window.localforge.terminal.openExternal()}
          />
        )}

        {tab === 'settings' && (
          <SettingsView config={config} onSave={handleSaveSettings} />
        )}

        {tab === 'about' && (
          <div className="h-full overflow-y-auto pr-1">
            <AboutView
              initialUpdateResult={updateInfo}
              onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
            />
          </div>
        )}
        </div>
      </main>
    </div>
  );
}

export default App;
