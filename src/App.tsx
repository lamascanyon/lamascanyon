import React, { useEffect, useState } from 'react';
import {
  Server,
  Globe,
  Sliders,
  Database,
  Terminal,
  Settings,
  Info,
  Activity,
  PictureInPicture2,
  Sun,
  Moon,
  Download,
  RefreshCw,
  CheckCircle2,
  Megaphone,
  X,
  Minus,
  Square,
  Copy,
  PanelLeftClose,
  PanelLeftOpen,
  Minimize2,
  Maximize2,
  FolderOpen,
  Play,
  Search,
} from 'lucide-react';
import { LANGUAGE_LABELS, translations, type Lang } from './i18n';
import { getSavedLang, L, XS } from './i18nExtra';
import {
  buildEffectiveTranslations,
  countMissingKeys,
  setActiveCustomXsMap,
  type CustomLangItem,
} from './customI18n';
import { TranslationModal } from './components/TranslationModal';
import type {
  AppConfig,
  BinaryCategory,
  BinaryVersion,
  LogEntry,
  ServiceId,
  ServiceInfo,
  TunnelInfo,
  UpdateCheckResult,
  AnnouncementInfo,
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
import { TaskManagerView } from './components/TaskManagerView';
import { ReplicaView } from './components/ReplicaView';
import { ReplicaOverlayWindow } from './components/ReplicaOverlayWindow';
import { OnboardingTourModal } from './components/OnboardingTourModal';
import { CommandPaletteModal, type CommandItem } from './components/CommandPaletteModal';

type TabId = 'dashboard' | 'sites' | 'tools' | 'devtools' | 'settings' | 'about';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export function App() {
  if (new URLSearchParams(window.location.search).get('replica') === '1') {
    return <ReplicaOverlayWindow />;
  }
  return <MainApp />;
}

function MainApp() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [dashboardSub, setDashboardSub] = useState<'services' | 'packages'>('services');
  const [devtoolsSub, setDevtoolsSub] = useState<'terminal' | 'taskmanager' | 'replica'>('terminal');
  const [hoveredNav, setHoveredNav] = useState<{ label: string; hint: string; top: number; left: number; active: boolean } | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [appVersion, setAppVersion] = useState('2.4.0');
  const [lang, setLang] = useState<Lang>(getSavedLang);
  const [activeLangCode, setActiveLangCode] = useState<string>(() => localStorage.getItem('lamas-lang') || getSavedLang());
  const [customLangs, setCustomLangs] = useState<CustomLangItem[]>([]);
  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [translatorTarget, setTranslatorTarget] = useState<CustomLangItem | null>(null);
  const [showTour, setShowTour] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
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
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [announcement, setAnnouncement] = useState<AnnouncementInfo | null>(null);
  const [themePref, setThemePref] = useState<'system' | 'night' | 'summer'>(() => {
    const saved = localStorage.getItem('lamas-theme-pref');
    if (saved === 'night' || saved === 'summer' || saved === 'system') return saved;
    return 'system';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true;
  });
  const summerMode = themePref === 'summer' || (themePref === 'system' && !systemPrefersDark);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [miniMode, setMiniMode] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('lamas-sidebar-collapsed') === '1';
  });

  const toggleMiniMode = () => {
    setMiniMode((prev) => {
      const next = !prev;
      void window.localforge.windowCtrl.setMiniMode(next);
      return next;
    });
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('lamas-sidebar-collapsed', next ? '1' : '0');
      return next;
    });
  };
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('lamas-sidebar-width'));
    return Number.isFinite(saved) && saved >= 160 && saved <= 440 ? saved : 224;
  });
  const [resizingSidebar, setResizingSidebar] = useState<boolean>(false);

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
      localStorage.setItem('lamas-sidebar-collapsed', '0');
    }
    setResizingSidebar(true);
    const onMove = (ev: MouseEvent) => {
      const next = Math.min(440, Math.max(160, ev.clientX));
      setSidebarWidth(next);
      localStorage.setItem('lamas-sidebar-width', String(next));
    };
    const onUp = () => {
      setResizingSidebar(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  useEffect(() => {
    window.localforge.windowCtrl.isMaximized().then(setIsMaximized).catch(() => {});
    return window.localforge.windowCtrl.onMaximizedChanged(setIsMaximized);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('summer', summerMode);
    localStorage.setItem('lamas-theme-pref', themePref);
    localStorage.setItem('lamas-theme', summerMode ? 'summer' : 'night');
  }, [summerMode, themePref]);

  const activeCustomLang = customLangs.find((c) => c.code === activeLangCode) || null;
  setActiveCustomXsMap(activeCustomLang ? activeCustomLang.translations : null);
  const t = activeCustomLang ? buildEffectiveTranslations(activeCustomLang.translations) : translations[lang];
  const activeCustomMissing = activeCustomLang ? countMissingKeys(activeCustomLang.translations) : 0;

  const addToast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3500);
  };

  useEffect(() => {
    const savedAccent = localStorage.getItem('lamas-accent');
    if (savedAccent && savedAccent !== 'lemon') {
      document.documentElement.dataset.accent = savedAccent;
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    localStorage.setItem('lamas-lang', activeLangCode);
  }, [activeLangCode]);

  const selectLanguageCode = (code: string) => {
    setActiveLangCode(code);
    if (['tr', 'en', 'de', 'es', 'fr', 'ru'].includes(code)) {
      setLang(code as Lang);
    } else {
      setLang('en');
    }
  };

  const refreshCustomLangs = async () => {
    try {
      const list = await window.localforge.languages.list();
      setCustomLangs(list);
    } catch {}
  };

  useEffect(() => {
    void refreshCustomLangs();
  }, []);

  const loadAll = async () => {
    const [ver, cfg, svcs, bins, vhosts, allLogs, tun] = await Promise.all([
      window.localforge.app.getVersion(),
      window.localforge.config.get(),
      window.localforge.services.getStatuses(),
      window.localforge.binaries.scanAll(),
      window.localforge.vhosts.list(),
      window.localforge.logs.getAll(),
      window.localforge.tunnel.getStatus(),
    ]);
    setAppVersion(ver);
    setConfig(cfg);
    if (cfg.onboardingCompleted === false && !localStorage.getItem('lamas-tour-done')) {
      setShowTour(true);
    }
    setServices(svcs);
    setBinaries(bins);
    setSites(vhosts);
    setLogs(allLogs);
    setTunnel(tun);
  };

  useEffect(() => {
    void loadAll();
    void window.localforge.updates.getAnnouncement().then((ann) => {
      if (ann && localStorage.getItem('lamas-dismissed-ann') !== ann.id) {
        setAnnouncement(ann);
      }
    });
    const unsubStatus = window.localforge.services.onStatusChanged(setServices);
    const unsubLog = window.localforge.logs.onLog((entry) => {
      setLogs((prev) => [...prev.slice(-400), entry]);
    });
    const unsubUpdate = window.localforge.updates.onAvailable(setUpdateInfo);
    const unsubChecked = window.localforge.updates.onChecked((info) => {
      setUpdateInfo(info);
      if (!info.hasUpdate && !info.error) {
        setUpToDateBanner(`${t.update.upToDate} (v${info.currentVersion})`);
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
            v{appVersion} · Erdemli, Akdeniz
          </p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-sky-500" />
        </div>
        <span className="text-[11px] text-slate-400">{t.loading}</span>
      </div>
    );
  }

  const runningCount = services.filter((s) => s.status === 'running').length;

  const navItems: Array<{ id: TabId; label: string; hint: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: `${t.nav.dashboard} & ${t.nav.php.replace('PHP & ', '')}`, hint: 'Apache · Nginx · IIS Express · PHP', icon: <Server className="h-4 w-4" /> },
    { id: 'sites', label: t.nav.sites, hint: '*.test · SSL Root CA · Quick App', icon: <Globe className="h-4 w-4" /> },
    { id: 'tools', label: t.nav.tools, hint: 'phpMyAdmin · Mailpit · SQL', icon: <Database className="h-4 w-4" /> },
    { id: 'devtools', label: `${t.nav.terminal.split(' ')[0]} & ${t.nav.taskManager}`, hint: 'Cmder · Task Manager · DWM Replica', icon: <Activity className="h-4 w-4" /> },
    { id: 'settings', label: t.nav.settings, hint: 'PATH · Ports · Theme · Backups', icon: <Settings className="h-4 w-4" /> },
    { id: 'about', label: t.nav.about, hint: 'Lamas Canyon · Updates · Info', icon: <Info className="h-4 w-4" /> },
  ];

  const handleStartAll = async () => {
    setBusy(true);
    try {
      await window.localforge.services.startAll();
      setServices(await window.localforge.services.getStatuses());
      addToast(t.toasts.allStarted);
    } finally {
      setBusy(false);
    }
  };

  const handleStopAll = async () => {
    setBusy(true);
    try {
      await window.localforge.services.stopAll();
      setServices(await window.localforge.services.getStatuses());
      addToast(t.toasts.allStopped);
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

  const handleManualCheckUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const res = await window.localforge.updates.check();
      setUpdateInfo(res);
      if (!res.hasUpdate && !res.error) {
        setUpToDateBanner(`${t.about.upToDate} (v${res.currentVersion}) ✓`);
        setTimeout(() => setUpToDateBanner(null), 5000);
      } else if (res.error) {
        setUpdateError(res.error);
        addToast(res.error, 'error');
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo) return;
    if (!updateInfo.downloadUrl) {
      void window.localforge.shell.openExternal(updateInfo.releaseUrl);
      return;
    }
    setUpdateError(null);
    setUpdateProgress(0);
    try {
      await window.localforge.updates.install(updateInfo.downloadUrl);
    } catch (err) {
      setUpdateProgress(null);
      setUpdateError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleWebServerChange = async (webServer: WebServerType) => {
    const webServers: ServiceId[] = ['apache', 'nginx', 'iisexpress'];
    for (const ws of webServers) {
      if (ws !== webServer) {
        const svc = services.find((s) => s.id === ws);
        if (svc && svc.status === 'running') {
          await window.localforge.services.stop(ws);
        }
      }
    }
    const next = await window.localforge.config.update({ webServer });
    setConfig(next);
    setServices(await window.localforge.services.getStatuses());
  };

  const handleSaveSettings = async (patch: Partial<AppConfig>) => {
    const next = await window.localforge.config.update(patch);
    setConfig(next);
    setBinaries(await window.localforge.binaries.scanAll());
    setSites(await window.localforge.vhosts.list());
    addToast(t.toasts.settingsSaved);
  };

  const activeNavLabel = navItems.find((item) => item.id === tab)?.label ?? 'LamasCanyon';

  return (
    <div className="lamas-shell flex h-screen flex-col overflow-hidden border border-slate-800">
      {/* Native Desktop Titlebar */}
      <header className="lamas-titlebar app-drag flex h-9 shrink-0 items-center justify-between border-b pl-2">
        <div className="flex min-w-0 items-center gap-2 text-xs whitespace-nowrap">
          {!miniMode && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="app-no-drag flex h-6 w-6 shrink-0 items-center justify-center rounded opacity-75 transition hover:bg-slate-800 hover:opacity-100"
              title={sidebarCollapsed ? L(lang, XS.expandMenu) : L(lang, XS.collapseMenu)}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftClose className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <img src="./logo.png" alt="LamasCanyon" className="h-4 w-4 shrink-0 rounded" />
          <span className="lamas-sidebar-brand font-bold tracking-tight">LamasCanyon</span>
          <span className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            v{appVersion}
          </span>
          {!miniMode && (
            <>
              <span className="opacity-40">/</span>
              <span className="truncate font-medium opacity-85">{activeNavLabel}</span>
            </>
          )}
        </div>

        <div className="app-no-drag flex h-full shrink-0 items-center whitespace-nowrap">
          {!miniMode && (
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="mr-2 flex items-center gap-1.5 rounded border border-slate-700/70 bg-slate-900/60 px-2 py-0.5 text-[11px] text-slate-400 transition hover:border-sky-500/50 hover:text-slate-200"
              title={L(lang, XS.cmdPaletteTitle)}
            >
              <Search className="h-3 w-3 text-sky-400" />
              <span>{L(lang, XS.cmdBtn)}</span>
              <kbd className="rounded bg-slate-800 px-1 font-mono text-[9.5px] text-slate-300">Ctrl+K</kbd>
            </button>
          )}
          <div className="mr-2 flex items-center gap-1.5 rounded border border-slate-700/70 bg-slate-900/50 px-2 py-0.5 text-[11px]">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                runningCount > 0 ? 'bg-emerald-400' : 'bg-slate-500'
              }`}
            />
            <span className={runningCount > 0 ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
              {runningCount > 0 ? `${runningCount} ${t.activeServices}` : L(lang, XS.ready)}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMiniMode}
            className="flex h-full w-10 items-center justify-center opacity-75 transition hover:bg-slate-800 hover:opacity-100"
            title={miniMode ? L(lang, XS.fullStudioTip) : L(lang, XS.miniModeTip)}
          >
            {miniMode ? <Maximize2 className="h-3.5 w-3.5 text-sky-400" /> : <Minimize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void window.localforge.windowCtrl.minimize()}
            className="flex h-full w-11 items-center justify-center opacity-75 transition hover:bg-slate-800 hover:opacity-100"
            title={L(lang, XS.minimizeTip)}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void window.localforge.windowCtrl.maximizeToggle()}
            className="flex h-full w-11 items-center justify-center opacity-75 transition hover:bg-slate-800 hover:opacity-100"
            title={isMaximized ? L(lang, XS.restoreTip) : L(lang, XS.maximizeTip)}
          >
            {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={() => void window.localforge.windowCtrl.close()}
            className="flex h-full w-11 items-center justify-center opacity-75 transition hover:bg-rose-600 hover:text-white hover:opacity-100"
            title={L(lang, XS.closeTip)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Desktop Workspace */}
      {miniMode ? (
        <div className="flex min-h-0 flex-1 flex-col justify-between p-3.5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStartAll}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {t.dashboard.startAll}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStopAll}
                  className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  <Square className="h-3 w-3" />
                  {t.dashboard.stopAll}
                </button>
              </div>
              <span className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-slate-300">
                {config.webServer.toUpperCase()} · PHP {config.activeVersions.php.match(/\d+\.\d+/)?.[0] ?? '—'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => window.localforge.shell.openExternal(`http://localhost:${config.ports.http}`)}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                {t.dashboard.web}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const opened = await window.localforge.db.openHeidiSql();
                  if (!opened) {
                    toggleMiniMode();
                    setTab('tools');
                  }
                }}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Database className="h-3.5 w-3.5 text-amber-400" />
                {t.dashboard.database}
              </button>
              <button
                type="button"
                onClick={() => window.localforge.terminal.openExternal()}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                {t.dashboard.terminal}
              </button>
              <button
                type="button"
                onClick={() => window.localforge.shell.openPath(config.wwwRoot)}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <FolderOpen className="h-3.5 w-3.5 text-violet-400" />
                Root
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {services
                .filter((s) => s.status === 'running' || s.id === config.webServer || s.id === 'mysql')
                .map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-800 bg-slate-900/70 px-2 py-1 text-[11px]"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        s.status === 'running'
                          ? 'bg-emerald-400'
                          : s.status === 'error'
                          ? 'bg-rose-400'
                          : 'bg-slate-500'
                      }`}
                    />
                    <span className="font-medium text-slate-200">{s.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">:{s.port}</span>
                  </span>
                ))}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleMiniMode}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/60 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5 text-sky-400" />
            {L(lang, XS.fullStudioTip)}
          </button>
        </div>
      ) : (
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          style={{ width: sidebarCollapsed ? 56 : sidebarWidth }}
          className={`lamas-sidebar flex shrink-0 flex-col border-r ${
            resizingSidebar ? 'transition-none' : 'transition-[width] duration-150'
          }`}
        >
          <nav
            onMouseLeave={() => setHoveredNav(null)}
            className="flex-1 space-y-1 overflow-y-auto p-2"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setHoveredNav(null);
                }}
                onMouseEnter={(e) => {
                  if (!sidebarCollapsed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredNav({
                    label: item.label,
                    hint: item.hint,
                    top: rect.top + rect.height / 2,
                    left: rect.right + 10,
                    active: tab === item.id,
                  });
                }}
                onMouseLeave={() => {
                  if (sidebarCollapsed) setHoveredNav(null);
                }}
                className={`flex w-full items-center rounded-md border text-[13px] font-medium transition ${
                  sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
                } ${
                  tab === item.id
                    ? 'lamas-nav-active'
                    : 'border-transparent text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            ))}
          </nav>

          {sidebarCollapsed && hoveredNav && (
            <div
              style={{ top: hoveredNav.top, left: hoveredNav.left, transform: 'translateY(-50%)' }}
              className="pointer-events-none fixed z-50 flex items-center"
            >
              <div className="-mr-1.5 h-2.5 w-2.5 rotate-45 border-b border-l border-sky-400/35 bg-slate-900/95" />
              <div className="min-w-[180px] rounded-xl border border-sky-400/35 bg-slate-900/95 px-3 py-2 shadow-2xl shadow-black/60 backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  {hoveredNav.active && <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />}
                  <span>{hoveredNav.label}</span>
                </div>
                <div className="mt-0.5 text-[10.5px] font-medium text-slate-400">
                  {hoveredNav.hint}
                </div>
              </div>
            </div>
          )}

          {!sidebarCollapsed && (
            <div className="space-y-1 border-t border-slate-800 p-2.5 text-[11px] text-slate-400">
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="shrink-0 opacity-75">PHP</span>
                <span className="truncate font-semibold text-slate-200" title={config.activeVersions.php || ''}>
                  {config.activeVersions.php || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="shrink-0 opacity-75">WEB</span>
                <span className="truncate font-semibold text-slate-200">
                  {config.webServer.toUpperCase()} :{config.ports.http}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Sidebar Resize Handle */}
        <div
          onMouseDown={startSidebarResize}
          title={L(lang, XS.resizeMenuTip)}
          className={`w-1 shrink-0 cursor-col-resize transition-colors ${
            resizingSidebar ? 'bg-sky-500/60' : 'hover:bg-sky-500/40'
          }`}
        />

        {/* Main Content */}
        <main className="flex flex-1 flex-col overflow-y-auto p-4">
        {announcement && (
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              announcement.level === 'critical'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                : announcement.level === 'warning'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-sky-500/40 bg-sky-500/10 text-sky-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-bold">
                  {announcement.title[lang] ?? announcement.title.en ?? announcement.title.tr}
                </div>
                <div className="opacity-90">
                  {announcement.message[lang] ?? announcement.message.en ?? announcement.message.tr}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {announcement.actionUrl && (
                <button
                  type="button"
                  onClick={() => void window.localforge.shell.openExternal(announcement.actionUrl!)}
                  className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  {announcement.actionLabel?.[lang] ??
                    announcement.actionLabel?.en ??
                    announcement.actionLabel?.tr ??
                    L(lang, XS.downloadBtn)}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('lamas-dismissed-ann', announcement.id);
                  setAnnouncement(null);
                }}
                className="rounded p-1 opacity-70 hover:opacity-100"
                title={L(lang, XS.closeTip)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {updateError && !updateInfo?.hasUpdate && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
            <span>{L(lang, XS.updateErr)}: {updateError}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void window.localforge.shell.openExternal(
                    'https://github.com/lamascanyon/lamascanyon/releases/latest'
                  )
                }
                className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
              >
                {L(lang, XS.manualDownload)}
              </button>
              <button onClick={() => setUpdateError(null)} className="rounded p-0.5 opacity-70 hover:opacity-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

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
                LamasCanyon <strong>v{updateInfo.latestVersion}</strong> {t.update.available} ({t.update.current}: v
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
                  onClick={() => void handleInstallUpdate()}
                  className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  {L(lang, XS.updateNow)}
                </button>
              )}
              <button
                onClick={() => setUpdateInfo(null)}
                className="rounded p-1 text-slate-400 hover:text-white"
                title={L(lang, XS.closeTip)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1">
        {tab === 'dashboard' && (
          <div className="flex h-full flex-col gap-3">
            <div className="flex items-center gap-1.5 self-start rounded-lg border border-slate-800 bg-slate-900/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setDashboardSub('services')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  dashboardSub === 'services' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Server className="h-3.5 w-3.5" />
                {t.nav.dashboard}
              </button>
              <button
                type="button"
                onClick={() => setDashboardSub('packages')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  dashboardSub === 'packages' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                {t.nav.php}
              </button>
            </div>
            <div className="min-h-0 flex-1">
              {dashboardSub === 'services' ? (
                <DashboardView
                  config={config}
                  services={services}
                  binaries={binaries}
                  sites={sites}
                  busy={busy}
                  onStartAll={handleStartAll}
                  onStopAll={handleStopAll}
                  onServiceAction={handleServiceAction}
                  onVersionChange={handleVersionChange}
                  onWebServerChange={handleWebServerChange}
                  onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
                  onOpenPath={(p) => window.localforge.shell.openPath(p)}
                  onOpenTerminal={(cwd) => window.localforge.terminal.openExternal(cwd)}
                  onOpenVsCode={(p) => window.localforge.shell.openInVsCode(p)}
                  onOpenHeidiSql={async () => {
                    const opened = await window.localforge.db.openHeidiSql();
                    if (!opened) {
                      setTab('tools');
                    }
                  }}
                  onKillPortOwner={async (pid) => {
                    try {
                      await window.localforge.services.killPortOwner(pid);
                      setServices(await window.localforge.services.getStatuses());
                      addToast(t.toasts.portKilled);
                    } catch (err) {
                      addToast(err instanceof Error ? err.message : String(err), 'error');
                    }
                  }}
                  onGoToPackages={() => setDashboardSub('packages')}
                  onGoToLogs={() => {
                    setTab('devtools');
                    setDevtoolsSub('terminal');
                  }}
                  onRescanBinaries={async () => {
                    setBinaries(await window.localforge.binaries.scanAll());
                    setConfig(await window.localforge.config.get());
                    setServices(await window.localforge.services.getStatuses());
                    addToast(t.toasts.settingsSaved);
                  }}
                  t={t.dashboard}
                  lang={lang}
                />
              ) : (
                <PhpView
                  onBinariesChanged={async () => {
                    setBinaries(await window.localforge.binaries.scanAll());
                    setConfig(await window.localforge.config.get());
                    setServices(await window.localforge.services.getStatuses());
                  }}
                  onRestartWebServer={async () => {
                    await window.localforge.services.restart(config.webServer);
                    setServices(await window.localforge.services.getStatuses());
                  }}
                  t={t.php}
                  lang={lang}
                />
              )}
            </div>
          </div>
        )}

        {tab === 'sites' && (
          <SitesView
            config={config}
            sites={sites}
            tunnel={tunnel}
            onSyncAll={async (updateHosts) => {
              const updated = await window.localforge.vhosts.syncAll(updateHosts);
              setSites(updated);
              addToast(t.toasts.vhostsSynced);
            }}
            onTrustCA={async () => {
              await window.localforge.ssl.trustRootCA();
              addToast(t.toasts.caTrusted);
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
                const updated = await window.localforge.vhosts.syncAll(true);
                setSites(updated);
              } else {
                setSites(await window.localforge.vhosts.list());
              }
              return res;
            }}
            onDeleteProject={async (siteName) => {
              const updated = await window.localforge.vhosts.deleteProject(siteName);
              setSites(updated);
              setServices(await window.localforge.services.getStatuses());
              addToast(`${siteName} ${L(lang, XS.siteDeletedToast)}`);
            }}
            t={t.sites}
            lang={lang}
          />
        )}

        {tab === 'devtools' && (
          <div className="flex h-full flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5 self-start rounded-lg border border-slate-800 bg-slate-900/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setDevtoolsSub('terminal')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  devtoolsSub === 'terminal' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                {t.nav.terminal}
              </button>
              <button
                type="button"
                onClick={() => setDevtoolsSub('taskmanager')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  devtoolsSub === 'taskmanager' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                {t.nav.taskManager}
              </button>
              <button
                type="button"
                onClick={() => setDevtoolsSub('replica')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  devtoolsSub === 'replica' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <PictureInPicture2 className="h-3.5 w-3.5" />
                {t.nav.replica}
              </button>
            </div>
            <div className="min-h-0 flex-1">
              {devtoolsSub === 'terminal' && (
                <TerminalLogsView
                  logs={logs}
                  etcRoot={config.etcRoot}
                  onClearLogs={() => {
                    void window.localforge.logs.clear();
                    setLogs([]);
                  }}
                  onOpenExternalTerminal={() => window.localforge.terminal.openExternal()}
                  t={t.terminal}
                  lang={lang}
                />
              )}
              {devtoolsSub === 'taskmanager' && (
                <TaskManagerView
                  onStopService={async (id) => {
                    await handleServiceAction(id, 'stop');
                  }}
                  onKillPid={async (pid) => {
                    await window.localforge.services.killPortOwner(pid);
                    setServices(await window.localforge.services.getStatuses());
                    addToast(t.toasts.portKilled);
                  }}
                  lang={lang}
                />
              )}
              {devtoolsSub === 'replica' && <ReplicaView lang={lang} />}
            </div>
          </div>
        )}

        {tab === 'tools' && (
          <ToolsView
            config={config}
            onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
            onSaveBackupSchedule={async (backupSchedule) => {
              const next = await window.localforge.config.update({ backupSchedule });
              setConfig(next);
              addToast(t.toasts.settingsSaved);
            }}
            t={t.tools}
            lang={lang}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            config={config}
            onSave={handleSaveSettings}
            onResetAll={async () => {
              const fresh = await window.localforge.config.resetAll();
              localStorage.removeItem('lamas-tour-done');
              localStorage.removeItem('lamas-lang');
              localStorage.removeItem('lamas-theme');
              localStorage.removeItem('lamas-theme-pref');
              setConfig(fresh);
              setLang(getSavedLang());
              setThemePref('system');
              setServices(await window.localforge.services.getStatuses());
              setBinaries(await window.localforge.binaries.scanAll());
              setShowTour(true);
              addToast(L(lang, XS.factoryResetToast));
            }}
            t={t.settings}
            lang={lang}
            activeLangCode={activeLangCode}
            customLangs={customLangs}
            onSelectLang={selectLanguageCode}
            onOpenTranslator={(item) => {
              setTranslatorTarget(item);
              setTranslatorOpen(true);
            }}
          />
        )}

        {tab === 'about' && (
          <div className="h-full overflow-y-auto pr-1">
            <AboutView
              appVersion={appVersion}
              onOpenExternal={(url) => window.localforge.shell.openExternal(url)}
              onOpenTour={() => setShowTour(true)}
              t={t.about}
              lang={lang}
            />
          </div>
        )}
        </div>
      </main>
      </div>
      )}

      {/* Native Desktop Status Bar */}
      {miniMode ? (
        <footer className="lamas-statusbar flex h-7 shrink-0 items-center justify-between border-t px-3 text-[11px] whitespace-nowrap">
          <span className="font-mono opacity-80">
            {config.webServer.toUpperCase()} :{config.ports.http}
          </span>
          <span className="font-medium opacity-85">© Arhan ❤️</span>
        </footer>
      ) : (
      <footer className="lamas-statusbar flex h-7 shrink-0 items-center justify-between border-t px-3 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                runningCount > 0 ? 'bg-emerald-400' : 'bg-slate-500'
              }`}
            />
            {runningCount > 0 ? `${runningCount} ${t.activeServices}` : `v${appVersion} · Erdemli`}
          </span>
          <span className="opacity-35">|</span>
          <span className="font-mono">PHP {config.activeVersions.php || '—'}</span>
          <span className="opacity-35">|</span>
          <span className="font-mono">
            {config.webServer.toUpperCase()} :{config.ports.http}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {updateProgress !== null ? (
            <div className="flex items-center gap-2 text-amber-300">
              <span>{t.about.downloading}</span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${updateProgress}%` }}
                />
              </div>
              <span className="font-mono font-semibold">%{updateProgress}</span>
            </div>
          ) : updateInfo?.hasUpdate ? (
            <button
              type="button"
              onClick={() => void handleInstallUpdate()}
              className="flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
            >
              <Download className="h-3 w-3" />
              v{updateInfo.latestVersion} {L(lang, XS.updateShort)}
            </button>
          ) : (
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={() => void handleManualCheckUpdates()}
              className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span>{checkingUpdate ? t.about.checking : t.about.checkUpdates}</span>
            </button>
          )}

          <span className="opacity-35">|</span>

          <button
            type="button"
            onClick={() =>
              setThemePref((prev) =>
                prev === 'system' ? 'night' : prev === 'night' ? 'summer' : 'system'
              )
            }
            title={L(lang, XS.themeTip)}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-800"
          >
            {summerMode ? (
              <Sun className="h-3 w-3 text-amber-500" />
            ) : (
              <Moon className="h-3 w-3 text-yellow-300" />
            )}
            <span>
              {themePref === 'system'
                ? `Sistem (${summerMode ? t.theme.summer : t.theme.night})`
                : summerMode
                ? t.theme.summer
                : t.theme.night}
            </span>
          </button>

          {activeCustomMissing > 0 && (
            <button
              onClick={() => {
                setTranslatorTarget(activeCustomLang);
                setTranslatorOpen(true);
              }}
              className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/25"
              title={lang === 'tr' ? `${activeCustomMissing} yeni/eksik metni çevir` : `Translate ${activeCustomMissing} missing keys`}
            >
              ⚠ {activeCustomMissing}
            </button>
          )}
          <select
            value={activeLangCode}
            onChange={(e) => {
              if (e.target.value === '__add__') {
                setTranslatorTarget(null);
                setTranslatorOpen(true);
                return;
              }
              selectLanguageCode(e.target.value);
            }}
            className="rounded border border-slate-700/70 bg-transparent px-1.5 py-0.5 text-[10px] font-semibold outline-none"
            title="Language / Dil"
          >
            {(Object.keys(LANGUAGE_LABELS) as Lang[]).map((code) => (
              <option key={code} value={code} className="bg-slate-900 text-slate-100">
                {code.toUpperCase()}
              </option>
            ))}
            {customLangs.map((cl) => (
              <option key={cl.code} value={cl.code} className="bg-slate-900 text-slate-100">
                {cl.name}
              </option>
            ))}
            <option value="__add__" className="bg-slate-900 text-sky-300">
              + {lang === 'tr' ? 'Dil Ekle / Çevir' : 'Add / Translate'}
            </option>
          </select>
          <span className="opacity-35">|</span>
          <span className="font-medium opacity-85">
            © Arhan ❤️
          </span>
        </div>
      </footer>
      )}

      {translatorOpen && (
        <TranslationModal
          isOpen={translatorOpen}
          isTr={lang === 'tr'}
          initialLang={translatorTarget}
          onClose={() => setTranslatorOpen(false)}
          onSaved={async (savedCode) => {
            await refreshCustomLangs();
            selectLanguageCode(savedCode);
          }}
        />
      )}

      {showTour && (
        <OnboardingTourModal
          t={t.tour}
          lang={lang}
          onChangeLang={setLang}
          onStackInstalled={async () => {
            setBinaries(await window.localforge.binaries.scanAll());
            setConfig(await window.localforge.config.get());
            setServices(await window.localforge.services.getStatuses());
            addToast(L(lang, XS.bundledInstalledToast));
          }}
          onClose={() => {
            localStorage.setItem('lamas-tour-done', '1');
            setShowTour(false);
            if (config && !config.onboardingCompleted) {
              void window.localforge.config.update({ onboardingCompleted: true }).then(setConfig);
            }
          }}
        />
      )}

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        lang={lang}
        items={(() => {
          const list: CommandItem[] = [
            { id: 'act-start', title: t.dashboard.startAll, subtitle: L(lang, XS.cmdStartAllSub), category: 'action', keywords: 'start all', run: handleStartAll },
            { id: 'act-stop', title: t.dashboard.stopAll, subtitle: L(lang, XS.cmdStopAllSub), category: 'action', keywords: 'stop all', run: handleStopAll },
            { id: 'act-term', title: L(lang, XS.cmdTermTitle), subtitle: config.wwwRoot, category: 'action', keywords: 'terminal cmder powershell', run: () => window.localforge.terminal.openExternal() },
            { id: 'act-root', title: L(lang, XS.cmdRootTitle), subtitle: config.wwwRoot, category: 'action', keywords: 'www folder root', run: () => window.localforge.shell.openPath(config.wwwRoot) },
            { id: 'act-mini', title: miniMode ? L(lang, XS.cmdSwitchFull) : L(lang, XS.cmdSwitchMini), category: 'action', keywords: 'mini mode', run: toggleMiniMode },
            { id: 'act-ssl', title: L(lang, XS.cmdSslTitle), subtitle: L(lang, XS.cmdSslSub), category: 'action', keywords: 'ssl https root ca', run: async () => { await window.localforge.ssl.trustRootCA(); addToast(t.toasts.caTrusted); } },
            { id: 'act-sync', title: t.sites.syncHosts, subtitle: L(lang, XS.cmdSyncSub), category: 'action', keywords: 'vhost hosts sync', run: async () => { setSites(await window.localforge.vhosts.syncAll(true)); addToast(t.toasts.vhostsSynced); } },
            { id: 'act-upd', title: L(lang, XS.cmdCheckUpd), category: 'action', keywords: 'update version', run: () => void handleManualCheckUpdates() },
          ];
          for (const nav of navItems) {
            list.push({ id: `nav-${nav.id}`, title: nav.label, subtitle: nav.hint, category: 'nav', run: () => setTab(nav.id) });
          }
          for (const php of binaries.php || []) {
            list.push({ id: `php-${php.id}`, title: `PHP ${php.version} (${L(lang, XS.cmdPhpSwitch)})`, subtitle: php.name, category: 'php', keywords: 'php version', run: () => handleVersionChange('php', php.name) });
          }
          for (const s of sites) {
            const proto = s.sslEnabled && config.sslEnabled && config.webServer !== 'iisexpress' ? 'https' : 'http';
            list.push({ id: `site-open-${s.name}`, title: `${s.domain} — ${L(lang, XS.cmdOpen)}`, subtitle: s.framework, category: 'site', keywords: `${s.name} ${s.domain}`, run: () => window.localforge.shell.openExternal(`${proto}://${s.domain}`) });
            list.push({ id: `site-vscode-${s.name}`, title: `${s.name} → ${L(lang, XS.cmdOpenVsCode)}`, subtitle: s.rootPath, category: 'site', keywords: `vscode ${s.name}`, run: () => window.localforge.shell.openInVsCode(s.rootPath) });
            list.push({ id: `site-term-${s.name}`, title: `${s.name} → Cmder Terminal`, subtitle: s.rootPath, category: 'site', keywords: `cmder terminal ${s.name}`, run: () => window.localforge.terminal.openExternal(s.rootPath) });
          }
          return list;
        })()}
      />

      {/* Global Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed right-5 bottom-5 z-50 flex flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'border-rose-500/40 bg-rose-950 text-rose-200'
                  : 'border-emerald-500/40 bg-slate-900 text-emerald-300'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
